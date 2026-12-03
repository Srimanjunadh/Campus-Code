// Lab sessions open one syllabus experiment at a time; faculty mark Completed or Re-practice.
// Run: node --test scripts/test-lab-sessions-routes.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const servers = [];
after(() => servers.forEach(p => p.kill()));

async function startServer(port) {
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATABASE_URL: '', NODE_ENV: 'development', JWT_SECRET: 'test-secret-for-lab-sessions-suite-0123456789', ALLOW_DEMO_LOGIN: 'true', ALLOW_LOCAL_CODE_EXECUTION: 'false', GROQ_API_KEY: '', OCR_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servers.push(proc);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); return base; } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  throw new Error(`server on ${port} did not start`);
}

async function call(base, path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const token = async (base, email) => (await call(base, '/api/auth/login', { method: 'POST', body: { email, password: '1122' } })).data.token;

const PAGES = ['List of Experiments:\nWeek 1:\nWrite a program to find the largest of three numbers.\nWeek 2:\nWrite a program to print the Fibonacci series up to n terms.\nText Books:\n1. Python, Someone.'];

test('only the running session opens its experiment, and only faculty complete it', async () => {
  const base = await startServer(3243);
  const fac = await token(base, 'faculty@gmail.com');
  const other = await token(base, 'faculty.raj@gmail.com');
  const student = await token(base, 'student@gmail.com');

  const ext = await call(base, '/api/faculty/syllabus/extract', { method: 'POST', token: fac, body: { labId: 'lab-1', pageTexts: PAGES, fileName: 'python.pdf' } });
  assert.equal(ext.status, 201, JSON.stringify(ext.data));
  assert.equal((await call(base, `/api/faculty/syllabus/${ext.data.syllabus.id}/confirm`, { method: 'POST', token: fac })).status, 200);

  const info = await call(base, '/api/faculty/labs/lab-1/sessions', { token: fac });
  assert.equal(info.status, 200);
  const [e1, e2] = info.data.experiments;
  assert.equal((await call(base, '/api/faculty/labs/lab-1/sessions', { token: other })).status, 404);

  // Experiment 1 is running now; experiment 2 is next week.
  const startedAgo = new Date(Date.now() - 10 * 60_000).toISOString();
  const now1 = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e1.id, startsAt: startedAgo, durationMinutes: 180 } });
  assert.equal(now1.status, 201, JSON.stringify(now1.data));
  const clash = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'SINGLE', classId: 'cls-1', experimentId: e2.id, startsAt: new Date().toISOString(), durationMinutes: 60 } });
  assert.equal(clash.status, 409);
  const weekly = await call(base, '/api/faculty/labs/lab-1/sessions', { method: 'POST', token: fac, body: { mode: 'WEEKLY', classId: 'cls-1', startsAt: new Date(Date.now() + 7 * 864e5).toISOString(), durationMinutes: 180 } });
  assert.equal(weekly.status, 201, JSON.stringify(weekly.data));
  assert.deepEqual(weekly.data.sessions.map(s => s.experimentId), [e2.id], 'weekly plan skips experiments already scheduled');

  const lab = await call(base, '/api/student/labs/lab-1', { token: student });
  const byId = Object.fromEntries(lab.data.experiments.map(e => [e.id, e]));
  assert.equal(byId[e1.id].labStatus.status, 'OPEN');
  assert.equal(byId[e1.id].isOpen, true);
  assert.equal(byId[e2.id].labStatus.status, 'LOCKED');
  assert.ok(byId[e2.id].labStatus.nextOpensAt);

  const blocked = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: 'q-1', code: 'print(1)', experimentId: e2.id } });
  assert.equal(blocked.status, 403);
  assert.match(blocked.data.error, /opens in its lab session/);

  // A future session can be cancelled; a started one cannot.
  assert.equal((await call(base, `/api/faculty/lab-sessions/${now1.data.sessions[0].id}`, { method: 'DELETE', token: fac })).status, 409);
  assert.equal((await call(base, `/api/faculty/lab-sessions/${now1.data.sessions[0].id}/extend`, { method: 'POST', token: fac, body: { minutes: 30 } })).status, 200);

  assert.equal((await call(base, '/api/faculty/labs/lab-1/approvals', { method: 'POST', token: student, body: {} })).status, 403);
  const done = await call(base, '/api/faculty/labs/lab-1/approvals', { method: 'POST', token: fac, body: { experimentId: e1.id, studentIds: ['usr-student'], decision: 'COMPLETED' } });
  assert.equal(done.status, 201, JSON.stringify(done.data));

  const grid = await call(base, '/api/faculty/labs/lab-1/progress', { token: fac });
  const me = grid.data.students.find(s => s.id === 'usr-student');
  assert.equal(me.statuses[e1.id], 'COMPLETED');
  assert.equal(me.statuses[e2.id], 'LOCKED');

  const closed = await call(base, '/api/compiler/evaluate', { method: 'POST', token: student, body: { questionId: 'q-1', code: 'print(1)', experimentId: e1.id } });
  assert.equal(closed.status, 403, 'a completed experiment does not reopen');

  assert.equal((await call(base, `/api/faculty/lab-sessions/${weekly.data.sessions[0].id}`, { method: 'DELETE', token: fac })).status, 200);
});
