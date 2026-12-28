/* Chargement progressif et hors ligne (service worker actif sur 127.0.0.1).
   Serveur lancé à la racine : python3 -m http.server 8000, puis node tools/check-horsligne.mjs */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.SMOKE_URL?.replace('localhost', '127.0.0.1') || 'http://127.0.0.1:8000/';
const V = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/const V = '([^']+)'/)[1];
const JEUX = {
  iv: ['#/civ/francais/bo', '#/matchups/francais/anglais', '#/savoir/glossaire', '#/civ/rus/histoire'],
  aom: ['#/aom/dieu/zeus', '#/aom/bo'], aoe1: ['#/aoe1/civs', '#/aoe1/bo'], aoe2: ['#/aoe2/comparer/civs/francs/goths', '#/aoe2/bo'], aoe3: ['#/aoe3/civs', '#/aoe3/bo'],
};
const erreurs = [], ok = (v, m) => { if (!v) erreurs.push(m); };
const b = await chromium.launch();
const dansCache = (p, n) => p.evaluate(async ([v, n]) => { const c = await caches.open(v); return (await Promise.all(n.map(f => c.match(f)))).every(Boolean); }, [V, n]);
const attendre = async (p, n) => { for (let i = 0; i < 100; i++) { if (await dansCache(p, n)) return true; await p.waitForTimeout(150); } return false; };
const src = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const liste = j => [...src.match(new RegExp(`\\n  ${j}: \\[([^\\]]*)\\]`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const ouvrir = async (p, h) => { await p.goto(base + h); await p.waitForFunction(() => document.querySelector('#view h1, #view .jeu'), null, { timeout: 8000 }); return p.locator('#view').innerText(); };

async function jeu(id) {
  const c = await b.newContext(), p = await c.newPage(), vus = [];
  c.on('request', r => { if (r.url().startsWith(base)) vus.push(r.url().slice(base.length)); });
  await ouvrir(p, ''); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(300);
  const trop = vus.filter(u => /^data\/|js\/(aom|aoe\d)\.js/.test(u));
  ok(!trop.length, `écran de choix : ${trop.length} fichiers de jeu chargés pour rien (${trop.slice(0, 3)})`);
  await ouvrir(p, JEUX[id][0]);
  ok(await attendre(p, liste(id)), `${id} : jeu incomplet dans le cache`);
  await c.setOffline(true);
  await ouvrir(p, ''); ok(await p.locator('[data-jeu-carte]').count() === 5, `${id} : écran de choix absent hors ligne`);
  for (const h of JEUX[id]) { await p.goto('about:blank'); const t = await ouvrir(p, h); ok(!t.startsWith('Oups') && t.length > 200, `${h} ne s'ouvre pas hors ligne : ${t.slice(0, 160).replace(/\n+/g, ' / ')}`); }
  /* un jeu jamais ouvert le dit clairement, sans page blanche, et repart dès que le réseau revient */
  const autre = id === 'aoe2' ? 'aoe3' : 'aoe2';
  await p.goto('about:blank'); ok((await ouvrir(p, `#/${autre}`)).includes('Impossible de charger'), `${autre} jamais ouvert : pas de message hors ligne`);
  await c.setOffline(false);
  await p.evaluate(() => { location.hash = '#/jeux'; }); await p.waitForSelector('[data-jeu-carte]');
  await p.evaluate(h => { location.hash = h; }, `#/${autre}/bo`); await p.waitForTimeout(1200);
  ok(!(await p.locator('#view').innerText()).startsWith('Oups'), `${autre} ne repart pas au retour du réseau`);
  await c.close();
}
/* mise à jour : les jeux gardés par l'ancienne version restent disponibles, l'ancien cache disparaît */
async function migration() {
  const c = await b.newContext(), p = await c.newPage();
  await p.goto(base + 'site.webmanifest');
  await p.evaluate(async () => { const k = await caches.open('codex-v1'); for (const f of ['data/aoe3/base.json', 'data/civs.json']) await k.add('/' + f); });
  await ouvrir(p, '');
  ok(await attendre(p, [...liste('aoe3'), ...liste('iv')]), 'mise à jour : un jeu déjà gardé est perdu');
  await p.waitForFunction(async () => !(await caches.has('codex-v1')), null, { timeout: 8000 }).catch(() => erreurs.push('mise à jour : ancien cache toujours là'));
  ok(!await dansCache(p, ['data/aoe2/base.json']), 'mise à jour : jeu jamais ouvert téléchargé');
  await c.close();
}
await Promise.all([...Object.keys(JEUX).map(jeu), migration()].map(t => t.catch(e => erreurs.push(e.message.split('\n')[0]))));
await b.close();
if (erreurs.length) { console.log(erreurs.map(e => '✗ ' + e).join('\n')); process.exit(1); }
console.log('OK : écran de choix léger, cinq jeux gardés à leur ouverture et lisibles hors ligne, reprise du réseau, mise à jour sans perte.');
