// Vérifie la cohérence des données : node tools/check.mjs
import { spawnSync } from 'child_process';
import fs from 'fs';
const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const civs = read('data/civs.json').civs;
const slugs = new Set(civs.map(c => c.slug));
const errs = [], warns = [];
const meta = read('data/meta.json'), boStats = { nonVerif: 0, sansSource: 0, vieux: 0 };
/* mêmes règles que l'app (js/icones.js, stemT) pour rapprocher un nom de la base de données */
const norm = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const stemW = w => w.replace(/aux$/, 'al').replace(/(.{3})[sx]$/, '$1');
const stemT = t => ' ' + norm(t).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(stemW).join(' ') + ' ';
const dbIndex = db => {
  const out = [];
  for (const type of ['unites', 'batiments', 'technos']) for (const x of db[type]) {
    const s = stemT(x.n).trim(); out.push({ s, type, x });
    const base = s.replace(/ (primitif|precoce|veteran|d elite)$/, ''); if (base !== s) out.push({ s: base, type, x });
  }
  return out;
};
/* le nom (ou un nom officiel qu'il contient) est-il reconnu dans la base de la civ ? */
const known = (idx, nom, types) => { const n = stemT(nom); return idx.some(e => types.includes(e.type) && (e.s === n.trim() || (e.s.length > 3 && n.includes(' ' + e.s + ' ')))); };
/* noms volontairement génériques ou hors base (mécaniques, ailes, commanderies) */
const HORS_BASE = new Set(['Mercenaires', 'Maison de la sagesse', 'Lodya', 'Porte-bannière', "Jeanne d'Arc"]); // familles d'unités ou mécaniques
const TAGS_HORS_BASE = /^(Aile|Commanderie)/;
const byslug = Object.fromEntries(civs.map(c => [c.slug, c]));
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
for (const c of civs) {
  if (c.base && !slugs.has(c.base)) errs.push(`${c.slug} : base inconnue ${c.base}`);
  if (![1, 2, 3].includes(c.diff)) errs.push(`${c.slug} : difficulté invalide`);
  if (!fs.existsSync(new URL(`../data/db/${c.slug}.json`, import.meta.url))) errs.push(`${c.slug} : base de données absente (python3 tools/build_db.py)`);
  if (!fs.existsSync(new URL(`../img/db/${c.slug}.webp`, import.meta.url))) errs.push(`${c.slug} : sprite absent`);
  if (c.histoire && !fs.existsSync(new URL(`../data/histoire/${c.slug}.md`, import.meta.url))) errs.push(`${c.slug} : histoire absente`);
  const cles = `data/histoire/cles/${c.slug}.json`;
  if (c.histoire && !fs.existsSync(new URL('../' + cles, import.meta.url))) errs.push(`${cles} absent`);
  else if (c.histoire) {
    const g = read(cles);
    if (!sw.includes(cles)) errs.push(`${cles} absent de sw.js`);
    for (const k of ['essentiel', 'avant', 'pendant', 'apres', 'reste']) if (!g[k]) errs.push(`${cles} : champ ${k} vide`);
    for (const [k, min] of [['dates', 6], ['cles', 3], ['personnages', 4], ['lieux', 4], ['ailleurs', 2]]) if (!(g[k]?.length >= min)) errs.push(`${cles} : ${k}, au moins ${min} attendus`);
    for (const a of g.ailleurs) if (!slugs.has(a.civ) || a.civ === c.slug) errs.push(`${cles} : lien « ailleurs » invalide (${a.civ})`);
    if (g.carte?.points.length !== g.lieux.length) errs.push(`${cles} : carte à redessiner (node tools/build_cartes.mjs)`);
  }
  const per = /^(\d{3,4})-(\d{3,4})$/.exec(c.periode || '');
  if (!per || +per[1] >= +per[2]) errs.push(`${c.slug} : période invalide « ${c.periode} » (attendu AAAA-AAAA)`);
  if (c.base && byslug[c.base] && byslug[c.base].periode === c.periode) errs.push(`${c.slug} : même période que ${c.base}, à vérifier (une variante couvre en général un épisode plus court)`);
  if (!c.fiche) continue;
  const p = `data/fiches/${c.slug}.json`;
  if (!sw.includes(p)) errs.push(`${p} absent de sw.js`);
  const f = read(p);
  for (const k of ['intro', 'forces', 'faiblesses', 'unites', 'landmarks', 'phases', 'matchups', 'tips', 'bo', 'histoire']) if (!f[k]) errs.push(`${p} : champ ${k} manquant`);
  for (const v of f.variantes || []) if (!slugs.has(v)) errs.push(`${p} : variante inconnue ${v}`);
  const db = read(`data/db/${c.slug}.json`), idx = dbIndex(db);
  /* unités et landmarks des fiches : reliés à la base par leur identifiant (champ id) */
  const byId = t => new Set(db[t].map(x => x.id));
  const uIds = byId('unites'), bIds = byId('batiments');
  for (const u of f.unites) {
    if (u.id) { if (!uIds.has(u.id)) errs.push(`${p} : unité « ${u.nom} », id ${u.id} absent de la base`); }
    else if (!HORS_BASE.has(u.nom)) errs.push(`${p} : unité « ${u.nom} » sans id${known(idx, u.nom, ['unites']) ? '' : ' et introuvable dans la base (nom officiel ?)'}`);
  }
  for (const l of f.landmarks) {
    if (l.id) { if (!bIds.has(l.id)) errs.push(`${p} : landmark « ${l.nom} », id ${l.id} absent de la base`); }
    else if (!HORS_BASE.has(l.nom) && !TAGS_HORS_BASE.test(l.tag || '')) errs.push(`${p} : landmark « ${l.nom} » sans id${known(idx, l.nom, ['batiments']) ? '' : ' et introuvable dans la base (nom officiel ?)'}`);
  }
  const merv = db.batiments.filter(b => /^Merveille/.test(b.cl)).map(b => b.n);
  for (const m of merv) if (!f.landmarks.some(l => l.tag === 'Merveille' && stemT(l.nom) === stemT(m))) errs.push(`${p} : merveille « ${m} » absente des landmarks`);
  const names = new Map();
  for (const x of f.bonus || []) { const k = stemT(x.t || ''); if (names.has(k)) errs.push(`${p} : mécanique en double « ${x.t} »`); names.set(k, 1); }
  for (const m of f.matchups) for (const e of m.ex) if (!slugs.has(e)) errs.push(`${p} : matchup, civ inconnue ${e}`);
  const ids = new Set();
  for (const b of f.bo) {
    if (ids.has(b.id)) errs.push(`${p} : BO en double ${b.id}`); ids.add(b.id);
    if (!('patch' in b)) errs.push(`${p} ${b.id} : champ patch manquant (null si pas encore vérifié)`);
    else if (b.patch !== null && !/^\d+\.\d+$/.test(b.patch)) errs.push(`${p} ${b.id} : patch « ${b.patch} » invalide (format 17.1)`);
    else if (b.patch === null) {
      if (b.source) boStats.nonVerif++;
      else if (b.controle === meta.patch.nom.replace(/^Patch\s*/, '')) boStats.sansSource++;
      else errs.push(`${p} ${b.id} : ni source ni contrôle au patch en cours (champ controle)`);
    }
    if (b.notesPatch && (!/^\d+\.\d+$/.test(b.notesPatch.patch || '') || !b.notesPatch.notes?.length)) errs.push(`${p} ${b.id} : notesPatch invalide (patch + notes)`);
    if (b.source && !/^\d{4}-\d{2}-\d{2}$/.test(b.source.maj || '')) errs.push(`${p} ${b.id} : source sans date de mise à jour (maj)`);
    if (b.source?.maj && (new Date(meta.patch.date) - new Date(b.source.maj)) / 864e5 > 365) boStats.vieux++;
    if (b.detail && b.etapes.length <= 5) warns.push(`${p} ${b.id} : seulement ${b.etapes.length} étapes, plutôt un plan de jeu qu'un build`);
    if (b.detail) {
      let lastAge = 1;
      for (const s of b.etapes) {
        if (s.vils === null && s.pop === null && b.source) { if (s.age < lastAge) errs.push(`${p} ${b.id} : âges dans le désordre`); lastAge = s.age; continue; } // la source ne chiffre pas cette étape
        if (!Array.isArray(s.vils) || s.vils.length !== 4) errs.push(`${p} ${b.id} : vils invalides`);
        if (s.age < lastAge) errs.push(`${p} ${b.id} : âges dans le désordre`); lastAge = s.age;
        if (s.vils.reduce((a, x) => a + x, 0) > s.pop) errs.push(`${p} ${b.id} pop ${s.pop} : plus de villageois que de population`);
      }
    } else if (!b.plan?.length) errs.push(`${p} ${b.id} : plan vide`);
  }
}
/* quiz : un profil par civ, des traits connus ; identifiants AoE4 World uniques */
const quiz = read('data/quiz.json'), TR = new Set([...Object.keys(quiz.traits), 's', 'x', 'reg']);
for (const c of civs) if (!quiz.profils[c.slug]) errs.push(`quiz : pas de profil pour ${c.slug}`);
for (const [s, pr] of Object.entries(quiz.profils)) { if (!slugs.has(s)) errs.push(`quiz : civ inconnue ${s}`); for (const [k, v] of Object.entries(pr)) if (!quiz.traits[k] || !(v >= 0 && v <= 3)) errs.push(`quiz : ${s}, trait ${k}=${v} invalide`); }
for (const q of quiz.questions) for (const r of q.r) for (const k in r.w) if (!TR.has(k)) errs.push(`quiz : « ${q.q} », trait inconnu ${k}`);
const a4w = civs.map(c => c.a4w).filter(Boolean);
if (new Set(a4w).size !== a4w.length) errs.push('civs.json : identifiant a4w en double');
for (const c of civs) if (!c.a4w) errs.push(`civs.json : ${c.slug} sans identifiant AoE4 World (a4w)`);
const mu = read('data/matchups.json');
for (const s of [...Object.keys(mu.civs), ...Object.keys(mu.variantes)]) if (!slugs.has(s)) errs.push(`matchups : civ inconnue ${s}`);
/* l'index de recherche doit être régénéré après toute modification des données */
if (spawnSync(process.execPath, [new URL('build_index.mjs', import.meta.url).pathname, '--check']).status !== 0) errs.push('data/index.json périmé : lance node tools/build_index.mjs');
console.log(`Builds : ${boStats.nonVerif} à revérifier au patch ${meta.patch.nom.replace(/^Patch\s*/, '')}, ${boStats.sansSource} plans de jeu sans source publiée, ${boStats.vieux} source(s) de plus d'un an (non bloquant)`);
if (warns.length) console.log(`À revoir (${warns.length}, non bloquant) :\n` + warns.map(w => '  ' + w).join('\n'));
console.log(errs.length ? errs.join('\n') : `OK : ${civs.length} civs, ${civs.filter(c => c.fiche).length} fiches`);
process.exit(errs.length ? 1 : 0);
