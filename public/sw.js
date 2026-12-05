// The service worker: what SmartCompile can still do when the network is gone.
//
// What it does NOT do is run code. The sandbox is on the server, so an answer written
// offline is kept and queued, never marked. A page that told a student their answer passed
// when nothing had checked it would be worse than no offline support at all.
//
// What it does:
//   * keeps the app itself installed, so it opens with no network at all
//   * keeps the last answer the server gave for the reading parts of the app — the
//     question bank, a lab, a practice path — so they can still be read
//   * refuses, clearly, anything that would change something on the server
//
// Three rules decide how a request is handled:
//   the app's own files   network first, so a new version shows at once; the cache when offline
//   reading from the API  network first, falling back to the last good answer
//   anything else         network only, and a plain answer when there is none

const VERSION = 'campus-code-v1';
const SHELL = `${VERSION}-shell`;
const DATA = `${VERSION}-data`;

// Enough to open the app with nothing at all.
const SHELL_FILES = [
  '/',
  '/index.html',
  '/app.bundle.js',
  '/styles.css',
  '/manifest.webmanifest',
  '/icon.svg'
];

// Reading endpoints worth keeping the last answer to. Anything not listed is not cached:
// a stale list of who is in a class is worse than no list.
const CACHEABLE = [
  /^\/api\/questions(\?|$)/,
  /^\/api\/labs(\/|\?|$)/,
  /^\/api\/courses(\/|\?|$)/,
  /^\/api\/practice\/path(\?|$)/,
  /^\/api\/placement\/tracks/,
  /^\/api\/profile(\?|$)/
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // One file that 404s must not stop the whole install, so they go in one at a time.
    await Promise.all(SHELL_FILES.map(async file => {
      try { await cache.add(new Request(file, { cache: 'reload' })); } catch { /* skipped */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (!name.startsWith(VERSION)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

// The page asks for this when it wants the new version straight away.
self.addEventListener('message', event => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

const isShell = url => SHELL_FILES.includes(url.pathname) ||
  url.pathname.endsWith('.css') || url.pathname.endsWith('.js') || url.pathname.endsWith('.svg');

const isCacheableRead = url => CACHEABLE.some(pattern => pattern.test(url.pathname + url.search));

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;          // anything that changes data goes to the server

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    if (!isCacheableRead(url)) return;
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(appFile(request));
});

// The app's own files: from the server when it can be reached, so a new version shows on
// the next load rather than the one after (serving the cache first kept people on the old
// version, and new menu items did not appear). The cached copy is for when the network is gone.
async function appFile(request) {
  const cache = await caches.open(SHELL);
  const response = await fetch(request).catch(() => null);
  if (response?.ok) {
    cache.put(request, response.clone());
    return response;
  }

  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  if (response) return response;

  // A page asked for with no network and nothing cached: give it the app, which knows how
  // to say it is offline, rather than the browser's error page.
  if (request.mode === 'navigate') {
    const shell = await cache.match('/index.html');
    if (shell) return shell;
  }
  return new Response('Offline, and this has not been saved for offline use.', {
    status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

// Reading from the API: always ask the server first, because a stale answer is only ever a
// fallback. What comes back is kept, with the time it was taken, so the page can say how
// old what it is showing is rather than passing it off as current.
async function networkFirst(request) {
  const cache = await caches.open(DATA);
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = new Response(response.clone().body, response);
      copy.headers.set('X-Campus-Cached-At', new Date().toISOString());
      cache.put(request, copy);
    }
    return response;
  } catch {
    const hit = await cache.match(request);
    if (hit) {
      // The page reads these two to show "saved earlier" rather than pretending it is live.
      const offline = new Response(hit.body, hit);
      offline.headers.set('X-Campus-Offline', 'true');
      return offline;
    }
    return new Response(
      JSON.stringify({ error: 'You are offline and this has not been saved for offline use.', offline: true }),
      { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }
}
