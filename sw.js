/* Codex — service worker : chaque jeu marche hors ligne une fois ouvert.
   - code (HTML, JS, CSS) : réseau d'abord pour recevoir les mises à jour, mais 3 s maximum, puis le cache ;
   - données et images (data/, img/) : le cache d'abord (instantané, et hors ligne), mise à jour en arrière-plan.
   Chaque publication monte V : l'ancien cache est supprimé, les données sont donc rechargées à neuf.
   Le bouton « Tout télécharger » (Mon profil) demande simplement chaque fichier : ce service worker les garde. */
const V = 'codex-v39';
/* socle : le cadre et l'écran de choix, gardés dès la première visite */
const SOCLE = [
    './', 'index.html', 'styles.css', 'histoire.css', 'progression.css', 'partie.css', 'hub.css', 'js/core.js', 'js/contenu.js', 'js/histoire.js', 'js/db.js', 'js/icones.js',
    'js/nav.js', 'js/verdicts.js', 'js/vues.js', 'js/profil.js', 'js/combat.js', 'js/meta.js', 'js/partie.js', 'js/savoir.js', 'js/piliers.js', 'js/encyclo.js',
    'js/entrainement.js', 'js/jeux.js', 'js/app.js', 'site.webmanifest', 'favicon.svg', 'icon-192.png', 'apple-touch-icon.png', 'img/covers/entete.webp',
    'img/aom/art-zeus.webp', 'img/aoe1/couverture.webp', 'img/aoe2/couverture.webp', 'img/aoe3/couverture.webp'];
