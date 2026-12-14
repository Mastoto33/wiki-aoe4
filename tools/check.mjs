// Vérifie la cohérence des données : node tools/check.mjs
import fs from 'fs';
const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const civs = read('data/civs.json').civs;
const slugs = new Set(civs.map(c => c.slug));
const errs = [];
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
for (const c of civs) {
  if (c.base && !slugs.has(c.base)) errs.push(`${c.slug} : base inconnue ${c.base}`);
  if (![1, 2, 3].includes(c.diff)) errs.push(`${c.slug} : difficulté invalide`);
  if (!fs.existsSync(new URL(`../data/db/${c.slug}.json`, import.meta.url))) errs.push(`${c.slug} : base de données absente (python3 tools/build_db.py)`);
  if (!fs.existsSync(new URL(`../img/db/${c.slug}.webp`, import.meta.url))) errs.push(`${c.slug} : sprite absent`);
  if (c.histoire && !fs.existsSync(new URL(`../data/histoire/${c.slug}.md`, import.meta.url))) errs.push(`${c.slug} : histoire absente`);
  if (!c.fiche) continue;
  const p = `data/fiches/${c.slug}.json`;
  if (!sw.includes(p)) errs.push(`${p} absent de sw.js`);
  const f = read(p);
  for (const k of ['intro', 'forces', 'faiblesses', 'unites', 'landmarks', 'phases', 'matchups', 'tips', 'bo', 'histoire']) if (!f[k]) errs.push(`${p} : champ ${k} manquant`);
  for (const v of f.variantes || []) if (!slugs.has(v)) errs.push(`${p} : variante inconnue ${v}`);
  for (const m of f.matchups) for (const e of m.ex) if (!slugs.has(e)) errs.push(`${p} : matchup, civ inconnue ${e}`);
  const ids = new Set();
  for (const b of f.bo) {
    if (ids.has(b.id)) errs.push(`${p} : BO en double ${b.id}`); ids.add(b.id);
    if (b.detail) {
      let lastAge = 1;
      for (const s of b.etapes) {
        if (!Array.isArray(s.vils) || s.vils.length !== 4) errs.push(`${p} ${b.id} : vils invalides`);
        if (s.age < lastAge) errs.push(`${p} ${b.id} : âges dans le désordre`); lastAge = s.age;
        if (s.vils.reduce((a, x) => a + x, 0) > s.pop) errs.push(`${p} ${b.id} pop ${s.pop} : plus de villageois que de population`);
      }
    } else if (!b.plan?.length) errs.push(`${p} ${b.id} : plan vide`);
  }
}
const mu = read('data/matchups.json');
for (const s of [...Object.keys(mu.civs), ...Object.keys(mu.variantes)]) if (!slugs.has(s)) errs.push(`matchups : civ inconnue ${s}`);
console.log(errs.length ? errs.join('\n') : `OK : ${civs.length} civs, ${civs.filter(c => c.fiche).length} fiches`);
process.exit(errs.length ? 1 : 0);
