/* Verdicts des 300 duels d'AoE IV : node tools/build_verdicts.mjs
   Une seule valeur par paire de civs, tirée des statistiques publiques d'AoE4 World (classé 1v1 solo,
   patch en cours). L'app lit data/verdicts.json dans les deux sens (js/verdicts.js) : deux fiches ne
   peuvent donc plus se contredire. À relancer après chaque patch, puis : node tools/check-verdicts.mjs
   Options : --patch 12388,12465   versions du jeu à compter
             --dossier <chemin>    relire des réponses déjà téléchargées (tous.json, <tranche>.json) */
import fs from 'fs';
const opt = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1]; };
const PATCH = opt('patch') || '12388,12465', DOS = opt('dossier');
const API = 'https://aoe4world.com/api/v0/stats/rm_solo/matchups';
const TR = { bas: ['<499', '500-699', '700-999'], haut: ['1000-1199', '1200-1399', '>1400'] };
const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const civs = read('data/civs.json').civs, meta = read('data/meta.json');
const slug = Object.fromEntries(civs.map(c => [c.a4w, c.slug]));

async function charge(rating) {
  if (DOS) return JSON.parse(fs.readFileSync(`${DOS}/${rating ? rating.replace(/[^0-9]/g, '') : 'tous'}.json`)).data;
  const u = new URL(API); u.searchParams.set('patch', PATCH); if (rating) u.searchParams.set('rating', rating);
  const r = await fetch(u); if (!r.ok) throw new Error(`${u} : ${r.status}`);
  await new Promise(f => setTimeout(f, 1500)); // API publique : on espace les appels
  return (await r.json()).data;
}
/* chaque partie est comptée une fois, du point de vue de la première civ par ordre alphabétique */
function ajoute(T, data) {
  for (const x of data) {
    const a = slug[x.civilization], b = slug[x.other_civilization];
    if (!a || !b) throw new Error(`Civ inconnue : ${x.civilization} / ${x.other_civilization}`);
    if (a >= b) continue;
    const t = T[`${a}|${b}`] ||= [0, 0]; t[0] += x.win_count; t[1] += x.games_count;
  }
  return T;
}
const tous = ajoute({}, await charge(null)), bas = {}, haut = {};
for (const r of TR.bas) ajoute(bas, await charge(r));
for (const r of TR.haut) ajoute(haut, await charge(r));
const wr = t => t?.[1] ? Math.round(t[0] / t[1] * 1000) / 10 : null;
const cles = Object.keys(tous).sort(), n = cles.reduce((s, k) => s + tous[k][1], 0);
const out = {
  maj: opt('date') || new Date().toISOString().slice(0, 10), patch: meta.patch.nom.replace(/^Patch\s*/, ''), versions: PATCH, parties: n,
  source: { nom: 'AoE4 World', url: 'https://aoe4world.com/stats/rm_solo/matchups', detail: 'Classé 1v1 solo' },
  format: 'paires["a|b"] = [victoires de a en %, parties, victoires de a sous 1000 points, parties, victoires de a à 1000 points et plus, parties]',
};
const lignes = cles.map(k => `    ${JSON.stringify(k)}: ${JSON.stringify([wr(tous[k]), tous[k][1], wr(bas[k]), bas[k]?.[1] || 0, wr(haut[k]), haut[k]?.[1] || 0])}`);
fs.writeFileSync(new URL('../data/verdicts.json', import.meta.url), JSON.stringify(out, null, 2).replace(/\n}$/, `,\n  "paires": {\n${lignes.join(',\n')}\n  }\n}\n`));
console.log(`${cles.length} duels, ${n} parties, patch ${out.patch}`);