/* un jeu entier est gardé à sa première ouverture (message « garder » envoyé par js/jeux.js) */
const JEUX = {
  iv: [
    'data/civs.json', 'data/matchups.json', 'data/verdicts.json', 'data/guides.json', 'data/meta.json', 'img/flags/francais.png', 'img/flags/japonais.png',
    'img/flags/ecossais.png', 'data/fiches/abbassides.json', 'data/fiches/anglais.json', 'data/fiches/ayyubides.json', 'data/fiches/byzantins.json',
    'data/fiches/chinois.json', 'data/fiches/delhi.json', 'data/fiches/ecossais.json', 'data/fiches/francais.json', 'data/fiches/horde-or.json', 'data/fiches/japonais.json',
    'data/fiches/jeanne.json', 'data/fiches/jin.json', 'data/fiches/lancastre.json', 'data/fiches/macedonienne.json', 'data/fiches/maliens.json', 'data/fiches/mongols.json',
    'data/fiches/ordre-dragon.json', 'data/fiches/ottomans.json', 'data/fiches/rus.json', 'data/fiches/saint-empire.json', 'data/fiches/sengoku.json',
    'data/fiches/templiers.json', 'data/fiches/tughluq.json', 'data/fiches/vikings.json', 'data/fiches/zhu-xi.json', 'data/histoire/abbassides.md',
    'data/histoire/anglais.md', 'data/histoire/ayyubides.md', 'data/histoire/byzantins.md', 'data/histoire/chinois.md', 'data/histoire/delhi.md', 'data/histoire/ecossais.md',
    'data/histoire/francais.md', 'data/histoire/horde-or.md', 'data/histoire/japonais.md', 'data/histoire/jeanne.md', 'data/histoire/jin.md', 'data/histoire/lancastre.md',
    'data/histoire/macedonienne.md', 'data/histoire/maliens.md', 'data/histoire/mongols.md', 'data/histoire/ordre-dragon.md', 'data/histoire/ottomans.md',
    'data/histoire/rus.md', 'data/histoire/saint-empire.md', 'data/histoire/sengoku.md', 'data/histoire/templiers.md', 'data/histoire/tughluq.md', 'data/histoire/vikings.md',
    'data/histoire/zhu-xi.md', 'data/histoire/cles/francais.json', 'data/histoire/cles/anglais.json', 'data/histoire/cles/saint-empire.json', 'data/histoire/cles/rus.json',
    'data/histoire/cles/byzantins.json', 'data/histoire/cles/chinois.json', 'data/histoire/cles/japonais.json', 'data/histoire/cles/mongols.json',
    'data/histoire/cles/delhi.json', 'data/histoire/cles/abbassides.json', 'data/histoire/cles/ottomans.json', 'data/histoire/cles/maliens.json',
    'data/histoire/cles/vikings.json', 'data/histoire/cles/ecossais.json', 'data/histoire/cles/sengoku.json', 'data/histoire/cles/zhu-xi.json', 'data/histoire/cles/jin.json',
    'data/histoire/cles/horde-or.json', 'data/histoire/cles/tughluq.json', 'data/histoire/cles/ayyubides.json', 'data/histoire/cles/ordre-dragon.json',
    'data/histoire/cles/jeanne.json', 'data/histoire/cles/templiers.json', 'data/histoire/cles/macedonienne.json', 'data/histoire/cles/lancastre.json',
    'data/savoir/glossaire.json', 'data/savoir/focus.json', 'data/savoir/reperes.json', 'data/quiz.json', 'data/apprendre/parcours.json', 'data/index.json',
    'data/savoir/maison-sagesse.md', 'data/savoir/tughluq.md', 'data/savoir/tente-doree.md', 'data/savoir/impot-chinois.md', 'data/savoir/templiers.md',
    'data/savoir/ottomans.md', 'data/savoir/vikings.md', 'img/covers/francais.webp',
    'data/db/abbassides.json', 'data/db/anglais.json', 'data/db/ayyubides.json', 'data/db/byzantins.json', 'data/db/chinois.json', 'data/db/delhi.json',
    'data/db/ecossais.json', 'data/db/francais.json', 'data/db/horde-or.json', 'data/db/japonais.json', 'data/db/jeanne.json', 'data/db/jin.json', 'data/db/lancastre.json',
    'data/db/macedonienne.json', 'data/db/maliens.json', 'data/db/mongols.json', 'data/db/ordre-dragon.json', 'data/db/ottomans.json', 'data/db/rus.json',
    'data/db/saint-empire.json', 'data/db/sengoku.json', 'data/db/templiers.json', 'data/db/tughluq.json', 'data/db/vikings.json', 'data/db/zhu-xi.json'],
  aom: [
    'js/aom.js', 'data/aom/base.json', 'data/aom/db.json', 'data/aom/meta.json', 'data/aom/bo.json', 'data/aom/histoire/grecs.md', 'data/aom/histoire/egyptiens.md',
    'data/aom/histoire/nordiques.md', 'data/aom/histoire/atlantes.md', 'data/aom/histoire/chinois.md', 'data/aom/histoire/japonais.md', 'data/aom/histoire/azteques.md',
    'data/aom/histoire/cles/grecs.json', 'data/aom/histoire/cles/egyptiens.json', 'data/aom/histoire/cles/nordiques.json', 'data/aom/histoire/cles/atlantes.json',
    'data/aom/histoire/cles/chinois.json', 'data/aom/histoire/cles/japonais.json', 'data/aom/histoire/cles/azteques.json', 'img/aom/entete.webp'],
  aoe1: [
    'js/aoe1.js', 'img/aoe1/entete.webp', 'data/aoe1/base.json', 'data/aoe1/db.json', 'data/aoe1/bo.json', 'data/aoe1/histoire/assyriens.md',
    'data/aoe1/histoire/babyloniens.md', 'data/aoe1/histoire/carthaginois.md', 'data/aoe1/histoire/choson.md', 'data/aoe1/histoire/egyptiens.md',
    'data/aoe1/histoire/grecs.md', 'data/aoe1/histoire/hittites.md', 'data/aoe1/histoire/lac-viet.md', 'data/aoe1/histoire/macedoniens.md', 'data/aoe1/histoire/minoens.md',
    'data/aoe1/histoire/palmyriens.md', 'data/aoe1/histoire/perses.md', 'data/aoe1/histoire/pheniciens.md', 'data/aoe1/histoire/romains.md', 'data/aoe1/histoire/shang.md',
    'data/aoe1/histoire/sumeriens.md', 'data/aoe1/histoire/yamato.md', 'data/aoe1/histoire/cles/assyriens.json', 'data/aoe1/histoire/cles/babyloniens.json',
    'data/aoe1/histoire/cles/carthaginois.json', 'data/aoe1/histoire/cles/choson.json', 'data/aoe1/histoire/cles/egyptiens.json', 'data/aoe1/histoire/cles/grecs.json',
    'data/aoe1/histoire/cles/hittites.json', 'data/aoe1/histoire/cles/lac-viet.json', 'data/aoe1/histoire/cles/macedoniens.json', 'data/aoe1/histoire/cles/minoens.json',
    'data/aoe1/histoire/cles/palmyriens.json', 'data/aoe1/histoire/cles/perses.json', 'data/aoe1/histoire/cles/pheniciens.json', 'data/aoe1/histoire/cles/romains.json',
    'data/aoe1/histoire/cles/shang.json', 'data/aoe1/histoire/cles/sumeriens.json', 'data/aoe1/histoire/cles/yamato.json'],
  aoe2: [
    'js/aoe2.js', 'img/aoe2/entete.webp', 'data/aoe2/base.json', 'data/aoe2/db.json', 'data/aoe2/meta.json', 'data/aoe2/bo.json', 'data/aoe2/histoire/armeniens.md',
    'data/aoe2/histoire/cles/armeniens.json', 'data/aoe2/histoire/azteques.md', 'data/aoe2/histoire/cles/azteques.json', 'data/aoe2/histoire/bengalis.md',
    'data/aoe2/histoire/cles/bengalis.json', 'data/aoe2/histoire/berberes.md', 'data/aoe2/histoire/cles/berberes.json', 'data/aoe2/histoire/birmans.md',
    'data/aoe2/histoire/cles/birmans.json', 'data/aoe2/histoire/bohemiens.md', 'data/aoe2/histoire/cles/bohemiens.json', 'data/aoe2/histoire/bourguignons.md',
    'data/aoe2/histoire/cles/bourguignons.json', 'data/aoe2/histoire/britanniques.md', 'data/aoe2/histoire/cles/britanniques.json', 'data/aoe2/histoire/bulgares.md',
    'data/aoe2/histoire/cles/bulgares.json', 'data/aoe2/histoire/byzantins.md', 'data/aoe2/histoire/cles/byzantins.json', 'data/aoe2/histoire/celtes.md',
    'data/aoe2/histoire/cles/celtes.json', 'data/aoe2/histoire/chinois.md', 'data/aoe2/histoire/cles/chinois.json', 'data/aoe2/histoire/coreens.md',
    'data/aoe2/histoire/cles/coreens.json', 'data/aoe2/histoire/coumans.md', 'data/aoe2/histoire/cles/coumans.json', 'data/aoe2/histoire/danois.md',
    'data/aoe2/histoire/cles/danois.json', 'data/aoe2/histoire/dravidiens.md', 'data/aoe2/histoire/cles/dravidiens.json', 'data/aoe2/histoire/espagnols.md',
    'data/aoe2/histoire/cles/espagnols.json', 'data/aoe2/histoire/ethiopiens.md', 'data/aoe2/histoire/cles/ethiopiens.json', 'data/aoe2/histoire/francs.md',
    'data/aoe2/histoire/cles/francs.json', 'data/aoe2/histoire/georgiens.md', 'data/aoe2/histoire/cles/georgiens.json', 'data/aoe2/histoire/goths.md',
    'data/aoe2/histoire/cles/goths.json', 'data/aoe2/histoire/gurjaras.md', 'data/aoe2/histoire/cles/gurjaras.json', 'data/aoe2/histoire/hindoustanis.md',
    'data/aoe2/histoire/cles/hindoustanis.json', 'data/aoe2/histoire/huns.md', 'data/aoe2/histoire/cles/huns.json', 'data/aoe2/histoire/incas.md',
    'data/aoe2/histoire/cles/incas.json', 'data/aoe2/histoire/italiens.md', 'data/aoe2/histoire/cles/italiens.json', 'data/aoe2/histoire/japonais.md',
    'data/aoe2/histoire/cles/japonais.json', 'data/aoe2/histoire/jurchen.md', 'data/aoe2/histoire/cles/jurchen.json', 'data/aoe2/histoire/khitan.md',
    'data/aoe2/histoire/cles/khitan.json', 'data/aoe2/histoire/khmers.md', 'data/aoe2/histoire/cles/khmers.json', 'data/aoe2/histoire/lituaniens.md',
    'data/aoe2/histoire/cles/lituaniens.json', 'data/aoe2/histoire/magyars.md', 'data/aoe2/histoire/cles/magyars.json', 'data/aoe2/histoire/malais.md',
    'data/aoe2/histoire/cles/malais.json', 'data/aoe2/histoire/maliens.md', 'data/aoe2/histoire/cles/maliens.json', 'data/aoe2/histoire/mapuche.md',
    'data/aoe2/histoire/cles/mapuche.json', 'data/aoe2/histoire/mayas.md', 'data/aoe2/histoire/cles/mayas.json', 'data/aoe2/histoire/mongols.md',
    'data/aoe2/histoire/cles/mongols.json', 'data/aoe2/histoire/muisca.md', 'data/aoe2/histoire/cles/muisca.json', 'data/aoe2/histoire/perses.md',
    'data/aoe2/histoire/cles/perses.json', 'data/aoe2/histoire/polonais.md', 'data/aoe2/histoire/cles/polonais.json', 'data/aoe2/histoire/portugais.md',
    'data/aoe2/histoire/cles/portugais.json', 'data/aoe2/histoire/romains.md', 'data/aoe2/histoire/cles/romains.json', 'data/aoe2/histoire/sarrasins.md',
    'data/aoe2/histoire/cles/sarrasins.json', 'data/aoe2/histoire/saxons.md', 'data/aoe2/histoire/cles/saxons.json', 'data/aoe2/histoire/shu.md',
    'data/aoe2/histoire/cles/shu.json', 'data/aoe2/histoire/siciliens.md', 'data/aoe2/histoire/cles/siciliens.json', 'data/aoe2/histoire/slaves.md',
    'data/aoe2/histoire/cles/slaves.json', 'data/aoe2/histoire/tatars.md', 'data/aoe2/histoire/cles/tatars.json', 'data/aoe2/histoire/teutons.md',
    'data/aoe2/histoire/cles/teutons.json', 'data/aoe2/histoire/tupi.md', 'data/aoe2/histoire/cles/tupi.json', 'data/aoe2/histoire/turcs.md',
    'data/aoe2/histoire/cles/turcs.json', 'data/aoe2/histoire/varegues.md', 'data/aoe2/histoire/cles/varegues.json', 'data/aoe2/histoire/vietnamiens.md',
    'data/aoe2/histoire/cles/vietnamiens.json', 'data/aoe2/histoire/vikings.md', 'data/aoe2/histoire/cles/vikings.json', 'data/aoe2/histoire/wei.md',
    'data/aoe2/histoire/cles/wei.json', 'data/aoe2/histoire/wu.md', 'data/aoe2/histoire/cles/wu.json', 'img/aoe2/unites.webp', 'img/aoe2/batiments.webp',
    'img/aoe2/technos.webp'],
  aoe3: [
    'js/aoe3.js', 'img/aoe3/entete.webp', 'data/aoe3/base.json', 'data/aoe3/db.json', 'data/aoe3/meta.json', 'data/aoe3/bo.json', 'data/aoe3/histoire/allemands.md',
    'data/aoe3/histoire/cles/allemands.json', 'data/aoe3/histoire/azteques.md', 'data/aoe3/histoire/cles/azteques.json', 'data/aoe3/histoire/britanniques.md',
    'data/aoe3/histoire/cles/britanniques.json', 'data/aoe3/histoire/chinois.md', 'data/aoe3/histoire/cles/chinois.json', 'data/aoe3/histoire/danois.md',
    'data/aoe3/histoire/cles/danois.json', 'data/aoe3/histoire/espagnols.md', 'data/aoe3/histoire/cles/espagnols.json', 'data/aoe3/histoire/etats-unis.md',
    'data/aoe3/histoire/cles/etats-unis.json', 'data/aoe3/histoire/ethiopiens.md', 'data/aoe3/histoire/cles/ethiopiens.json', 'data/aoe3/histoire/francais.md',
    'data/aoe3/histoire/cles/francais.json', 'data/aoe3/histoire/haoussas.md', 'data/aoe3/histoire/cles/haoussas.json', 'data/aoe3/histoire/haudenosaunee.md',
    'data/aoe3/histoire/cles/haudenosaunee.json', 'data/aoe3/histoire/incas.md', 'data/aoe3/histoire/cles/incas.json', 'data/aoe3/histoire/indiens.md',
    'data/aoe3/histoire/cles/indiens.json', 'data/aoe3/histoire/italiens.md', 'data/aoe3/histoire/cles/italiens.json', 'data/aoe3/histoire/japonais.md',
    'data/aoe3/histoire/cles/japonais.json', 'data/aoe3/histoire/lakotas.md', 'data/aoe3/histoire/cles/lakotas.json', 'data/aoe3/histoire/maltais.md',
    'data/aoe3/histoire/cles/maltais.json', 'data/aoe3/histoire/mexicains.md', 'data/aoe3/histoire/cles/mexicains.json', 'data/aoe3/histoire/neerlandais.md',
    'data/aoe3/histoire/cles/neerlandais.json', 'data/aoe3/histoire/ottomans.md', 'data/aoe3/histoire/cles/ottomans.json', 'data/aoe3/histoire/polonais.md',
    'data/aoe3/histoire/cles/polonais.json', 'data/aoe3/histoire/portugais.md', 'data/aoe3/histoire/cles/portugais.json', 'data/aoe3/histoire/russes.md',
    'data/aoe3/histoire/cles/russes.json', 'data/aoe3/histoire/suedois.md', 'data/aoe3/histoire/cles/suedois.json', 'img/aoe3/civ-allemands.svg', 'img/aoe3/civ-azteques.svg',
    'img/aoe3/civ-britanniques.svg', 'img/aoe3/civ-chinois.svg', 'img/aoe3/civ-danois.svg', 'img/aoe3/civ-espagnols.svg', 'img/aoe3/civ-etats-unis.svg',
    'img/aoe3/civ-ethiopiens.svg', 'img/aoe3/civ-francais.svg', 'img/aoe3/civ-haoussas.svg', 'img/aoe3/civ-haudenosaunee.svg', 'img/aoe3/civ-incas.svg',
    'img/aoe3/civ-indiens.svg', 'img/aoe3/civ-italiens.svg', 'img/aoe3/civ-japonais.svg', 'img/aoe3/civ-lakotas.svg', 'img/aoe3/civ-maltais.svg',
    'img/aoe3/civ-mexicains.svg', 'img/aoe3/civ-neerlandais.svg', 'img/aoe3/civ-ottomans.svg', 'img/aoe3/civ-polonais.svg', 'img/aoe3/civ-portugais.svg',
    'img/aoe3/civ-russes.svg', 'img/aoe3/civ-suedois.svg']
};

