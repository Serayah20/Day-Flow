// DayFlow service worker: lets the app open offline.
// Never touches Supabase or any other API — only the page, its bundled scripts, icons and fonts.
//
// Bump CACHE whenever the page's <head> changes: the new worker deletes every older cache on
// activate, so an outdated index.html (e.g. one without the home-screen icon tags) can't linger.
const CACHE = 'dayflow-shell-v2';
const SHELL = [
  './', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'vendor/react.production.min.js', 'vendor/react-dom.production.min.js', 'vendor/supabase.js',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  // `reload` bypasses the HTTP cache so the shell is always the freshly deployed version
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== self.location.origin && !fonts) return;
  const put = (key, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return res; };
  if (req.mode === 'navigate') {
    // Always ask the network first (revalidating past the HTTP cache) so the newest page — with
    // its current icon/manifest tags — is what gets shown and saved. The cache is only an offline fallback.
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => put('./', res))
        .catch(() => caches.match('./').then(r => r || caches.match(req)))
    );
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => put(req, res)).catch(() => hit);
    return hit || net;
  }));
});
