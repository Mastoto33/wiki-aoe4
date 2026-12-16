/* Codex AoE IV — service worker : l'appli marche hors ligne une fois ouverte.
   Réseau d'abord (pour recevoir les mises à jour du wiki), cache si hors ligne. */
const V = 'codex-v14';
const CORE = ['./', 'index.html', 'styles.css', 'js/core.js', 'js/contenu.js', 'js/db.js', 'js/icones.js', 'js/nav.js', 'js/vues.js', 'js/profil.js', 'js/combat.js', 'js/meta.js', 'js/savoir.js', 'js/piliers.js', 'js/app.js', 'site.webmanifest', 'favicon.svg', 'icon-192.png', 'apple-touch-icon.png',
  'data/civs.json', 'data/matchups.json', 'data/guides.json', 'data/meta.json',
  'img/flags/francais.png', 'img/flags/japonais.png', 'img/flags/ecossais.png',
  'data/fiches/abbassides.json', 'data/fiches/anglais.json', 'data/fiches/ayyubides.json', 'data/fiches/byzantins.json', 'data/fiches/chinois.json', 'data/fiches/delhi.json', 'data/fiches/ecossais.json', 'data/fiches/francais.json', 'data/fiches/horde-or.json', 'data/fiches/japonais.json', 'data/fiches/jeanne.json', 'data/fiches/jin.json', 'data/fiches/lancastre.json', 'data/fiches/macedonienne.json', 'data/fiches/maliens.json', 'data/fiches/mongols.json', 'data/fiches/ordre-dragon.json', 'data/fiches/ottomans.json', 'data/fiches/rus.json', 'data/fiches/saint-empire.json', 'data/fiches/sengoku.json', 'data/fiches/templiers.json', 'data/fiches/tughluq.json', 'data/fiches/vikings.json', 'data/fiches/zhu-xi.json',
  'data/histoire/abbassides.md', 'data/histoire/anglais.md', 'data/histoire/ayyubides.md', 'data/histoire/byzantins.md', 'data/histoire/chinois.md', 'data/histoire/delhi.md', 'data/histoire/ecossais.md', 'data/histoire/francais.md', 'data/histoire/horde-or.md', 'data/histoire/japonais.md', 'data/histoire/jeanne.md', 'data/histoire/jin.md', 'data/histoire/lancastre.md', 'data/histoire/macedonienne.md', 'data/histoire/maliens.md', 'data/histoire/mongols.md', 'data/histoire/ordre-dragon.md', 'data/histoire/ottomans.md', 'data/histoire/rus.md', 'data/histoire/saint-empire.md', 'data/histoire/sengoku.md', 'data/histoire/templiers.md', 'data/histoire/tughluq.md', 'data/histoire/vikings.md', 'data/histoire/zhu-xi.md',
  'data/savoir/glossaire.json', 'data/savoir/focus.json', 'data/index.json', 'data/savoir/maison-sagesse.md', 'data/savoir/tughluq.md', 'data/savoir/tente-doree.md', 'data/savoir/impot-chinois.md', 'data/savoir/templiers.md', 'data/savoir/ottomans.md', 'data/savoir/vikings.md'];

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