const frais = f => new Request(f, { cache: 'no-cache' }); // jamais une copie HTTP périmée d'une version précédente
/* ajoute au cache ce qui manque d'un jeu, par petits paquets ; un fichier raté sera repris à la prochaine ouverture */
async function garder(jeu) {
  const c = await caches.open(V), reste = [];
  for (const f of JEUX[jeu] || []) if (!await c.match(f)) reste.push(f);
  await Promise.all(Array.from({ length: 6 }, async () => { while (reste.length) await c.add(frais(reste.shift())).catch(() => {}); }));
}
self.addEventListener('message', e => { if (Object.hasOwn(JEUX, e.data?.garder ?? '')) e.waitUntil(garder(e.data.garder)); });
const anciens = async () => (await caches.keys()).filter(k => k.startsWith('codex-') && k !== V);
/* nouvelle version : le socle, puis les jeux que l'ancienne gardait déjà ; l'ancienne sert les pages en attendant */
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await (await caches.open(V)).addAll(SOCLE.map(frais));
    for (const k of await anciens()) { const c = await caches.open(k); for (const j in JEUX) if (await c.match(JEUX[j].find(f => f.endsWith('.json')))) await garder(j); }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(anciens().then(ks => Promise.all(ks.map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
  return Promise.race([net, slow]).catch(() => fromCache(r).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())));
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
