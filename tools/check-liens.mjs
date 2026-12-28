/* Liens : suit tous les liens internes des cinq jeux depuis l'écran de choix et signale les pages introuvables,
   les erreurs et les fichiers absents. Avec --externes, teste aussi une fois chaque adresse extérieure.
   Serveur lancé à la racine : python3 -m http.server 8000, puis node tools/check-liens.mjs [--externes] */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.SMOKE_URL || 'http://localhost:8000/';
const vus = new Set(['#/jeux', '#/']), file = [...vus], ko = new Set(), dehors = new Map(), origine = new Map();
const b = await chromium.launch(), c = await b.newContext({ reducedMotion: 'reduce' });
await c.route(u => !u.href.startsWith(base), r => r.abort());
await c.addInitScript(() => localStorage.setItem('codex.maCiv', '"francais"'));
let actifs = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  const p = await c.newPage(); let ici = '';
  p.on('pageerror', e => ko.add(`${ici} : ${e.message}`));
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) ko.add(`${ici} : ${r.url().slice(base.length)} absent (${r.status()})`); });
  await p.goto(base); await p.waitForSelector('[data-jeu-carte]');
  while (file.length || actifs) {
    if (!file.length) { await p.waitForTimeout(20); continue; }
    actifs++; ici = file.shift();
    const { liens, titre } = await p.evaluate(async h => {
      history.replaceState(null, '', h); await route();
      return { titre: document.querySelector('#view h1')?.textContent || '', liens: [...document.querySelectorAll('#view a[href], .side a[href], .foot a[href], [data-foot] a[href]')].map(a => a.getAttribute('href')) };
    }, ici).catch(e => ({ liens: [], titre: 'Oups ' + e.message.split('\n')[0] }));
    if (/^(Oups|Page introuvable|Introuvable|Build introuvable)/.test(titre) || (/^#\/e\/./.test(ici) && titre === 'Encyclopédie')) ko.add(`${ici} : ${titre} (lien trouvé sur ${origine.get(ici) || 'départ'})`);
    for (const l of liens) {
      if (/^https?:/.test(l)) { dehors.set(l, ici); if (/notion\.(com|so|site)/.test(l)) ko.add(`${ici} : renvoi vers Notion`); }
      else if (l.startsWith('#/') && !vus.has(l)) { vus.add(l); origine.set(l, ici); file.push(l); }
    }
    actifs--;
  }
}));
await b.close();
console.log(`${vus.size} pages suivies, ${dehors.size} adresses extérieures.`);
if (process.argv.includes('--externes')) {
  const q = [...dehors]; const refus = [];
  await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const [u, d] = q.shift(); try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if ([404, 410].includes(r.status)) ko.add(`${d} : ${u} répond ${r.status}`); else if (!r.ok) refus.push(`${r.status} ${u}`); } catch (e) { refus.push(`${e.cause?.code || e.name} ${u}`); } } }));
  if (refus.length) console.log(`${refus.length} non vérifiables :\n` + refus.join('\n'));
}
if (ko.size) { console.log([...ko].map(e => '✗ ' + e).join('\n')); process.exit(1); }
console.log('OK : aucun lien interne cassé.');
