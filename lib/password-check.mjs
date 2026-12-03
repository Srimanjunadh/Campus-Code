// bcrypt password checks on a small pool of worker threads.
//
// bcryptjs is plain JavaScript: one check at cost 10 keeps the CPU busy for about 80 ms, and
// on the main thread nothing else is answered meanwhile. The slot-wise load test found this:
// with 500 students signing in at once, sign-ins alone held the server for over 30 seconds
// and every other request (running code, opening the lab) waited behind them. In workers the
// checks run side by side on the other CPU cores and the main thread stays free.
import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import bcrypt from 'bcryptjs';

const SIZE = Math.max(1, Math.min(4, (availableParallelism?.() || 2) - 1));
const workers = [];
const pending = new Map();
let nextId = 0;
let turn = 0;
let broken = false;

function spawnWorker() {
  const w = new Worker(new URL('./password-worker.mjs', import.meta.url));
  w.busy = 0;
  const done = () => { if (--w.busy === 0) w.unref(); };
  w.on('message', ({ id, ok }) => {
    const p = pending.get(id);
    if (p) { pending.delete(id); done(); p.resolve(ok); }
  });
  w.on('error', () => {
    // A worker that dies hands its waiting checks back to the main thread.
    broken = true;
    for (const [id, p] of pending) { if (p.worker === w) { pending.delete(id); p.fallback(); } }
  });
  // Idle workers never keep the process alive; one with a check in hand does. (After the
  // listeners, because adding a 'message' listener refs the worker again.)
  w.unref();
  return w;
}

/** Whether `password` matches the bcrypt `hash`. Never throws; a bad hash is a mismatch. */
export function checkPassword(password, hash) {
  if (!hash) return Promise.resolve(false);
  const onMain = () => bcrypt.compare(String(password), hash).catch(() => false);
  if (broken) return onMain();
  try {
    if (workers.length < SIZE) workers.push(spawnWorker());
    const worker = workers[turn++ % workers.length];
    const id = ++nextId;
    return new Promise(resolve => {
      pending.set(id, { resolve, worker, fallback: () => onMain().then(resolve) });
      if (worker.busy++ === 0) worker.ref();
      worker.postMessage({ id, password: String(password), hash });
    });
  } catch {
    broken = true;
    return onMain();
  }
}
