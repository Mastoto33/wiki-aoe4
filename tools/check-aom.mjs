// Contrôle des données Mythology : liens entre objets, images, builds sourcés. Usage : node tools/check-aom.mjs
import fs from 'fs';
const root = new URL('../', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL('data/aom/' + f + '.json', root)));
const base = J('base'), db = J('db'), meta = J('meta'), bo = J('bo'), errs = [], ko = m => errs.push(m);
const gods = Object.keys(base.dieux), has = id => Object.hasOwn(db.o, id);
if (gods.length !== 23) ko(`${gods.length} dieux majeurs au lieu de 23`);
if (base.pantheons.flatMap(p => p.dieux).sort().join() !== [...gods].sort().join()) ko('panthéons et dieux ne correspondent pas');
for (const g of gods) {
  const G = base.dieux[g];
  for (const f of [`dieu-${g}`, `art-${g}`]) if (!fs.existsSync(new URL(`img/aom/${f}.webp`, root))) ko(`${g} : image ${f} absente`);
  if (!G.plus?.length || !G.focus || !G.visage) ko(`${g} : fiche incomplète`);
  for (const a of [2, 3, 4]) if (G.choix.filter(c => base.mineurs[c[0]]?.age === a).length !== 2) ko(`${g} : il faut 2 dieux mineurs à l'âge ${a}`);
  for (const [m, ids] of G.choix) if (ids.filter(id => db.o[id]?.k === 'p').length !== 1) ko(`${g}/${m} : il faut un seul pouvoir`);
  for (const id of [...G.start, ...G.choix.flatMap(c => c[1]), ...db.tree[g].flat().map(x => x[1])]) if (!has(id)) ko(`${g} : objet inconnu ${id}`);
  if (meta.stats.filter(s => s.d === g).length !== 1) ko(`${g} : taux de victoire absent`);
}
for (const [id, x] of Object.entries(db.o)) {
  if (!x.n || !x.en || !x.d) ko(`${id} : nom ou description manquant`);
  if ('ub'.includes(x.k) && !(x.hp > 0 && x.ar.every(n => n >= 0 && n <= 100))) ko(`${id} : statistiques invalides`);
}
for (const b of bo.bo) {
  if (!bo.sources[b.src] || !/^https:\/\//.test(b.url) || !/^\d{4}-\d\d-\d\d$/.test(b.date)) ko(`build ${b.id} : source incomplète`);
  if (!gods.includes(b.d)) ko(`build ${b.id} : dieu inconnu`);
  const own = new Set([...base.dieux[b.d].start, ...base.dieux[b.d].choix.flatMap(c => c[1]), ...db.tree[b.d].flat().map(x => x[1])]);
  for (const s of [...b.e, ...(b.v || []).flatMap(v => v.e)]) for (const m of s.t.matchAll(/\[[^|\]]+\|([^\]]+)\]/g)) if (!own.has(m[1])) ko(`build ${b.id} : ${b.d} n'a pas ${m[1]}`);
}
console.log(errs.length ? `ÉCHEC (${errs.length}) :\n${errs.join('\n')}` : `OK : ${gods.length} dieux, ${Object.keys(base.mineurs).length} dieux mineurs, ${Object.keys(db.o).length} objets, ${bo.bo.length} builds sourcés`);
process.exit(errs.length ? 1 : 0);
