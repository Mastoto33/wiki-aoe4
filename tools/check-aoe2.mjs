// Contrôle des données AoE II (Definitive Edition) : fiches, images, liens, builds sourcés, histoire. Usage : node tools/check-aoe2.mjs
import fs from 'fs';
const root = new URL('../', import.meta.url), errs = [], ko = m => errs.push(m);
const lire = f => fs.readFileSync(new URL(f, root), 'utf8'), J = f => JSON.parse(lire(f)), la = f => fs.existsSync(new URL(f, root));
const base = J('data/aoe2/base.json'), db = J('data/aoe2/db.json'), bo = J('data/aoe2/bo.json'), meta = J('data/aoe2/meta.json'), sw = lire('sw.js');
const civs = base.civs, slugs = Object.keys(civs), refs = t => [...t.matchAll(/\[[^|\]]+\|([^\]]+)\]/g)].map(m => m[1]);
if (slugs.length !== 56) ko(`${slugs.length} civs au lieu de 56`);
for (const f of ['js/aoe2.js', 'data/aoe2/base.json', 'data/aoe2/db.json', 'data/aoe2/bo.json', 'data/aoe2/meta.json']) if (!sw.includes(`'${f}'`)) ko(`${f} absent de sw.js`);
for (const s of slugs) {
  const c = civs[s];
  for (const f of [`civ-${s}`, `art-${s}`]) if (!la(`img/aoe2/${f}.webp`)) ko(`${s} : image ${f} absente`);
  if (!la(`img/aoe2/village-${s}.svg`)) ko(`${s} : village absent (node tools/aoe2/villages.mjs ${s})`);
  for (const k of ['nom', 'en', 'phrase', 'equipe', 'periode']) if (!c[k]) ko(`${s} : champ ${k} vide`);
  if (!(c.plus?.length >= 3) || !c.forces?.length || !c.faibles?.length || c.plan?.length !== 3) ko(`${s} : fiche incomplète`);
  for (const id of [...c.non, ...c.plus.flatMap(p => p[1] || []), ...refs(JSON.stringify(c))]) if (!Object.hasOwn(db.o, id)) ko(`${s} : objet inconnu ${id}`);
}
for (const [id, x] of Object.entries(db.o)) if (!x.n || !x.en) ko(`${id} : nom manquant`);
for (const b of bo.bo) {
  if (!bo.sources[b.src] || !/^https:\/\//.test(b.url || bo.sources[b.src].url)) ko(`build ${b.id} : source incomplète`);
  if (!b.civs?.length || !bo.cats.some(c => c[0] === b.cat)) ko(`build ${b.id} : civs ou famille manquante`);
  for (const s of b.civs) if (!civs[s]) ko(`build ${b.id} : civ inconnue ${s}`);
  for (const id of refs(JSON.stringify(b))) if (!Object.hasOwn(db.o, id)) ko(`build ${b.id} : objet inconnu ${id}`);
}
if (new Set(bo.bo.map(b => b.id)).size !== bo.bo.length || !bo.bo.some(b => b.id === 'eclaireurs-22')) ko('builds : identifiant en double, ou « eclaireurs-22 » (lié par la page Les bases) absent');
for (const s of slugs) if (!(meta.wr[s] > 30 && meta.wr[s] < 70)) ko(`meta : taux de victoire manquant ou aberrant (${s})`);
for (const [a, b, w] of meta.duels) if (!civs[a] || !civs[b] || a === b || !(w > 20 && w < 80)) ko(`meta : duel invalide ${a} / ${b}`);
/* histoire : récit et guide de lecture au même format que data/histoire/cles, avec « civ » pour les liens entre civs */
for (const s of slugs) {
  const m = `data/aoe2/histoire/${s}.md`, f = `data/aoe2/histoire/cles/${s}.json`;
  if (!la(m) || !la(f)) { ko(`${s} : histoire absente`); continue; }
  for (const x of [m, f]) if (!sw.includes(`'${x}'`)) ko(`${x} absent de sw.js`);
  const t = lire(m), g = J(f);
  if (!/^sources: \[.+\]\(https:/.test(t) || (t.match(/^## /gm) || []).length < 3) ko(`${m} : sources ou chapitres manquants`);
  for (const id of refs(t)) { if (!Object.hasOwn(db.o, id)) ko(`${m} : objet inconnu ${id}`); }
  for (const k of ['essentiel', 'avant', 'pendant', 'apres', 'reste', 'retenir']) if (!g[k]) ko(`${f} : champ ${k} vide`);
  for (const [k, min] of [['dates', 6], ['cles', 3], ['personnages', 4], ['lieux', 4], ['ailleurs', 2]]) if (!(g[k]?.length >= min)) ko(`${f} : ${k}, au moins ${min} attendus`);
  for (const a of g.ailleurs) if (a.civ === s || !civs[a.civ]) ko(`${f} : lien « ailleurs » invalide (${a.civ})`);
  if (g.carte?.points.length !== g.lieux.length) ko(`${f} : carte à redessiner (node tools/build_cartes.mjs)`);
}
console.log(errs.length ? `ÉCHEC (${errs.length}) :\n${errs.join('\n')}` : `OK : ${slugs.length} civs, ${Object.keys(db.o).length} objets, ${bo.bo.length} builds sourcés, ${slugs.length} histoires`);
process.exit(errs.length ? 1 : 0);
