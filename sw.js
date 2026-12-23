/* Codex AoE IV — service worker : l'appli marche hors ligne une fois ouverte.
   - code (HTML, JS, CSS) : réseau d'abord pour recevoir les mises à jour, mais 3 s maximum, puis le cache ;
   - données et images (data/, img/) : le cache d'abord (instantané, et hors ligne), mise à jour en arrière-plan.
   Chaque publication monte V : l'ancien cache est supprimé, les données sont donc rechargées à neuf.
   Le bouton « Tout télécharger » (Mon profil) demande simplement chaque fichier : ce service worker les garde. */
const V = 'codex-v30';
const CORE = ['./', 'index.html', 'styles.css', 'histoire.css', 'progression.css', 'partie.css', 'hub.css', 'js/core.js', 'js/contenu.js', 'js/histoire.js', 'js/db.js', 'js/icones.js', 'js/nav.js', 'js/vues.js', 'js/profil.js', 'js/combat.js', 'js/meta.js', 'js/partie.js', 'js/savoir.js', 'js/piliers.js', 'js/encyclo.js', 'js/entrainement.js', 'js/aom.js', 'js/aoe1.js', 'js/jeux.js', 'js/app.js', 'site.webmanifest', 'favicon.svg', 'icon-192.png', 'apple-touch-icon.png',
  'data/aom/base.json', 'data/aom/db.json', 'data/aom/meta.json', 'data/aom/bo.json', 'data/aom/histoire/grecs.md', 'data/aom/histoire/egyptiens.md', 'data/aom/histoire/nordiques.md', 'data/aom/histoire/atlantes.md', 'data/aom/histoire/chinois.md', 'data/aom/histoire/japonais.md', 'data/aom/histoire/azteques.md', 'data/aom/histoire/cles/grecs.json', 'data/aom/histoire/cles/egyptiens.json', 'data/aom/histoire/cles/nordiques.json', 'data/aom/histoire/cles/atlantes.json', 'data/aom/histoire/cles/chinois.json', 'data/aom/histoire/cles/japonais.json', 'data/aom/histoire/cles/azteques.json', 'img/covers/francais.webp', 'img/aom/art-zeus.webp',
  'data/aoe1/base.json', 'data/aoe1/db.json', 'data/aoe1/bo.json', 'data/aoe1/histoire/assyriens.md', 'data/aoe1/histoire/babyloniens.md', 'data/aoe1/histoire/carthaginois.md', 'data/aoe1/histoire/choson.md', 'data/aoe1/histoire/egyptiens.md', 'data/aoe1/histoire/grecs.md', 'data/aoe1/histoire/hittites.md', 'data/aoe1/histoire/lac-viet.md', 'data/aoe1/histoire/macedoniens.md', 'data/aoe1/histoire/minoens.md', 'data/aoe1/histoire/palmyriens.md', 'data/aoe1/histoire/perses.md', 'data/aoe1/histoire/pheniciens.md', 'data/aoe1/histoire/romains.md', 'data/aoe1/histoire/shang.md', 'data/aoe1/histoire/sumeriens.md', 'data/aoe1/histoire/yamato.md', 'data/aoe1/histoire/cles/assyriens.json', 'data/aoe1/histoire/cles/babyloniens.json', 'data/aoe1/histoire/cles/carthaginois.json', 'data/aoe1/histoire/cles/choson.json', 'data/aoe1/histoire/cles/egyptiens.json', 'data/aoe1/histoire/cles/grecs.json', 'data/aoe1/histoire/cles/hittites.json', 'data/aoe1/histoire/cles/lac-viet.json', 'data/aoe1/histoire/cles/macedoniens.json', 'data/aoe1/histoire/cles/minoens.json', 'data/aoe1/histoire/cles/palmyriens.json', 'data/aoe1/histoire/cles/perses.json', 'data/aoe1/histoire/cles/pheniciens.json', 'data/aoe1/histoire/cles/romains.json', 'data/aoe1/histoire/cles/shang.json', 'data/aoe1/histoire/cles/sumeriens.json', 'data/aoe1/histoire/cles/yamato.json',
  'data/civs.json', 'data/matchups.json', 'data/guides.json', 'data/meta.json',
  'img/flags/francais.png', 'img/flags/japonais.png', 'img/flags/ecossais.png',
  'data/fiches/abbassides.json', 'data/fiches/anglais.json', 'data/fiches/ayyubides.json', 'data/fiches/byzantins.json', 'data/fiches/chinois.json', 'data/fiches/delhi.json', 'data/fiches/ecossais.json', 'data/fiches/francais.json', 'data/fiches/horde-or.json', 'data/fiches/japonais.json', 'data/fiches/jeanne.json', 'data/fiches/jin.json', 'data/fiches/lancastre.json', 'data/fiches/macedonienne.json', 'data/fiches/maliens.json', 'data/fiches/mongols.json', 'data/fiches/ordre-dragon.json', 'data/fiches/ottomans.json', 'data/fiches/rus.json', 'data/fiches/saint-empire.json', 'data/fiches/sengoku.json', 'data/fiches/templiers.json', 'data/fiches/tughluq.json', 'data/fiches/vikings.json', 'data/fiches/zhu-xi.json',
  'data/histoire/abbassides.md', 'data/histoire/anglais.md', 'data/histoire/ayyubides.md', 'data/histoire/byzantins.md', 'data/histoire/chinois.md', 'data/histoire/delhi.md', 'data/histoire/ecossais.md', 'data/histoire/francais.md', 'data/histoire/horde-or.md', 'data/histoire/japonais.md', 'data/histoire/jeanne.md', 'data/histoire/jin.md', 'data/histoire/lancastre.md', 'data/histoire/macedonienne.md', 'data/histoire/maliens.md', 'data/histoire/mongols.md', 'data/histoire/ordre-dragon.md', 'data/histoire/ottomans.md', 'data/histoire/rus.md', 'data/histoire/saint-empire.md', 'data/histoire/sengoku.md', 'data/histoire/templiers.md', 'data/histoire/tughluq.md', 'data/histoire/vikings.md', 'data/histoire/zhu-xi.md',
  'data/histoire/cles/francais.json', 'data/histoire/cles/anglais.json', 'data/histoire/cles/saint-empire.json', 'data/histoire/cles/rus.json', 'data/histoire/cles/byzantins.json', 'data/histoire/cles/chinois.json', 'data/histoire/cles/japonais.json', 'data/histoire/cles/mongols.json', 'data/histoire/cles/delhi.json', 'data/histoire/cles/abbassides.json', 'data/histoire/cles/ottomans.json', 'data/histoire/cles/maliens.json', 'data/histoire/cles/vikings.json', 'data/histoire/cles/ecossais.json', 'data/histoire/cles/sengoku.json', 'data/histoire/cles/zhu-xi.json', 'data/histoire/cles/jin.json', 'data/histoire/cles/horde-or.json', 'data/histoire/cles/tughluq.json', 'data/histoire/cles/ayyubides.json', 'data/histoire/cles/ordre-dragon.json', 'data/histoire/cles/jeanne.json', 'data/histoire/cles/templiers.json', 'data/histoire/cles/macedonienne.json', 'data/histoire/cles/lancastre.json',
  'data/savoir/glossaire.json', 'data/savoir/focus.json', 'data/savoir/reperes.json', 'data/quiz.json', 'data/apprendre/parcours.json', 'data/index.json', 'data/savoir/maison-sagesse.md', 'data/savoir/tughluq.md', 'data/savoir/tente-doree.md', 'data/savoir/impot-chinois.md', 'data/savoir/templiers.md', 'data/savoir/ottomans.md', 'data/savoir/vikings.md'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('codex-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const TIMEOUT = 3000;
const put = (r, res) => { if (res.ok && res.type === 'basic') { const cl = res.clone(); caches.open(V).then(c => c.put(r, cl)); } return res; };
const fromCache = r => caches.match(r, { ignoreSearch: true });
/* réseau, abandonné au bout de 3 s si une copie existe en cache (réseau lent ou capricieux) */
function networkFirst(r) {
  /* no-cache : le navigateur revalide auprès du serveur au lieu de servir une copie HTTP périmée
     (sinon un app.js ancien pouvait côtoyer un profil.js récent et casser des formulaires) */
  const net = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => put(r, res));
  net.catch(() => {});
  const slow = new Promise(ok => setTimeout(ok, TIMEOUT)).then(() => fromCache(r)).then(m => m || net);
  return Promise.race([net, slow]).catch(() => fromCache(r).then(m => m || caches.match('index.html')));
}
function cacheFirst(e, r) {
  return fromCache(r).then(m => {
    const net = fetch(r).then(res => put(r, res));
    if (m) { e.waitUntil(net.catch(() => {})); return m; }
    return net;
  });
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    const p = u.pathname.slice(self.registration.scope.length - self.location.origin.length);
    e.respondWith(/^(data|img)\//.test(p) ? cacheFirst(e, r) : networkFirst(r));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(cacheFirst(e, r));
  }
});
