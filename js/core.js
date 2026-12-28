/* Codex AoE IV — Socle : utilitaires, stockage, chargement des données, petits composants.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/* « Fast Castle (FC) » → « fast-castle-fc » : ancre d'une définition dans l'adresse (même règle dans tools/build_index.mjs) */
const ancre = s => norm(s).replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const AGES = { 1: 'Âge I · Sombre', 2: 'Âge II · Féodal', 3: 'Âge III · Château', 4: 'Âge IV · Impérial' };
const AGE_SHORT = { 1: 'Âge I', 2: 'Âge II', 3: 'Âge III', 4: 'Âge IV' };
const RES = [['f', 'Nourriture'], ['w', 'Bois'], ['g', 'Or'], ['s', 'Pierre']];

const store = {
  get(k, d) { try { const v = localStorage.getItem('codex.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('codex.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } }
};

const D = { civs: [], bySlug: {}, matchups: null, guides: null, fiches: {}, liens: [], db: {}, histoire: {} };

async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(url + ' : ' + r.status);
  return r.json();
}
async function dbCiv(slug) {
  if (!D.bySlug[slug]) return null;
  if (!D.db[slug]) D.db[slug] = await getJSON(`data/db/${slug}.json`);
  return D.db[slug];
}
async function histoire(slug) {
  if (!D.bySlug[slug]?.histoire) return null;
  if (D.histoire[slug] == null) { const r = await fetch(`data/histoire/${slug}.md`, { cache: 'no-cache' }); D.histoire[slug] = r.ok ? await r.text() : ''; }
  return D.histoire[slug];
}
async function fiche(slug) {
  if (!D.bySlug[slug]?.fiche) return null;
  if (!D.fiches[slug]) D.fiches[slug] = await getJSON(`data/fiches/${slug}.json`);
  return D.fiches[slug];
}

/* ---------- petits composants ---------- */
const nomCourt = c => c.court || c.nom;
function mono(c) {
  if (c.m) return c.m;
  const w = nomCourt(c).replace(/^(L'|Les |La |Le |Dynastie |Maison de )/i, '').split(/[\s'’-]+/).filter(w => /^[A-ZÀ-Ý]/.test(w));
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}
const badge = (c, cls = '') => `<img class="flag ${cls}" src="img/flags/${c.slug}.png" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'badge ${cls}',textContent:'${esc(mono(c))}'}))">`;
const stars = n => `<span class="stars" title="Difficulté officielle : ${n}/3">${[1, 2, 3].map(k => icon('starf', k > n ? 'off' : '')).join('')}</span>`;
const hic = (id, cls = '') => icon(id, 'h-ic ' + cls);
const cover = slug => `img/covers/${slug}.webp`;
function dlcTag(c) {
  if (!c.dlc) return '';
  return c.dlc === 'base' ? '<span class="pill dlc">Jeu de base</span>'
    : `<span class="pill dlc" title="Extension ${esc(D.dlcs[c.dlc])}"><img src="img/dlc/${c.dlc}.png" alt="">${esc(D.dlcs[c.dlc])}</span>`;
}
const BUTS = { agressif: ['Attaque tôt', 'target'], eco: ['Économie, boom', 'up'], chateau: ['Château rapide', 'castle'], defense: ['Défendre puis contrer', 'helmet'], tardif: ['Fin de partie', 'clock'] };
const butTag = b => BUTS[b.but] ? `<span class="pill but-${b.but}">${icon(BUTS[b.but][1])}${BUTS[b.but][0]}</span>` : '';
