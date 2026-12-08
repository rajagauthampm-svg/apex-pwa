/* APEX service worker. Bump VERSION whenever the list of cached files changes. */
const VERSION = '1.1.1';
const CACHE = 'apex-shell-' + VERSION;
const REQUIRED = ['./', 'index.html'];                                  // install fails if these fail
const OPTIONAL = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png']; // install tolerates their absence
const NET_TIMEOUT_MS = 4000;
/* Only these paths are ever cached (query strings are ignored), so the cache cannot grow from URL variants. */
const SHELL = new Set(['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']
  .map(u => new URL(u, self.registration.scope).pathname));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const u of REQUIRED) {
      const r = await fetch(u, { cache: 'reload' });
      if (!r.ok) throw new Error('APEX install: required file failed: ' + u + ' (' + r.status + ')');
      await cache.put(u, r);
    }
    await Promise.allSettled(OPTIONAL.map(async u => {
      const r = await fetch(u, { cache: 'reload' });
      if (r.ok) await cache.put(u, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('apex-shell-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const OFFLINE_HTML = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>APEX offline</title><body style="font:16px system-ui;padding:24px"><h2>APEX is offline</h2><p>The app files are not cached yet. Connect once and reload. Your saved data is safe on this device.</p></body>';

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(handle(e, req, url, req.mode === 'navigate'));
});

async function handle(e, req, url, isNav) {
  const cacheable = isNav || SHELL.has(url.pathname);
  const key = isNav ? 'index.html' : url.pathname;     // normalised: no query-string variants
  const cached = cacheable ? await caches.match(key, { ignoreSearch: true }) : undefined;
  const net = fetch(req).then(res => {
    if (cacheable && res.ok && res.type === 'basic') { // never cache errors or opaque responses
      const copy = res.clone();
      try { e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {})); } catch (_) { /* event already finished (slow network path) */ }
    }
    return res;
  }).catch(() => null);
  const timeout = new Promise(ok => setTimeout(() => ok(null), NET_TIMEOUT_MS));
  const res = await Promise.race([net, timeout]);
  if (res && res.ok) return res;                       // fresh success
  if (cached) return cached;                           // offline, slow, or server error: use cache
  if (res) return res;                                 // real error response, uncached, passed through
  if (isNav) return new Response(OFFLINE_HTML, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  return new Response('', { status: 504, statusText: 'Offline and not cached' }); // no HTML for missing images/scripts
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
    }
    return self.clients.openWindow(self.registration.scope);
  })());
});
