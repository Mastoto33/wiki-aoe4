// Construit l'index de la recherche universelle : node tools/build_index.mjs
// Sortie : data/index.json (civs, unités, bâtiments, technologies, landmarks, build orders, glossaire, focus, pages).
// À relancer après toute modification des fiches, de la base de données ou du glossaire (check.mjs le signale).
import fs from 'fs';
const root = new URL('../', import.meta.url);
const read = p => JSON.parse(fs.readFileSync(new URL(p, root)));

/* noms anglais (identifiants AoE4 World) pour qu'on trouve aussi « hre », « abbasid »… */
const EN = {
  francais: 'french france', anglais: 'english angleterre', 'saint-empire': 'hre holy roman empire', rus: 'rus russie', byzantins: 'byzantines byzance',
  chinois: 'chinese chine', japonais: 'japanese japon', mongols: 'mongols', delhi: 'delhi sultanate sultanat', abbassides: 'abbasid dynasty',
  ottomans: 'ottomans', maliens: 'malians mali', vikings: 'vikings', ecossais: 'scots ecosse', sengoku: 'sengoku daimyo',
  'zhu-xi': 'zhu xi legacy', jin: 'jin dynasty', 'horde-or': 'golden horde', tughluq: 'tughlaq dynasty', ayyubides: 'ayyubids ayyoubides',
  'ordre-dragon': 'order of the dragon', jeanne: 'jeanne darc joan of arc', templiers: 'templar knights templar', macedonienne: 'macedonian dynasty macedoniens', lancastre: 'lancaster house of lancaster',
};
const AGES = ['', 'Âge I', 'Âge II', 'Âge III', 'Âge IV'];
const DBT = { unites: 'unite', batiments: 'batiment', technos: 'techno' };

const { civs } = read('data/civs.json');
const court = c => c.court || c.nom;
const out = [];

for (const c of civs) out.push({ k: 'civ', n: c.nom, s: `${c.type === 'variante' ? 'Variante' : 'Civilisation'} · ${c.origine} · ${c.style}`, u: `#/civ/${c.slug}`, c: [c.slug], a: [c.court || '', EN[c.slug] || ''].join(' ').trim() });

/* unités, bâtiments, technologies : un résultat par nom, avec la liste des civs qui l'ont */
const groups = new Map();
for (const c of civs) {
  const db = read(`data/db/${c.slug}.json`);
  for (const [type, k] of Object.entries(DBT)) for (const x of db[type]) {
    if (type === 'batiments' && /Monument|Merveille/.test(x.cl)) continue; // landmarks : repris des fiches, plus riches
    const key = k + '|' + x.n;
    if (!groups.has(key)) groups.set(key, { k, n: x.n, s: x.cl + (x.a ? ` · dès l'${AGES[x.a]}` : ''), ic: [], q: x.u });
    groups.get(key).ic.push([c.slug, x.i, x.id]);
  }
}

for (const c of civs.filter(c => c.fiche)) {
  const f = read(`data/fiches/${c.slug}.json`), db = read(`data/db/${c.slug}.json`);
  for (const l of f.landmarks) {
    if (l.tag === 'Merveille') { const m = out.find(e => e.k === 'merveille' && e.n === l.nom); if (m) { m.c.push(c.slug); m.s = 'Merveille · ' + m.c.map(s => court(civs.find(x => x.slug === s))).join(', '); continue; } }
    const x = l.id && db.batiments.find(b => b.id === l.id); // icône du landmark, par son identifiant dans la base
    out.push({ k: l.tag === 'Merveille' ? 'merveille' : 'landmark', n: l.nom, s: l.tag === 'Merveille' ? `Merveille · ${court(c)}` : `${court(c)} · ${AGES[l.age]}${l.reco ? ' · conseillé' : ''} · ${l.effet}`, u: x ? `#/e/batiments/${x.id}/${c.slug}` : `#/civ/${c.slug}/landmarks`, c: [c.slug], ...(x ? { ic: [[c.slug, x.i, x.id]] } : {}) });
  }
  /* noms de la fiche (« Ghillie (éclaireur) ») : alias de l'objet de la base, retrouvé par son identifiant */
  for (const u of f.unites) {
    const g = u.id && [...groups.values()].find(g => g.k === 'unite' && g.ic.some(x => x[0] === c.slug && x[2] === u.id));
    if (g && g.n !== u.nom) (g.alias ||= new Set()).add(u.nom);
  }
  for (const b of f.bo) out.push({ k: 'bo', n: b.nom, s: `${court(c)} · ${b.objectif}`, u: `#/bo/${c.slug}`, sc: `bo-${b.id}`, c: [c.slug] });
}

