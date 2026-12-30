// Offline support for /stats-practice/. Network first, so a rebuilt page
// (new content or new password) shows up as soon as you're online; falls back
// to the cached copy when offline. The cached page is the encrypted one.
const CACHE = 'stats-practice-v1';
const FILES = ['/stats-practice/', '/stats-practice/manifest.webmanifest', '/stats-practice/icon-192.png', '/stats-practice/icon-512.png', '/stats-practice/icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith('/stats-practice/')) return;
  const key = req.mode === 'navigate' ? '/stats-practice/' : req;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key).then(r => r || Response.error()))
  );
});
