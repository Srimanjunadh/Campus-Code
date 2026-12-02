// Tests for public/sw.js: what the app serves when the network is gone.
//
// A service worker is the one piece of this that cannot be tested by hand with any
// confidence: it sits in front of every request, it survives reloads, and when it is wrong
// it serves a stale page that looks perfectly normal. So it is loaded here into a fake
// browser — a stub Cache API and a stub fetch — and its own install, activate and fetch
// handlers are called directly, the way a browser would call them.
//
// The one thing these tests are really guarding is the line between reading and writing:
// anything that changes something on the server must never be answered from a cache.
//
// Run: node --test scripts/test-service-worker.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SOURCE = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

// --- the smallest browser the worker will accept -----------------------------------------

class StubCache {
  constructor() { this.entries = new Map(); }
  key(request, { ignoreSearch = false } = {}) {
    const url = new URL(typeof request === 'string' ? request : request.url, 'http://app.test');
    return ignoreSearch ? url.pathname : url.pathname + url.search;
  }
  async put(request, response) { this.entries.set(this.key(request), response); }
  async add(request) {
    const response = await stubFetch(request);
    if (!response.ok) throw new Error('not ok');
    this.entries.set(this.key(request), response);
  }
  async match(request, options) {
    return this.entries.get(this.key(request, options)) ??
      this.entries.get(this.key(request, { ignoreSearch: true })) ?? undefined;
  }
}

class StubHeaders {
  constructor(init = {}) { this.map = new Map(Object.entries(init)); }
  get(name) { return this.map.get(name.toLowerCase()) ?? null; }
  set(name, value) { this.map.set(name.toLowerCase(), value); }
}

class StubResponse {
  constructor(body, init = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.ok = this.status >= 200 && this.status < 300;
    this.headers = init.headers instanceof StubHeaders ? init.headers : new StubHeaders(init.headers);
    this.fromCache = init.fromCache ?? false;
  }
  clone() { return new StubResponse(this.body, { status: this.status, headers: new StubHeaders(Object.fromEntries(this.headers.map)) }); }
}

class StubRequest {
  constructor(url, init = {}) {
    this.url = new URL(url, 'http://app.test').href;
    this.method = init.method ?? 'GET';
    this.mode = init.mode ?? 'cors';
  }
}

let network;          // { [pathname+search]: {status, body} } — anything absent is a network failure
let fetches;          // every path the worker actually went to the network for
let caches;           // name -> StubCache

async function stubFetch(input) {
  const url = new URL(typeof input === 'string' ? input : input.url, 'http://app.test');
  fetches.push(url.pathname + url.search);
  const hit = network[url.pathname + url.search] ?? network[url.pathname];
  if (!hit) throw new TypeError('Failed to fetch');
  return new StubResponse(hit.body, { status: hit.status ?? 200 });
}

function loadWorker() {
  const listeners = {};
  const self = {
    location: new URL('http://app.test/sw.js'),
    addEventListener: (type, fn) => { (listeners[type] ??= []).push(fn); },
    skipWaiting: async () => { self.skipWaitingCalled = true; },
    clients: { claim: async () => { self.claimed = true; } },
    caches: {
      open: async name => (caches[name] ??= new StubCache()),
      keys: async () => Object.keys(caches),
      delete: async name => { delete caches[name]; return true; }
    }
  };

  const sandbox = {
    self, caches: self.caches, fetch: stubFetch,
    Response: StubResponse, Request: StubRequest, Headers: StubHeaders,
    URL, Promise, Date, console, TypeError, Error, Object, JSON, Number, Math, Array, Set, Map
  };
  vm.createContext(sandbox);
  vm.runInContext(SOURCE, sandbox, { filename: 'sw.js' });

  // The browser waits on whatever the handler passes to waitUntil; so do we.
  const fire = async (type, event = {}) => {
    const waits = [];
    const full = { ...event, waitUntil: p => waits.push(p), respondWith: p => { full.responded = p; } };
    for (const fn of listeners[type] ?? []) fn(full);
    await Promise.all(waits);
    return full;
  };

  return { self, fire, listeners };
}

const SHELL = 'campus-code-v1-shell';
const DATA = 'campus-code-v1-data';
const get = (request, worker) => worker.fire('fetch', { request });

beforeEach(() => {
  fetches = [];
  caches = {};
  network = {
    '/': { body: '<html>app</html>' },
    '/index.html': { body: '<html>app</html>' },
    '/app.bundle.js': { body: 'bundle v1' },
    '/styles.css': { body: 'css v1' },
    '/manifest.webmanifest': { body: '{}' },
    '/icon.svg': { body: '<svg/>' },
    '/api/questions': { body: '[{"id":"q1"}]' },
    '/api/profile': { body: '{"name":"A"}' },
    '/api/submissions': { body: '[]' },
    '/api/contests/c1/standings': { body: '{"rank":1}' }
  };
});

test('installing puts the app itself in the cache, so it opens with no network', async () => {
  const worker = loadWorker();
  await worker.fire('install');
  const cached = [...caches[SHELL].entries.keys()].sort();
  assert.deepEqual(cached, ['/', '/app.bundle.js', '/icon.svg', '/index.html', '/manifest.webmanifest', '/styles.css']);
  assert.equal(worker.self.skipWaitingCalled, true);
});

