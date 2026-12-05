// The browser side of working offline.
//
// lib/offline-queue.mjs holds the rules and knows nothing about a browser. This file is the
// part that touches the page: where the queue is kept between visits, the strip along the top
// that says what is waiting, the service worker, and sending the queue when the network
// comes back.
//
// One rule runs through all of it: a queued answer is never shown as a result. Code runs in
// the sandbox on the server, so until an answer has been there, the only honest thing to say
// is that it is saved and not yet marked.

import { enqueue, flush, summarise, nextBatch, MAX_ATTEMPTS } from '../lib/offline-queue.mjs';

const STORAGE_KEY = 'offline_submissions';

let queue = load();
let flushing = false;
let send = null;          // set by init(); given one queued answer, returns {ok,status,data,error}
const watchers = new Set();

// navigator.onLine only knows whether this machine has a network card with a connection. It
// says nothing about whether our server can be reached, and on a campus that is the usual
// way of being offline: the wifi is up, the portal is not. So the real signal is the last
// request's fate, which request() in app.js reports here.
let reachable = true;

/** True when there is no point sending anything. */
function offlineNow() {
  return !navigator.onLine || !reachable;
}

/**
 * Called by request() after every call to our own server: did it get there at all? A 500 is
 * a reply, so it counts as reachable; only a request that never arrived does not.
 */
export function noteReachability(got) {
  if (got === reachable) return;
  reachable = got;
  render();
  if (got) flushQueue();
  else recheckSoon();
}

// One request that never arrived (a dropped connection while the server restarted, a tab
// woken from sleep) used to leave the strip up until the student happened to do something
// that made another request: the site was back, the strip still said it could not be reached.
// So while it is up, the server is asked again, a little less often each time.
let recheck = null;
function recheckSoon(delay = 3_000) {
  if (recheck || typeof window === 'undefined') return;
  recheck = setTimeout(async () => {
    recheck = null;
    if (reachable) return;
    await probe();
    if (!reachable) recheckSoon(Math.min(delay * 2, 30_000));
  }, delay);
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}

function save() {
  // A full disk must not lose what is already in memory, so this only ever fails quietly.
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(queue)); } catch {}
}

function changed() {
  save();
  render();
  for (const watcher of watchers) { try { watcher(snapshot()); } catch {} }
}

/** What is waiting, for anything on the page that wants to show it. */
export function snapshot() {
  return {
    online: !offlineNow(),
    waiting: queue.length,
    sendable: nextBatch(queue).length,
    message: summarise(queue, { online: !offlineNow() }),
    items: queue.map(({ id, questionId, language, queuedAt, attempts, lastError }) =>
      ({ id, questionId, language, queuedAt, attempts, lastError }))
  };
}

export function onOfflineChange(watcher) {
  watchers.add(watcher);
  watcher(snapshot());
  return () => watchers.delete(watcher);
}

/**
 * Keeps an answer to send later. Returns what to tell the student — never a verdict,
 * because nothing has run.
 */
export function queueAnswer(answer) {
  const result = enqueue(queue, answer);
  queue = result.queue;
  changed();
  if (result.error && !result.added) return { queued: false, message: result.error };
  return {
    queued: true,
    replaced: result.replaced,
    message: result.error
      ? result.error
      : result.replaced
        ? 'Saved — this replaces the answer you had waiting for this question. It will be marked once you are back online.'
        : 'No network. Your answer is saved and will run as soon as you are back online. Nothing has been marked yet.'
  };
}

/**
 * Puts the answers that were given up on back in the running.
 *
 * The strip tells the student their answer is still there and that they can try again, so
 * there has to be something that actually does it: clearing the attempt count is what makes
 * nextBatch pick them up again.
 */
export async function retryStuck() {
  queue = queue.map(item => (item.attempts >= MAX_ATTEMPTS ? { ...item, attempts: 0, lastError: null } : item));
  changed();
  return flushQueue();
}

/** Sends everything queued. Safe to call at any time; only one runs at once. */
export async function flushQueue() {
  if (flushing || !send || !queue.length || offlineNow()) return null;
  flushing = true;
  try {
    const out = await flush(queue, send);
    queue = out.queue;
    changed();
    return out;
  } finally {
    flushing = false;
  }
}

// ---------------------------------------------------------------------------
// The strip along the top. It is the only thing on the page that has to exist for offline
// work to be honest, so it is built here rather than left to a screen to remember.
// ---------------------------------------------------------------------------

function strip() {
  let el = document.getElementById('offline-strip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'offline-strip';
    el.className = 'offline-strip';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.prepend(el);
  }
  return el;
}

function render() {
  if (typeof document === 'undefined' || !document.body) return;
  const el = strip();
  const offline = offlineNow();
  const waiting = summarise(queue, { online: !offline });

  if (!offline && !waiting) {
    el.hidden = true;
    el.textContent = '';
    document.body.classList.remove('is-offline');
    return;
  }

  el.hidden = false;
  document.body.classList.toggle('is-offline', offline);
  el.dataset.state = offline ? 'offline' : 'syncing';
  const lead = offline
    ? (navigator.onLine
        // The difference matters: one of these is the student's problem to wait out, the
        // other is the college's, and telling them "you are offline" when their wifi is
        // plainly working just makes the app look broken.
        ? 'SmartCompile cannot be reached just now. Questions you have already opened can still be read; code cannot run until it is back.'
        : 'You are offline. Questions you have already opened can still be read; code cannot run until you are back.')
    : 'Back online.';

  el.textContent = waiting ? `${lead} ${waiting}` : lead;

  // The sentence above says an answer that could not be sent is still there and can be tried
  // again. That has to be something the student can actually do, so the button is part of
  // the same message rather than left to a screen to provide.
  const stuck = queue.some(item => item.attempts >= MAX_ATTEMPTS);
  if (stuck && !offline) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'offline-strip-retry';
    button.textContent = 'Send it now';
    button.onclick = () => { button.disabled = true; button.textContent = 'Sending…'; retryStuck(); };
    el.append(' ', button);
  }
}

// ---------------------------------------------------------------------------
// Start-up
// ---------------------------------------------------------------------------

async function probe() {
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    noteReachability(r.ok);
  } catch {
    noteReachability(false);
  }
}

/**
 * `sender` is given one queued answer and does the actual POST. It lives in app.js because
 * only app.js knows about the auth token.
 */
export function initOffline({ sender } = {}) {
  send = sender || null;

  window.addEventListener('online', () => { reachable = true; render(); flushQueue(); });
  window.addEventListener('offline', render);
  render();

  // Anything left from a previous visit goes out now.
  flushQueue();

  // One cheap question on start-up: is the server there? Without this, a student who opens
  // the app offline and is not signed in gets a sign-in form that fails with no explanation —
  // the service worker did its job and served the app, which is exactly what makes it look
  // broken rather than offline.
  probe();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // After load, so registering never competes with the first paint.
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // No service worker means no offline reading. The queue above still works, so this
        // is a smaller app rather than a broken one, and not worth a message.
      });
    });
  }
}
