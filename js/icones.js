/* Codex AoE IV — Icônes du jeu repérées dans le texte (BO, conseils, landmarks).
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- icônes dans le texte (BO, conseils, landmarks…) ---------- */
const stemW = w => w.replace(/aux$/, 'al').replace(/(.{3})[sx]$/, '$1');
const stemT = t => ' ' + norm(t).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(stemW).join(' ') + ' ';
const ALIAS = { 'maison': 'Habitation', 'forge': 'Atelier de forgeron', 'camp de tir': "Camp de tir à l'arc", 'tc': 'Forum', 'camp de bois': 'Camp de bûcherons', "camp d'or": 'Camp de mineurs', 'mineurs': 'Camp de mineurs', 'chevaliers': 'Chevalier', 'hommes d\'armes': "Homme d'armes", 'arbaletriers': 'Arbalétrier', 'porte-bannière': 'Porte-bannière' };
const IDX = {};
function iconIndex(civ) {
  if (IDX[civ]) return IDX[civ];
  const d = D.db[civ]; if (!d) return [];
  const out = [];
  for (const type of ['unites', 'batiments', 'technos']) for (const x of d[type]) {
    const s = stemT(x.n).trim(); if (s.length > 3) out.push({ s, x, type });
    /* « Garde du palais primitif » doit aussi répondre à « Garde du palais » */
    const base = s.replace(/ (primitif|precoce|veteran|d elite)$/, '');
    if (base !== s && base.length > 3) out.push({ s: base, x, type });
  }
  for (const [a, target] of Object.entries(ALIAS)) {
    const nt = norm(target);
    const hit = out.find(e => norm(e.x.n) === nt) || out.find(e => e.type === 'unites' && norm(e.x.n).startsWith(nt));
    if (hit && !out.some(e => e.s === stemT(a).trim())) out.push({ s: stemT(a).trim(), x: hit.x, type: hit.type });
  }
  out.sort((a, b) => b.s.length - a.s.length || (a.type === 'technos') - (b.type === 'technos'));
  return IDX[civ] = out;
}
const tipIco = (civ, type, x, cls = '') => `<span class="tipic" data-tip="${civ}|${type}|${x.id}" data-dbi="${civ}|${type}|${x.id}" role="button" tabindex="0" aria-label="${esc(x.n)}">${ico(civ, x.i, cls)}</span>`;
function iconHits(civ, txt, max = 3, skipVil = false) {
  let s = stemT(txt); const hits = [];
  for (const e of iconIndex(civ)) {
    if (hits.length >= max * 3) break;
    const k = s.indexOf(' ' + e.s + ' ');
    if (k < 0) continue;
    s = s.slice(0, k + 1) + ' '.repeat(e.s.length) + s.slice(k + 1 + e.s.length);
    if (skipVil && e.x.id === 'villager') continue;
    if (hits.some(h => h.x.id === e.x.id)) continue;
    hits.push({ ...e, k });
  }
  return hits.sort((a, b) => a.k - b.k).slice(0, max);
}
const gameIcons = (civ, txt, max = 3, cls = 'sm', skipVil = true) => iconHits(civ, txt, max, skipVil).map(h => tipIco(civ, h.type, h.x, cls)).join('');
function gameIcon(civ, txt) { const h = iconHits(civ, txt, 1)[0]; return h ? tipIco(civ, h.type, h.x) : ''; }
/* unité ou landmark d'une fiche : par son identifiant dans la base (champ id), sinon par son nom */
function ficheIcon(civ, o, type) {
  const x = o.id && D.db[civ]?.[type]?.find(e => e.id === o.id);
  return x ? tipIco(civ, type, x) : gameIcon(civ, o.nom);
}
