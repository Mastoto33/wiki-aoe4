// Verdicts des matchups : une seule valeur par duel, la même des deux côtés, dans toute l'app. node tools/check-verdicts.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const txt = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), read = p => JSON.parse(txt(p));
const errs = [], ko = m => errs.push(m);
const civs = read('data/civs.json').civs, slugs = civs.map(c => c.slug), V = read('data/verdicts.json'), meta = read('data/meta.json');

/* 1. les données : les 300 paires, chacune une fois, avec des valeurs plausibles, sur le patch affiché par l'app */
const attendu = slugs.flatMap(a => slugs.filter(b => a < b).map(b => `${a}|${b}`)), cles = Object.keys(V.paires);
for (const k of attendu) if (!V.paires[k]) ko(`duel absent : ${k}`);
for (const k of cles) if (!attendu.includes(k)) ko(`duel inconnu ou à l'envers : ${k}`);
if ((txt('data/verdicts.json').match(/^\s+"[^"|]+\|[^"]+":/gm) || []).length !== cles.length) ko('un duel est écrit deux fois');
for (const [k, [wr, n, bas, nb, haut, nh]] of Object.entries(V.paires)) {
  if (!(wr > 20 && wr < 80) || !Number.isInteger(n) || n < 1) ko(`${k} : ${wr} % sur ${n} parties, valeur invalide`);
  if (nb + nh > n || (nb && bas == null) || (nh && haut == null)) ko(`${k} : tranches de niveau incohérentes`);
}
if (V.patch !== meta.patch.nom.replace(/^Patch\s*/, '')) ko(`verdicts du patch ${V.patch}, alors que l'app est au ${meta.patch.nom} : relance node tools/build_verdicts.mjs`);

/* 2. la règle : jamais deux camps favoris, jamais deux camps en difficulté, la même certitude des deux côtés */
const box = vm.createContext({}), ex = c => vm.runInContext(c, box);
vm.runInContext(`const document = { addEventListener() {}, querySelector() {}, querySelectorAll() { return []; } };` + txt('js/core.js') + txt('js/verdicts.js'), box);
box.V = V; box.civs = civs; ex('D.civs = civs; D.verdicts = V; civs.forEach(c => { D.bySlug[c.slug] = c; });');
const N = { '+': 0, '-': 0, '=': 0, '?': 0 }, inv = { '+': '-', '-': '+', '=': '=', '?': '?' };
for (const a of slugs) for (const b of slugs) {
  const x = ex(`verdict(${JSON.stringify(a)}, ${JSON.stringify(b)})`), y = ex(`verdict(${JSON.stringify(b)}, ${JSON.stringify(a)})`);
  if (a === b) { if (x) ko(`${a} : un miroir ne doit pas avoir de verdict`); continue; }
  if (inv[x.k] !== y.k) ko(`${a} contre ${b} : « ${x.nom} » d'un côté, « ${y.nom} » de l'autre`);
  if (Math.abs(x.wr + y.wr - 100) > .051 || x.n !== y.n) ko(`${a} contre ${b} : ${x.wr} % et ${y.wr} % ne se répondent pas`);
  if (a < b) N[x.k]++;
}
for (const [wr, n, k] of [[60, 1000, '+'], [40, 1000, '-'], [50.4, 2000, '='], [56, 100, '?'], [51.5, 20000, '='], [50, 0, '?']]) if (ex(`jugeWr(${wr}, ${n})`) !== k) ko(`règle : ${wr} % sur ${n} parties devrait donner « ${k} »`);

/* 3. les fiches et le code : aucun verdict écrit ailleurs que dans data/verdicts.json */
for (const s of slugs) for (const m of read(`data/fiches/${s}.json`).matchups) {
  if ('eval' in m) ko(`fiche ${s}, « ${m.type} » : champ eval interdit, le verdict vient de data/verdicts.json`);
  if (/\b(dé)?favorable\b|\béquilibré\b/i.test(m.comment)) ko(`fiche ${s}, « ${m.type} » : le conseil contient un verdict`);
}
for (const f of fs.readdirSync(new URL('../js/', import.meta.url))) if (/\.eval\b/.test(txt('js/' + f))) ko(`js/${f} : lit encore un verdict de fiche`);

/* 4. les phrases qui citent un duel ou un classement doivent rester vraies : { civ, contre, sens } */
const pire = s => ex(`duelsDe(${JSON.stringify(s)}).at(-1).c.slug`), w = (a, b) => ex(`verdict(${JSON.stringify(a)}, ${JSON.stringify(b)})`);
if (pire('vikings') !== 'zhu-xi') ko('« Zhu Xi, pire matchup des Vikings » (fiche Vikings, meta.json) n\'est plus vrai');
if (w('vikings', 'tughluq').k !== '+') ko('« Tughluq, un des meilleurs matchups des Vikings » n\'est plus vrai');
if (w('maliens', 'vikings').k !== '-') ko('« Vikings contre Maliens » (fiche Maliens) n\'est plus vrai');

/* 5. AoE II : un duel publié des deux côtés donne un seul chiffre */
const A2 = read('data/aoe2/meta.json');
ex(txt('js/aoe2.js').match(/const O2 = .*?;\n/)[0].replace('const', 'var') + txt('js/aoe2.js').match(/const duels2 = [\s\S]*?;\n(?=const ao2Bo)/)[0].replace('const', 'var'));
box.A2 = A2; ex('O2.meta = A2;');
for (const [a, b] of A2.duels) {
  const x = ex(`duels2(${JSON.stringify(a)}).find(d => d[0] === ${JSON.stringify(b)})[1]`), y = ex(`duels2(${JSON.stringify(b)}).find(d => d[0] === ${JSON.stringify(a)})[1]`);
  if (Math.abs(x + y - 100) > .11) ko(`AoE II, ${a} contre ${b} : ${x} % et ${y} %`);
}
console.log(errs.length ? `ÉCHEC (${errs.length}) :\n` + errs.join('\n') : `OK : ${cles.length} duels cohérents dans les deux sens (${N['+'] + N['-']} avec un favori, ${N['=']} équilibrés, ${N['?']} incertains), ${A2.duels.length} relevés AoE II.`);
process.exit(errs.length ? 1 : 0);