test('one file that is missing does not stop the install', async () => {
  delete network['/icon.svg'];
  const worker = loadWorker();
  await worker.fire('install');                       // must not throw
  assert.ok(caches[SHELL].entries.has('/index.html'), 'the rest still went in');
  assert.ok(!caches[SHELL].entries.has('/icon.svg'));
});

test('activating throws away the caches of older versions and keeps this one', async () => {
  const worker = loadWorker();
  caches['campus-code-v0-shell'] = new StubCache();
  caches[SHELL] = new StubCache();
  await worker.fire('activate');
  assert.deepEqual(Object.keys(caches), [SHELL]);
  assert.equal(worker.self.claimed, true);
});

test('with no network the app still opens, from the cache', async () => {
  const worker = loadWorker();
  await worker.fire('install');
  network = {};                                        // the network goes away entirely

  const event = await get(new StubRequest('/app.bundle.js'), worker);
  const response = await event.responded;
  assert.equal(response.body, 'bundle v1');
});

test('a page asked for offline gets the app, which can say it is offline, not a browser error', async () => {
  const worker = loadWorker();
  await worker.fire('install');
  network = {};

  const event = await get(new StubRequest('/student/practice', { mode: 'navigate' }), worker);
  const response = await event.responded;
  assert.equal(response.status, 200);
  assert.equal(response.body, '<html>app</html>', 'the app shell, so the page can explain itself');
});

test('something never cached and now offline says so plainly, rather than looking broken', async () => {
  const worker = loadWorker();
  network = {};
  const event = await get(new StubRequest('/never-seen.css'), worker);
  const response = await event.responded;
  assert.equal(response.status, 503);
  assert.match(response.body, /offline/i);
});

test('a reading endpoint is asked of the server first, and only then falls back', async () => {
  const worker = loadWorker();

  const first = await (await get(new StubRequest('/api/questions'), worker)).responded;
  assert.equal(first.body, '[{"id":"q1"}]');
  assert.deepEqual(fetches, ['/api/questions'], 'the server was asked');

  // The server now has something newer; the worker must return that, not the cached copy.
  network['/api/questions'] = { body: '[{"id":"q1"},{"id":"q2"}]' };
  const second = await (await get(new StubRequest('/api/questions'), worker)).responded;
  assert.equal(second.body, '[{"id":"q1"},{"id":"q2"}]');
});

test('what is served from the cache is marked as such, so a screen never passes it off as live', async () => {
  const worker = loadWorker();
  await (await get(new StubRequest('/api/questions'), worker)).responded;
  assert.ok(caches[DATA].entries.get('/api/questions').headers.get('X-Campus-Cached-At'),
    'the time it was taken is kept with it');

  network = {};
  const offline = await (await get(new StubRequest('/api/questions'), worker)).responded;
  assert.equal(offline.body, '[{"id":"q1"}]');
  assert.equal(offline.headers.get('X-Campus-Offline'), 'true');
});

test('a reading endpoint never seen before, now offline, is an honest error and not an empty list', async () => {
  const worker = loadWorker();
  network = {};
  const response = await (await get(new StubRequest('/api/practice/path'), worker)).responded;
  assert.equal(response.status, 503);
  const body = JSON.parse(response.body);
  assert.equal(body.offline, true);
  assert.match(body.error, /offline/i);
  assert.ok(!Array.isArray(body), 'an empty list would read as "you have nothing to practise"');
});

test('anything that changes data is never answered by the worker', async () => {
  const worker = loadWorker();
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const event = await get(new StubRequest('/api/compiler/evaluate', { method }), worker);
    assert.equal(event.responded, undefined, `${method} must go straight to the server`);
  }
});

test('an endpoint not on the list is left alone, however much it looks like a read', async () => {
  const worker = loadWorker();
  // Who is in a class, a standings table, someone's submissions: a stale answer here is
  // worse than none, so the worker does not touch them.
  for (const path of ['/api/submissions', '/api/contests/c1/standings', '/api/users']) {
    const event = await get(new StubRequest(path), worker);
    assert.equal(event.responded, undefined, `${path} must not be cached`);
  }
  assert.equal(caches[DATA], undefined, 'and nothing was written to the data cache');
});

test('another site is none of the worker\'s business', async () => {
  const worker = loadWorker();
  const event = await get(new StubRequest('https://cdnjs.cloudflare.com/monaco/loader.js'), worker);
  assert.equal(event.responded, undefined);
});

test('a new version of the app replaces the cached one for next time', async () => {
  const worker = loadWorker();
  await worker.fire('install');

  network['/app.bundle.js'] = { body: 'bundle v2' };
  const served = await (await get(new StubRequest('/app.bundle.js'), worker)).responded;
  assert.equal(served.body, 'bundle v1', 'this load is the cached one, which is why it is instant');

  // The refresh it kicked off in the background is what the next load will get.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(caches[SHELL].entries.get('/app.bundle.js').body, 'bundle v2');
});
