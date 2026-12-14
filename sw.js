/* Codex AoE IV — service worker : l'appli marche hors ligne une fois ouverte.
   Réseau d'abord (pour recevoir les mises à jour du wiki), cache si hors ligne. */
const V = 'codex-v4';
const CORE = ['./', 'index.html', 'app.js', 'site.webmanifest', 'favicon.svg', 'icon-192.png', 'apple-touch-icon.png',
  'data/civs.json', 'data/matchups.json', 'data/guides.json',
  'img/flags/francais.png', 'img/flags/japonais.png', 'img/flags/ecossais.png',
  'data/fiches/francais.json', 'data/fiches/japonais.json', 'data/fiches/ecossais.json',
  'data/histoire/francais.md', 'data/histoire/japonais.md', 'data/histoire/ecossais.md'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('codex-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin || u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cl = res.clone(); caches.open(V).then(c => c.put(r, cl)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
  }
});