for (const g of groups.values()) {
  const e = { k: g.k, n: g.n, s: g.s, ic: g.ic };
  if (g.alias) e.a = [...g.alias].join(' ');
  if (g.ic.length < civs.length && g.ic.length <= 3) e.s += ' · ' + g.ic.map(([s]) => court(civs.find(c => c.slug === s))).join(', ');
  out.push(e);
}

const G = read('data/savoir/glossaire.json');
const ancre = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // comme js/core.js
for (const t of G.termes) out.push({ k: 'mot', n: t.t, s: t.d, u: '#/savoir/glossaire/' + ancre(t.t) });
for (const f of read('data/savoir/focus.json')) out.push({ k: 'focus', n: f.titre, s: f.resume, u: `#/savoir/${f.id}`, c: f.civs });

const PAGES = [
  ['Build orders', 'Tous les builds, par civ et par objectif', '#/bo', 'bo build ordre ouverture'],
  ['Apprendre', 'Parcours par niveau, builds, réflexes, glossaire, focus', '#/apprendre', 'debuter progresser'],
  ['Parcours débutant', 'Six leçons et leurs exercices : forum, villageois inactifs, maisons, un build, triangle, carte', '#/apprendre/debutant', 'debutant debuter apprendre lecons exercices'],
  ['Parcours intermédiaire', 'Timings, matchup, raids, 2e forum, contrôle de carte, erreurs', '#/apprendre/intermediaire', 'intermediaire progresser lecons exercices'],
  ['Encyclopédie', 'Unités, bâtiments, technologies, landmarks', '#/encyclopedie', 'wiki donnees'],
  ['Préparer une partie', 'Build orders, matchups, contres et comparateurs', '#/outils', 'outils strategie preparation'],
  ['Préparer un matchup', 'Plan de jeu, contres d’unités et comparaison des deux civs', '#/matchups', 'matchups contre adversaire vs'],
  ['Tableau des contres', 'Quelle unité contre laquelle, calculé depuis les stats', '#/contres', 'counter contrer'],
  ['Comparer deux civs', 'Forces, unités uniques et taux de victoire côte à côte', '#/comparer/civs', 'comparaison civilisations'],
  ['Comparateur d’unités', 'Deux unités côte à côte, duel à ressources égales', '#/comparer', 'comparer comparaison duel'],
  ['Base de données', 'Unités, bâtiments, technologies de chaque civ', '#/db', 'bdd stats encyclopedie'],
  ['Focus mécaniques', 'L’Histoire derrière les mécaniques uniques', '#/savoir', 'savoir histoire'],
  ['Bien jouer', 'Macro, apprendre un build, timings, erreurs, triangle des unités', '#/guide', 'guide debutant conseils macro'],
  ['Glossaire', 'Les mots du jeu et des joueurs', '#/savoir/glossaire', 'vocabulaire lexique'],
  ['Chronologie', 'Les 25 civs sur une frise historique', '#/savoir/chronologie', 'histoire frise dates'],
  ['Index des landmarks', 'Tous les monuments par âge et par civ', '#/savoir/landmarks', 'monuments merveilles'],
  ['Ma progression', 'Mes civs, statistiques, débrief des défaites et journal', '#/profil', 'mon profil compte classement elo analyse parties defaites'],
  ['Quiz', 'Quelle civ est faite pour toi ?', '#/quiz/nouveau', 'quelle civ choisir'],
];
for (const [n, s, u, a] of PAGES) out.push({ k: 'page', n, s, u, a });

const json = JSON.stringify({ v: 1, n: out.length, e: out });
if (process.argv.includes('--check')) {
  /* utilisé par check.mjs : l'index publié correspond-il aux données actuelles ? */
  let cur = ''; try { cur = fs.readFileSync(new URL('data/index.json', root), 'utf8'); } catch {}
  process.exit(cur === json ? 0 : 1);
}
fs.writeFileSync(new URL('data/index.json', root), json);
const kb = Math.round(fs.statSync(new URL('data/index.json', root)).size / 1024);
console.log(`data/index.json : ${out.length} entrées, ${kb} Ko`);
