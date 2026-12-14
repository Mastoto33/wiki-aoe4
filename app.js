/* Codex AoE IV — compagnon de partie.
   Pas de framework : routeur par hash, données JSON dans /data, rendu par gabarits. */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const AGES = { 1: 'Âge I · Sombre', 2: 'Âge II · Féodal', 3: 'Âge III · Château', 4: 'Âge IV · Impérial' };
const AGE_SHORT = { 1: 'Âge I', 2: 'Âge II', 3: 'Âge III', 4: 'Âge IV' };
const EVAL = { '+': ['p', 'Favorable'], '=': ['e', 'Équilibré'], '-': ['m', 'Difficile'] };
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

/* ---------- mécaniques (bonus) façon fiche lisible ---------- */
const hl = t => esc(t).replace(/((?<![\w:])[+\-−]\s?\d+(?:[,.]\d+)?(?:\s?%)?(?:\/[+\-−]?\d+(?:\s?%)?)*|(?<![\w:\-])\d+(?:[,.]\d+)?\s?%)/g, '<b class="num">$1</b>');
const THEMES = [
  ['eco', 'Économie', 'up', /villageois|récolt|nourriture|bois|\bor\b|pierre|ferme|moulin|forum|dépôt|économ|marchand|commerc|bétail|mine|ressource|pêche|agricult|chasse|baies|moutons/i],
  ['mil', 'Armée', 'helmet', /unité|cavalerie|infanterie|archer|chevalier|lancier|dégât|armure|attaqu|siège|militaire|armée|combat|santé|soign|vitesse de déplacement|guerri/i],
  ['bat', 'Bâtiments et défense', 'castle', /bâtiment|donjon|tour|mur|fortif|construi|monument|landmark|palissade|garnison|merveille/i],
];
function theme(t) {
  let best = ['autre', 'Particularités', 'bulb'], score = 0;
  for (const th of THEMES) { const n = (t.match(new RegExp(th[3].source, 'gi')) || []).length; if (n > score) { score = n; best = th; } }
  return best;
}
function gameIcon(civ, txt) {
  const d = D.db[civ]; if (!d) return '';
  const t = norm(txt);
  let hit = null;
  for (const type of ['unites', 'batiments', 'technos']) for (const x of d[type]) {
    const n = norm(x.n);
    if (n.length > 3 && t.includes(n) && (!hit || n.length > norm(hit.n).length)) hit = x;
  }
  return hit ? ico(civ, hit.i) : '';
}
function meca(civ, items) {
  return `<div class="meca">${items.map(x => {
    const th = theme((x.t || '') + ' ' + x.d);
    const gi = gameIcon(civ, (x.t || '') + ' ' + x.d);
    return `<div class="mc">${gi || `<span class="mi ${th[0]}">${icon(th[2])}</span>`}<div>${x.t ? `<b>${esc(x.t)}</b>` : ''}<p>${hl(x.d)}</p></div></div>`;
  }).join('')}</div>`;
}
function officielItems(db) {
  const out = [];
  db.bonus.forEach(b => { if (b.l) b.l.forEach(l => out.push({ d: l })); if (b.d) out.push({ t: b.t, d: b.d }); });
  return out;
}
function officielGroupes(civ, db) {
  const it = officielItems(db);
  const named = it.filter(x => x.t), lines = it.filter(x => !x.t);
  const groups = {};
  lines.forEach(x => { const th = theme(x.d); (groups[th[0]] ||= { th, l: [] }).l.push(x); });
  return `${named.length ? `<div class="sec-title"><h2>${hic('starf', 'gold')}Mécaniques uniques</h2><span class="muted" style="font-size:13px">texte officiel du jeu</span></div>${meca(civ, named)}` : ''}
    <div class="sec-title"><h2>${hic('scroll')}Bonus de civilisation</h2><span class="muted" style="font-size:13px">texte officiel du jeu</span></div>
    <div class="bgroups">${['eco', 'mil', 'bat', 'autre'].filter(k => groups[k]).map(k => `<div class="bg"><h3 class="bt ${k}">${icon(groups[k].th[2])}${groups[k].th[1]}</h3>${meca(civ, groups[k].l)}</div>`).join('')}</div>`;
}


/* ---------- rendu du contenu rédigé (Markdown simplifié) ---------- */
function inline(t) {
  return esc(t)
    .replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(«])\*(.+?)\*(?=[\s).,;:!?»]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\(#([^)]+)\)/g, '<a href="#$2">$1</a>');
}
function md(src) {
  const L = src.replace(/\r/g, '').split('\n'); let h = '', i = 0;
  const list = () => {
    let out = '<ul>', depth = 0;
    while (i < L.length && /^\s*- /.test(L[i])) {
      const d = L[i].match(/^\s*/)[0].length >= 2 ? 1 : 0;
      if (d > depth) out += '<ul>'; else if (d < depth) out += '</ul>';
      depth = d; out += `<li>${inline(L[i].replace(/^\s*- /, ''))}</li>`; i++;
    }
    return out + (depth ? '</ul>' : '') + '</ul>';
  };
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith(':::frise')) {
      const t = l.slice(8).trim(); i++; let it = '';
      while (i < L.length && L[i] !== ':::') { const [a, b, c] = L[i].split(' | '); it += `<li><div><b>${esc(a)}</b><small>${esc(b)}</small></div><p>${inline(c || '')}</p></li>`; i++; }
      i++; h += `<div class="frise">${t ? `<h4>${esc(t)}</h4>` : ''}<ol>${it}</ol></div>`; continue;
    }
    if (l.startsWith(':::info')) {
      const t = l.slice(7).trim(); i++; const body = [];
      while (i < L.length && L[i] !== ':::') body.push(L[i++]);
      i++; h += `<div class="callout">${t ? `<b>${esc(t)}</b> ` : ''}${body.map(inline).join(' ')}</div>`; continue;
    }
    if (l.startsWith('### ')) { h += `<h3>${inline(l.slice(4))}</h3>`; i++; continue; }
    if (l.startsWith('## ')) { h += `<h2>${inline(l.slice(3))}</h2>`; i++; continue; }
    if (/^\s*- /.test(l)) { h += list(); continue; }
    const p = [];
    while (i < L.length && L[i].trim() && !/^(#{2,3} |:::|\s*- )/.test(L[i])) p.push(L[i++]);
    h += `<p>${inline(p.join(' '))}</p>`;
  }
  return `<div class="md">${h}</div>`;
}

/* ---------- base de données ---------- */
const ICO = 44;
function ico(civ, i, cls = '') {
  const d = D.db[civ]; if (!d || i < 0) return `<span class="ico ${cls}"></span>`;
  const s = cls === 'lg' ? 72 : ICO, c = d.sprite.cols;
  return `<span class="ico ${cls}" style="background-image:url(img/db/${civ}.webp);background-size:${c * s}px auto;background-position:-${(i % c) * s}px -${Math.floor(i / c) * s}px"></span>`;
}
const COST = [['f', 'food'], ['w', 'wood'], ['g', 'goldr'], ['s', 'stone']];
const costs = c => `<div class="costs">${COST.map(([k, v], n) => c[n] ? `<span><i style="background:var(--${v})"></i>${c[n]}</span>` : '').join('')}${c[4] ? `<span class="muted">${icon('clock', 'h-ic')}${c[4]} s</span>` : ''}</div>`;
const DBT = [['unites', 'Unités'], ['batiments', 'Bâtiments'], ['technos', 'Technologies']];
function dbList(civ, type, q = '', age = 0, uniq = false) {
  const d = D.db[civ]; const nq = norm(q);
  const items = d[type].filter(x => (!nq || norm(x.n + ' ' + x.cl).includes(nq)) && (!age || x.a === age) && (!uniq || x.u));
  if (!items.length) return '<p class="muted">Rien ne correspond.</p>';
  return [1, 2, 3, 4].map(a => { const l = items.filter(x => x.a === a); return l.length ? `<div class="sec-title" style="margin-top:18px"><h2 style="font-size:16px">${AGES[a]}</h2><span class="muted" style="font-size:13px">${l.length}</span></div>
    <div class="dbgrid">${l.map(x => `<button class="dbi" data-dbi="${civ}|${type}|${x.id}">${ico(civ, x.i)}<div><b>${esc(x.n)}${x.u ? '<span class="uq">Unique</span>' : ''}</b><span>${esc(x.cl)}</span></div></button>`).join('')}</div>` : ''; }).join('');
}
function dbModal(civ, type, id) {
  const x = D.db[civ][type].find(y => y.id === id); if (!x) return;
  const v = x.v || [];
  const body = v.length ? v.map(s => `<div class="sec-title" style="margin:18px 0 6px"><h2 style="font-size:15px">${esc(s.n)}</h2><span class="pill">${AGE_SHORT[s.a]}</span></div>
      ${costs(s.c)}
      <div class="stat">${s.hp ? `<div><b>${s.hp}</b>Points de vie</div>` : ''}<div><b>${s.ar[0]}</b>Armure mêlée</div><div><b>${s.ar[1]}</b>Armure distance</div>${s.mv ? `<div><b>${String(Math.round(s.mv * 100) / 100).replace('.', ',')}</b>Vitesse</div>` : ''}</div>
      ${(s.w || []).map(w => `<div class="wp"><b>${esc(w.n)}</b> · ${esc(w.t)} · <b>${w.dmg}</b> dégâts${w.spd ? ` toutes les ${w.spd} s` : ''}${w.rng ? ` · portée ${w.rng}` : ''}${(w.b || []).map(b => ` · <em>+${b[1]} contre ${esc(b[0])}</em>`).join('')}</div>`).join('')}`).join('')
    : costs(x.c || []);
  const m = document.createElement('div'); m.className = 'modal'; m.dataset.modal = '';
  m.innerHTML = `<div class="box" role="dialog" aria-label="${esc(x.n)}"><div class="top">${ico(civ, x.i, 'lg')}<div><h2>${esc(x.n)}${x.u ? '<span class="uq">Unique</span>' : ''}</h2><div class="muted" style="font-size:14px">${esc(x.cl)} · dès l'${AGE_SHORT[x.a]}</div></div>
    <button class="btn sm x" data-close aria-label="Fermer">${icon('x')}</button></div>
    <p class="desc">${esc(x.d)}</p>${x.by?.length ? `<p class="muted" style="font-size:13.5px;margin:0">${type === 'batiments' ? 'Construit par' : type === 'technos' ? 'Recherché dans' : 'Produit par'} : ${x.by.map(esc).join(', ')}</p>` : ''}
    ${body}</div>`;
  document.body.append(m); document.body.style.overflow = 'hidden';
}
function closeModal() { $('[data-modal]')?.remove(); document.body.style.overflow = ''; }
async function viewDB(civ, type) {
  if (!D.bySlug[civ]) {
    const mine = store.get('maCiv') && D.bySlug[store.get('maCiv')];
    const tile = c => `<a class="gcard sm" href="#/db/${c.slug}/unites"><div class="gc" style="background-image:url(${cover(c.slug)})">${badge(c, 'gf')}</div><div class="gb"><b>${esc(c.nom)}</b></div></a>`;
    return `<h1 style="font-size:34px">Base de données</h1>
    <p class="lead">Unités, bâtiments et technologies de chaque civilisation, avec les noms officiels du jeu, les coûts et les stats par âge. Choisis la civilisation à consulter.</p>
    ${mine ? `<div class="sec-title"><h2>Ma civ</h2></div><div class="gallery small">${tile(mine)}</div>` : ''}
    <div class="sec-title"><h2>Civilisations principales</h2></div><div class="gallery small">${D.civs.filter(c => c.type === 'principale').map(tile).join('')}</div>
    <div class="sec-title"><h2>Variantes</h2></div><div class="gallery small">${D.civs.filter(c => c.type === 'variante').map(tile).join('')}</div>`;
  }
  type = DBT.some(t => t[0] === type) ? type : 'unites';
  await dbCiv(civ);
  const d = D.db[civ];
  const c = D.bySlug[civ];
  return `<div class="dbhead" style="background-image:url(${cover(civ)})"><div>${badge(c, 'lg')}<div><div class="k">Base de données</div><h1>${esc(c.nom)}</h1><span>${d.unites.length} unités · ${d.batiments.length} bâtiments · ${d.technos.length} technologies · données du jeu au ${esc(d.maj)}</span></div></div></div>
  <div class="sec-title" style="margin-top:14px"><h2 style="font-size:15px" class="muted">Changer de civilisation</h2><a href="#/db">Toutes les civs →</a></div>
  <div class="dbcivs">${D.civs.map(c => `<a href="#/db/${c.slug}/${type}" class="${c.slug === civ ? 'on' : ''}"><img src="img/flags/${c.slug}.png" alt="" loading="lazy">${esc(nomCourt(c))}</a>`).join('')}</div>
  ${dbBlock(civ, type, '#/db/' + civ)}`;
}
function dbBlock(civ, type, base) {
  const d = D.db[civ];
  return `<nav class="tabs" style="margin-top:8px">${DBT.map(([k, l]) => `<a href="${base}/${k}" class="${k === type ? 'on' : ''}">${l} (${d[k].length})</a>`).join('')}</nav>
  <div class="dbbar"><input type="search" placeholder="Filtrer : nom, type…" data-dbq="${civ}|${type}" aria-label="Filtrer">
    ${[0, 1, 2, 3, 4].map(a => `<button class="chip ${a ? '' : 'on'}" data-dbage="${a}">${a ? AGE_SHORT[a] : 'Tous les âges'}</button>`).join('')}
    <button class="chip" data-dbuq>Uniques</button></div>
  <div data-dblist>${dbList(civ, type)}</div>`;
}
const civLink = slug => { const c = D.bySlug[slug]; return c ? `<a href="#/civ/${slug}">${esc(nomCourt(c))}</a>` : ''; };
const vils = (v, cls = '') => `<span class="vils ${cls}">${RES.map(([k, n], i) => `<span class="vil ${k}${v[i] ? '' : ' z'}" title="${n}"><i></i>${v[i]}</span>`).join('')}</span>`;
const legend = `<div class="legend">${RES.map(([k, n]) => `<span><i style="background:var(--${k === 'f' ? 'food' : k === 'w' ? 'wood' : k === 'g' ? 'goldr' : 'stone'})"></i>${n}</span>`).join('')}<span>· villageois par ressource</span></div>`;

function civCard(c) {
  const base = c.base ? D.bySlug[c.base] : null;
  return `<a class="gcard" href="#/civ/${c.slug}"><div class="gc" style="background-image:url(${cover(c.slug)})">${c.fiche ? '<span class="dot" title="Fiche complète et build orders">Fiche complète</span>' : ''}${badge(c, 'gf')}</div>
    <div class="gb"><b>${esc(c.nom)}</b><p>${esc(c.style)}</p>
    <div class="meta">${stars(c.diff)}${base ? `<span class="pill">Variante · ${esc(nomCourt(base))}</span>` : `<span class="pill" data-o="${esc(c.origine)}">${esc(c.origine)}</span>`}${dlcTag(c)}</div></div></a>`;
}

/* ---------- navigation ---------- */
const NAV = [
  ['', 'home', 'Accueil'], ['civs', 'civs', 'Civilisations'], ['bo', 'bo', 'Build orders'], ['matchups', 'vs', 'Matchups'], ['db', 'db', 'Base de données', 'Données'], ['guide', 'guide', 'Bien jouer']
];
function renderNav(route) {
  const html = NAV.map(([r, i, l, s]) => `<a href="#/${r}" class="${route === r || (r === 'civs' && route === 'civ') ? 'on' : ''}">${icon(i)}<span class="nl">${l}</span><span class="ns">${s || l}</span></a>`).join('');
  $$('[data-nav]').forEach(n => n.innerHTML = html);
  const mine = store.get('maCiv');
  const c = mine && D.bySlug[mine];
  $('[data-mine]').innerHTML = c ? `<h4>Ma civ</h4><a class="mine" href="#/civ/${c.slug}">${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b></a>` : '';
}
function renderFoot() {
  $('[data-foot]').innerHTML = `<h4>Ressources</h4>${D.liens.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nom)} ↗</a>`).join('')}
    <a href="#" data-theme-toggle>${curTheme() === 'dark' ? icon('sun', 'h-ic') + 'Thème clair' : icon('moon', 'h-ic') + 'Thème sombre'}</a>
    <p class="legal">Age of Empires IV © Microsoft Corporation. Codex AoE IV utilise des éléments du jeu selon les Game Content Usage Rules de Microsoft ; non affilié à Microsoft.</p>`;
}

/* ---------- recherche ---------- */
function setupSearch() {
  $$('[data-search]').forEach(box => {
    const input = $('input', box);
    let res = null, idx = 0, hits = [];
    const close = () => { res?.remove(); res = null; };
    const draw = () => {
      const q = norm(input.value.trim());
      if (!q) return close();
      hits = D.civs.filter(c => norm(c.nom + ' ' + (c.court || '') + ' ' + c.style).includes(q)).slice(0, 8);
      if (!res) { res = document.createElement('div'); res.className = 'results'; box.append(res); }
      idx = Math.min(idx, Math.max(0, hits.length - 1));
      res.innerHTML = hits.length ? hits.map((c, i) => `<a href="#/civ/${c.slug}" class="${i === idx ? 'on' : ''}">${badge(c, 'sm')}<span>${esc(c.nom)}</span></a>`).join('') : '<div class="muted" style="padding:8px">Aucune civ trouvée</div>';
    };
    input.addEventListener('input', () => { idx = 0; draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { idx = Math.min(idx + 1, hits.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { idx = Math.max(idx - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && hits[idx]) { location.hash = '#/civ/' + hits[idx].slug; input.value = ''; close(); input.blur(); }
      else if (e.key === 'Escape') { input.value = ''; close(); input.blur(); }
    });
    input.addEventListener('blur', () => setTimeout(close, 150));
    box.addEventListener('click', e => { if (e.target.closest('a')) { input.value = ''; close(); } });
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      const inp = $$('[data-search] input').find(i => i.offsetParent);
      if (inp) { e.preventDefault(); inp.focus(); }
    }
  });
}

/* ---------- vues ---------- */
function viewHome() {
  const mine = store.get('maCiv');
  const c = mine && D.bySlug[mine];
  const fiches = D.civs.filter(x => x.fiche);
  return `
  <div class="homecover" aria-hidden="true"><i style="background-image:url(${cover(c ? c.slug : 'francais')})"></i></div>
  <div class="hero">
    <div class="card">
      <h1>Codex AoE IV</h1>
      <p class="lead">Ton compagnon de partie : la fiche d'une civ en deux secondes, des build orders à suivre étape par étape, quoi jouer contre qui, et toutes les unités et bâtiments du jeu.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <a class="btn primary" href="#/bo">${icon('bo')}Choisir un build order</a>
        <a class="btn" href="#/matchups">Préparer un matchup</a>
      </div>
    </div>
    <div class="card">
      ${c ? `<div class="muted" style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600">Ma civ</div>
        <a href="#/civ/${c.slug}" style="display:flex;gap:12px;align-items:center;text-decoration:none;margin:10px 0">${badge(c, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(c.nom)}</h2>${stars(c.diff)}</div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(c.retenir || c.style)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/civ/${c.slug}/bo">Ses build orders</a><a class="btn sm" href="#/matchups/${c.slug}">Ses matchups</a></div>`
      : `<div class="muted" style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600">Ma civ</div>
        <p style="margin:10px 0">Choisis ta civ principale : elle restera épinglée ici et dans le menu.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${fiches.map(f => `<button class="btn sm" data-set-mine="${f.slug}">${esc(f.nom)}</button>`).join('')}<a class="btn sm" href="#/civs">Autre…</a></div>`}
    </div>
  </div>

  <div class="sec-title"><h2>Accès rapide</h2></div>
  <div class="quick">
    <a class="card" href="#/civs">${icon('civs')}<b>Civilisations</b><span>${D.civs.filter(x => x.type === 'principale').length} principales, ${D.civs.filter(x => x.type === 'variante').length} variantes</span></a>
    <a class="card" href="#/bo">${icon('bo')}<b>Build orders</b><span>Mode partie pas à pas</span></a>
    <a class="card" href="#/matchups">${icon('vs')}<b>Matchups</b><span>Ma civ contre la sienne</span></a>
    <a class="card" href="#/db">${icon('db')}<b>Base de données</b><span>Unités, bâtiments, technos</span></a>
    <a class="card" href="#/guide">${icon('guide')}<b>Bien jouer</b><span>Macro, timings, erreurs</span></a>
  </div>

  <div class="sec-title"><h2>Fiches complètes</h2><a href="#/civs">Toutes les civs →</a></div>
  <div class="gallery">${fiches.map(civCard).join('')}</div>`;
}

function viewCivs(params) {
  const f = Object.assign({ origine: 'tout', diff: 0, dlc: 'tout' }, store.get('filtres', {}), params);
  const ok = c => (f.origine === 'tout' || c.origine === f.origine) && (!f.diff || c.diff === f.diff) && (f.dlc === 'tout' || c.dlc === f.dlc);
  const chip = (k, v, l) => `<button class="chip ${f[k] === v ? 'on' : ''}" data-filter="${k}" data-v="${v}">${l}</button>`;
  const sep = '<span style="width:1px;background:var(--line);margin:0 4px"></span>';
  const princ = D.civs.filter(c => c.type === 'principale' && ok(c)), vars = D.civs.filter(c => c.type === 'variante' && ok(c));
  return `<h1 style="font-size:34px">Civilisations</h1>
  <p class="lead">Les ${D.civs.length} civilisations du jeu : ${D.civs.filter(c => c.type === 'principale').length} principales et ${D.civs.filter(c => c.type === 'variante').length} variantes. Une variante reprend une civ principale et change une partie de ses unités, bonus et monuments. Les fiches marquées <span class="dot" style="position:static">Fiche complète</span> ont aussi leurs build orders détaillés.</p>
  <div class="filters">
    ${['tout', 'Europe', 'Asie', 'Moyen-Orient', 'Afrique'].map(o => chip('origine', o, o === 'tout' ? 'Toutes origines' : o)).join('')}
    ${sep}${[0, 1, 2, 3].map(d => `<button class="chip ${f.diff === d ? 'on' : ''}" data-filter="diff" data-v="${d}">${d ? stars(d) : 'Toute difficulté'}</button>`).join('')}
  </div>
  <div class="filters" style="margin-top:-6px">${chip('dlc', 'tout', 'Toutes les extensions')}${Object.entries(D.dlcs).map(([k, l]) => `<button class="chip ${f.dlc === k ? 'on' : ''}" data-filter="dlc" data-v="${k}">${k === 'base' ? '' : `<img class="dlci" src="img/dlc/${k}.png" alt="">`}${esc(l)}</button>`).join('')}</div>
  ${princ.length ? `<div class="sec-title"><h2>Civilisations principales</h2><span class="muted" style="font-size:13px">${princ.length}</span></div><div class="gallery">${princ.map(civCard).join('')}</div>` : ''}
  ${vars.length ? `<div class="sec-title"><h2>Variantes</h2><span class="muted" style="font-size:13px">${vars.length}</span></div><div class="gallery">${vars.map(civCard).join('')}</div>` : ''}
  ${princ.length + vars.length ? '' : '<p class="muted">Aucune civ avec ces filtres.</p>'}`;
}

async function viewCiv(slug, tab = 'apercu') {
  const c = D.bySlug[slug];
  if (!c) return viewNotFound();
  const f = await fiche(slug);
  const base = c.base ? D.bySlug[c.base] : null;
  const mine = store.get('maCiv') === slug;
  const [db, hist] = await Promise.all([dbCiv(slug), histoire(slug)]);
  const isDb = DBT.some(t => t[0] === tab);
  const tabs = [['apercu', 'Aperçu'], ...(f ? [['bo', `Build orders (${f.bo.length})`], ['landmarks', 'Landmarks'], ['matchups', 'Matchups']] : []), ['unites', 'Unités & bâtiments'], ...(hist || f ? [['histoire', 'Histoire']] : [])];
  if (!isDb && !tabs.some(t => t[0] === tab)) tab = 'apercu';

  const head = `<div class="cover"><i style="background-image:url(${cover(c.slug)})"></i></div><div class="civhead">${badge(c, 'lg')}<div>
      <h1>${esc(c.nom)}</h1>
      <div class="meta">${stars(c.diff)}<span class="pill" data-o="${esc(c.origine)}">${esc(c.origine)}</span><span class="pill">${esc(c.periode)}</span>${base ? `<a class="pill acc" href="#/civ/${base.slug}" style="text-decoration:none">Variante de ${esc(nomCourt(base))}</a>` : ''}${dlcTag(c)}</div>
    </div>
    <div class="acts">
      <button class="btn sm" data-set-mine="${mine ? '' : slug}">${icon('star')}${mine ? 'Ma civ ✓' : 'Définir comme ma civ'}</button>
    </div></div>
    ${f?.citation ? `<p class="quote">« ${esc(f.citation)} »</p>` : ''}`;

  const tabsHtml = `<nav class="tabs">${tabs.map(([k, l]) => `<a href="#/civ/${slug}${k === 'apercu' ? '' : '/' + k}" class="${tab === k || (k === 'unites' && isDb) ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
  if (isDb) return head + tabsHtml + dbBlock(slug, tab, '#/civ/' + slug).replace('<nav class="tabs" style="margin-top:8px">', '<nav class="tabs sub">');
  if (tab === 'histoire' && hist) return head + tabsHtml + md(hist);
  if (!f) return head + tabsHtml + viewCivLight(c, db);

  const aside = `<aside class="aside">
    <div class="card"><h3>À retenir</h3><p style="margin:0">${esc(c.retenir || c.style)}</p></div>
    <div class="card"><h3>Landmarks conseillés</h3><ul class="list">${[1, 2, 3, 4].map(a => { const l = f.landmarks.find(x => x.age === a && x.reco); return l ? `<li><span class="muted" style="font-size:12px">${AGE_SHORT[a]}</span><b>${esc(l.nom)}</b></li>` : ''; }).join('')}</ul></div>
    <div class="card"><h3>Matchups</h3><ul class="list">${f.matchups.map(m => `<li style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span style="color:var(--ink);font-size:14px">${esc(m.type)}</span><span class="ev ${EVAL[m.eval][0]}">${EVAL[m.eval][1]}</span></li>`).join('')}</ul></div>
    ${f.variantes.length ? `<div class="card"><h3>Variantes</h3><div class="exs">${f.variantes.map(civLink).join('')}</div></div>` : ''}
  </aside>`;

  let body = '';
  if (tab === 'apercu') {
    body = `<p class="lead" style="margin-top:0">${esc(f.intro)}</p>
      ${f.change?.length && base ? `<div class="sec-title"><h2>${hic('compass')}Ce qui change par rapport aux ${esc(nomCourt(base))}</h2><a href="#/civ/${base.slug}">Fiche ${esc(nomCourt(base))} →</a></div>${meca(slug, f.change)}` : ''}
      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h2 style="font-size:16px;margin-bottom:12px">${hic("up","good")}Forces</h2><ul class="list">${f.forces.map(x => `<li class="fb"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></div>
        <div class="card"><h2 style="font-size:16px;margin-bottom:12px">${hic("down","bad")}Faiblesses</h2><ul class="list">${f.faiblesses.map(x => `<li class="fb bad"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></div>
      </div>
      <div class="sec-title"><h2>${hic("clock")}Stratégie par âge</h2></div>
      <div class="tw"><table><tr><th>Âge</th><th>Priorités</th><th>Focus</th></tr>${f.phases.map(p => `<tr><td><b>${AGE_SHORT[p.age]}</b></td><td>${esc(p.prio)}</td><td><span class="pill">${esc(p.focus)}</span></td></tr>`).join('')}</table></div>
      <div class="sec-title"><h2>${hic("helmet")}Unités clés</h2></div>
      <div class="meca">${f.unites.map(u => `<div class="mc">${gameIcon(slug, u.nom) || `<span class="mi mil">${icon('helmet')}</span>`}<div><b>${esc(u.nom)}</b> <span class="muted" style="font-size:13px">${esc(u.role)}</span><p>${hl(u.cap)}</p></div></div>`).join('')}</div>
      <div class="sec-title"><h2>${hic("gift")}Mécaniques clés</h2></div>
      ${meca(slug, f.bonus)}
      ${db ? `<details class="offi"><summary>${icon('scroll')}Texte officiel du jeu (bonus détaillés)</summary>${officielGroupes(slug, db)}</details>` : ''}
      <div class="sec-title"><h2>${hic("bulb")}Pro tips</h2></div>
      <div class="grid g2">${f.tips.map(t => `<div class="card tip"><b>${esc(t.t)}</b><div style="font-size:14px;margin-top:4px">${esc(t.d)}</div></div>`).join('')}</div>`;
  } else if (tab === 'bo') {
    body = `<p class="lead" style="margin-top:0">Choisis le build selon ce que tu veux faire de ta partie, puis suis le tableau étape par étape : population, villageois par ressource et action à faire.</p>
      <div class="grid g2" style="margin-top:14px">${f.bo.map(b => boCard(c, b)).join('')}</div>
      ${f.bo.map(b => boDetail(c, b)).join('')}`;
  } else if (tab === 'landmarks') {
    const lAges = [1, 2, 3, 4].filter(a => f.landmarks.some(l => l.age === a));
    body = lAges.map((a, k) => `<div class="sec-title" style="${k === 0 ? 'margin-top:0' : ''}"><h2>${AGES[a]}</h2></div>
      <div class="grid g2">${f.landmarks.filter(l => l.age === a).map(l => `<div class="card" style="${l.reco ? 'border-color:var(--accent)' : ''}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3 style="font-size:16px">${esc(l.nom)}</h3>${l.reco ? '<span class="pill acc">Conseillé</span>' : l.tag ? `<span class="pill">${esc(l.tag)}</span>` : ''}</div>
        <p style="margin:8px 0;font-size:14px">${esc(l.effet)}</p><p class="muted" style="margin:0;font-size:13.5px">→ ${esc(l.conseil)}</p></div>`).join('')}</div>`).join('');
  } else if (tab === 'matchups') {
    body = `<p class="lead" style="margin-top:0">Tendances générales, sans pourcentage : les taux de victoire bougent à chaque patch (<a href="https://aoe4world.com/" target="_blank" rel="noopener">AoE4 World</a> pour les stats à jour).</p>
      <div class="tw" style="margin-top:14px"><table><tr><th>Adversaire</th><th>Éval</th><th>Comment jouer</th></tr>${f.matchups.map(m => `<tr><td><b>${esc(m.type)}</b><div class="exs" style="margin-top:6px">${m.ex.map(civLink).join('')}</div></td><td><span class="ev ${EVAL[m.eval][0]}">${EVAL[m.eval][1]}</span></td><td>${esc(m.comment)}</td></tr>`).join('')}</table></div>
      <p style="margin-top:16px"><a class="btn" href="#/matchups/${slug}">Préparer un matchup précis →</a></p>`;
  } else if (tab === 'histoire') {
    body = `<div class="card"><h2 class="display" style="font-size:20px;margin-bottom:10px">${esc(f.histoire.titre)}</h2><p style="margin:0;font-size:15.5px">${esc(f.histoire.resume)}</p></div>
      <div class="callout" style="margin-top:14px"><b>Le saviez-vous ?</b> ${esc(f.histoire.saviez)}</div>`;
  }
  return head + tabsHtml + `<div class="layout"><div>${body}</div>${aside}</div>`;
}

function viewCivLight(c, db) {
  const vs = D.matchups.civs[c.slug] || D.matchups.civs[c.base];
  const vNote = D.matchups.variantes[c.slug];
  const kids = D.civs.filter(x => x.base === c.slug);
  const uq = db ? db.unites.filter(u => u.u) : [];
  return `<div class="layout"><div>
    <p class="lead" style="margin-top:0">${esc(db?.resume || c.style)}</p>
    <div class="card" style="margin-top:16px"><h2 style="font-size:16px;margin-bottom:8px">${hic("target")}Style de jeu</h2><p style="margin:0">${esc(c.style)}</p></div>
    ${db ? officielGroupes(c.slug, db) : ''}
    ${vs ? `<div class="sec-title"><h2>${hic("compass")}L'affronter</h2>${c.base ? `<span class="muted" style="font-size:13px">d'après la fiche ${esc(nomCourt(D.bySlug[c.base]))}</span>` : ''}</div>
      <div class="card"><dl class="kv">
        <dt>Son plan</dt><dd>${esc(vs.plan)}</dd><dt>La menace</dt><dd>${esc(vs.menace)}</dd>
        <dt>Quoi jouer</dt><dd>${esc(vs.quoi)}</dd><dt>Comment</dt><dd>${esc(vs.comment)}</dd>
        ${vNote ? `<dt>Spécificité</dt><dd><b>${esc(vNote)}</b></dd>` : ''}
      </dl></div>` : ''}
  </div>
  <aside class="aside">
    <div class="card"><h3>À retenir</h3><p style="margin:0">${esc(c.retenir || c.style)}</p>${db?.axes ? `<p class="muted" style="margin:8px 0 0;font-size:13.5px">Axes officiels : ${esc(db.axes)}</p>` : ''}</div>
    ${uq.length ? `<div class="card"><h3>Unités uniques</h3><div class="uql">${uq.map(u => `<button class="dbi" data-dbi="${c.slug}|unites|${u.id}">${ico(c.slug, u.i)}<div><b>${esc(u.n)}</b><span>${esc(u.cl)}</span></div></button>`).join('')}</div></div>` : ''}
    ${kids.length ? `<div class="card"><h3>Variantes</h3><div class="exs">${kids.map(k => civLink(k.slug)).join('')}</div></div>` : ''}
    ${vs ? `<div class="card"><h3>En bref</h3><ul class="list"><li><span>À jouer</span><b>${esc(vs.jouer)}</b></li><li><span>À éviter</span><b>${esc(vs.eviter)}</b></li></ul></div>` : ''}
  </aside></div>`;
}

const lvl = n => `<span class="pill">${['', 'Débutant', 'Intermédiaire', 'Avancé'][n]}</span>`;
function boCard(c, b) {
  return `<a class="card bocard" href="#/civ/${c.slug}/bo" data-scroll="bo-${b.id}">
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${butTag(b)}${lvl(b.niveau)}${b.detail ? '<span class="pill acc">Pas à pas</span>' : ''}</div>
    <h3>${esc(b.nom)}</h3><p>${esc(b.objectif)}</p>
    ${b.quand ? `<p class="quand"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}</a>`;
}
function boDetail(c, b) {
  let html = `<div class="sec-title" id="bo-${b.id}"><h2>${esc(b.nom)}</h2>${butTag(b)}</div><p class="muted" style="margin:-4px 0 6px">${esc(b.objectif)}</p>${b.quand ? `<p class="quand" style="margin:0 0 12px"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}`;
  if (b.detail) {
    html += legend + '<div class="steps">';
    let age = 0;
    b.etapes.forEach(s => {
      if (s.age !== age) { age = s.age; html += `<div class="agebar">${AGES[age]}</div>`; }
      html += `<div class="step ${s.cle ? 'cle' : ''}"><div class="when"><b>${s.pop}</b>pop${s.t ? `<br>${esc(s.t)}` : ''}</div><div>${esc(s.txt)}</div>${vils(s.vils)}</div>`;
    });
    html += '</div>';
    if (b.conseils?.length) html += `<div class="callout" style="margin-top:12px"><b>À savoir</b><ul style="margin:6px 0 0;padding-left:18px">${b.conseils.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  } else {
    html += `<div class="card plan">${b.plan.map(p => `<div class="age"><b>${AGE_SHORT[p.age]}</b><ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  }
  return html;
}

async function viewBO(but) {
  const withF = D.civs.filter(c => c.fiche);
  await Promise.all(withF.map(c => fiche(c.slug)));
  const mine = store.get('maCiv');
  withF.sort((a, b) => (b.slug === mine) - (a.slug === mine));
  but = BUTS[but] ? but : '';
  const list = c => D.fiches[c.slug].bo.filter(b => !but || b.but === but);
  return `<h1 style="font-size:34px">Build orders</h1>
  <p class="lead">Un build order, c'est une recette d'ouverture. Commence par te demander <b>ce que tu veux faire de ta partie</b>, puis prends le build qui va avec.</p>
  <div class="buts">${Object.entries(BUTS).map(([k, [l, i]]) => `<a class="butc but-${k} ${but === k ? 'on' : ''}" href="#/bo${but === k ? '' : '/' + k}">${icon(i)}<b>${l}</b><span>${{ agressif: "Frapper l'éco adverse dès l'Âge II", eco: 'Grossir plus vite que l\'adversaire', chateau: "Sauter le Féodal et arriver fort à l'Âge III", defense: 'Encaisser la pression, puis contre-attaquer', tardif: "Tenir jusqu'à l'Âge IV et gagner sur la durée" }[k]}</span></a>`).join('')}</div>
  ${withF.filter(c => list(c).length).map(c => `<div class="sec-title"><h2 style="display:flex;gap:10px;align-items:center">${badge(c, 'sm')}${esc(c.nom)}</h2><a href="#/civ/${c.slug}/bo">Voir le détail →</a></div>
    <div class="grid g3">${list(c).map(b => boCard(c, b)).join('')}</div>`).join('') || '<p class="muted" style="margin-top:20px">Aucun build pour cet objectif dans les fiches complètes pour l\'instant.</p>'}
  <div class="callout" style="margin-top:22px">Les étapes sont tirées de ton wiki et des ouvertures standard. Les timings sont indicatifs (débutant, intermédiaire) : l'important, c'est de ne jamais couper la production de villageois.</div>`;
}

function viewMatchups(me, them) {
  const all = D.civs;
  me = me === '_' ? '' : (me || store.get('maCiv') || '');
  const opt = (sel, ph) => `<option value="">${ph}</option>` + ['principale', 'variante'].map(t => `<optgroup label="${t === 'principale' ? 'Principales' : 'Variantes'}">${all.filter(c => c.type === t).map(c => `<option value="${c.slug}" ${c.slug === sel ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</optgroup>`).join('');
  const M = D.matchups;
  let res = '';
  if (them) {
    const t = D.bySlug[them];
    const key = M.civs[them] ? them : t?.base;
    const vs = M.civs[key];
    const vNote = M.variantes[them];
    const f = me ? D.fiches[me] : null;
    const row = f?.matchups.find(m => m.ex.includes(them)) || (t?.base && f?.matchups.find(m => m.ex.includes(t.base)));
    res = `<div class="layout" style="margin-top:22px"><div>
      ${row ? `<div class="card" style="border-color:var(--accent)"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:8px"><h2 style="font-size:16px">Avec ${esc(nomCourt(D.bySlug[me]))} : ${esc(row.type.toLowerCase())}</h2><span class="ev ${EVAL[row.eval][0]}">${EVAL[row.eval][1]}</span></div><p style="margin:0;font-size:15.5px">${esc(row.comment)}</p></div>` : ''}
      ${vs ? `<div class="sec-title"><h2>Contre ${esc(nomCourt(t))}</h2>${key !== them ? `<span class="muted" style="font-size:13px">base ${esc(nomCourt(D.bySlug[key]))}</span>` : ''}</div>
        <div class="card"><dl class="kv"><dt>Son plan</dt><dd>${esc(vs.plan)}</dd><dt>La menace</dt><dd>${esc(vs.menace)}</dd><dt>Quoi jouer</dt><dd>${esc(vs.quoi)}</dd><dt>Comment</dt><dd>${esc(vs.comment)}</dd>${vNote ? `<dt>Spécificité</dt><dd><b>${esc(vNote)}</b></dd>` : ''}</dl></div>` : ''}
      ${me && !f ? `<p class="muted" style="margin-top:14px">Pas encore de fiche app pour ${esc(nomCourt(D.bySlug[me]))} : seuls les conseils génériques s'affichent.</p>` : ''}
    </div><aside class="aside">
      ${vs ? `<div class="card"><h3>En bref</h3><ul class="list"><li><span>À jouer</span><b style="color:var(--good)">${esc(vs.jouer)}</b></li><li><span>À éviter</span><b style="color:var(--bad)">${esc(vs.eviter)}</b></li></ul></div>` : ''}
      <a class="gcard" href="#/civ/${them}"><div class="gc" style="background-image:url(${cover(them)})">${badge(t, 'gf')}</div><div class="gb"><b>Fiche ${esc(nomCourt(t))}</b><p>${esc(t.style)}</p></div></a>
    </aside></div>`;
  }
  return `<h1 style="font-size:34px">Matchups</h1>
  <p class="lead">« ${esc(M.citation)} » Choisis ta civ et celle d'en face.</p>
  <div class="card picker" style="margin-top:16px">
    <label>Je joue<select data-mu="me">${opt(me, 'Ma civ…')}</select></label>
    <div class="vs">VS</div>
    <label>Contre<select data-mu="them">${opt(them, 'Adversaire…')}</select></label>
  </div>
  ${res}
  ${!them ? `<div class="sec-title"><h2>${hic("compass")}Les 6 règles qui valent contre tout le monde</h2></div><ol class="rules">${M.regles.map(r => `<li>${r}</li>`).join('')}</ol>
  <div class="sec-title"><h2>${hic("bo")}Résumé express</h2><span class="muted" style="font-size:13px">clique sur une civ pour préparer le matchup</span></div>
  <div class="mutiles">${Object.entries(M.civs).map(([s, v]) => { const c = D.bySlug[s]; return `<a class="mut" href="#/matchups/${me || '_'}/${s}"><div class="mc-c" style="background-image:url(${cover(s)})">${badge(c, 'gf')}</div><div class="mc-b"><b>${esc(c.nom)}</b><p class="ok">${icon('up')}${esc(v.jouer)}</p><p class="ko">${icon('down')}${esc(v.eviter)}</p></div></a>`; }).join('')}</div>` : ''}`;
}

const GICO = {
  'Le forum ne s\'arrête jamais': ['Villageois'], 'Pas de ressources qui dorment': ['res:food', 'res:wood', 'res:gold'], 'Maisons en avance': ['Habitation'],
  'Villageois inactifs : zéro': ['Villageois'], 'Regarde la carte': ['Éclaireur'], 'Un seul build à la fois': ['Forum'], "D'abord contre l'IA": ['Caserne'],
  "Le build s'adapte": ['Palissade'], 'Se battre sous un forum ou une tour': ['Tour en pierre'], 'Oublier les technos éco': ['Moulin'],
  'Tout envoyer, tout perdre': ['Chevalier royal'], 'Ne pas reproduire après un combat': ['Caserne'], 'Une seule source de production': ['Écurie', "Camp de tir à l'arc"],
};
function gi(name) {
  if (name.startsWith('res:')) return `<img class="resi" src="img/res/${name.slice(4)}.png" alt="">`;
  const d = D.db.francais; const x = d && [...d.unites, ...d.batiments].find(y => y.n === name);
  return x ? ico('francais', x.i) : '';
}
const TRI = [['Lancier', 'Lanciers'], ['Archer', 'Archers'], ['Cavalier', 'Cavalerie'], ['Arbalétrier français', 'Arbalétriers'], ["Homme d'armes", "Hommes d'armes"]];
function triangle() {
  const u = n => gi(n);
  return `<div class="tri">
    <svg viewBox="0 0 300 260" class="tri-svg" aria-hidden="true"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="currentColor"/></marker></defs>
      <g stroke="currentColor" stroke-width="2.5" fill="none" marker-end="url(#ah)"><path d="M135 52 70 170"/><path d="M95 205h110"/><path d="M228 172 165 52"/></g></svg>
    <div class="tn t1">${u('Lancier')}<b>Lanciers</b></div><div class="tn t2">${u('Archer')}<b>Archers</b></div><div class="tn t3">${u('Cavalier')}<b>Cavalerie</b></div>
    <p class="tl l1">bat</p><p class="tl l2">bat</p><p class="tl l3">bat</p>
  </div>
  <div class="tri-x"><div class="mc">${u('Arbalétrier français')}<div><b>Arbalétriers</b><p>battent les unités <b class="num">blindées</b> : hommes d'armes, chevaliers.</p></div></div>
  <div class="mc">${u("Homme d'armes")}<div><b>Hommes d'armes</b><p>battent les <b class="num">archers</b> et les lanciers, perdent contre les arbalétriers.</p></div></div></div>`;
}
function timeline(rows) {
  const toMin = s => { const m = s.match(/(\d+):(\d+)/g); if (!m) return null; const v = m.map(x => { const [a, b] = x.split(':'); return +a + b / 60; }); return [Math.min(...v), Math.max(...v)]; };
  const R = rows.slice(1).map(r => [r[0], toMin(r[1]), toMin(r[2]), r[1], r[2]]).filter(r => r[1] && r[2]);
  const max = 16, pct = x => (x / max * 100).toFixed(1) + '%';
  const bar = (v, cls, lab) => `<div class="tb ${cls}" style="left:${pct(v[0])};width:max(${pct(v[1] - v[0])},10px)" title="${esc(lab)}"><span>${esc(lab)}</span></div>`;
  return `<div class="tline">${R.map(r => `<div class="tr"><b>${esc(r[0])}</b><div class="tt">${bar(r[1], 'deb', r[3])}${bar(r[2], 'int', r[4])}</div></div>`).join('')}
    <div class="tr axis"><b></b><div class="tt">${[0, 4, 8, 12, 16].map(m => `<i style="left:${pct(m)}">${m} min</i>`).join('')}</div></div>
    <div class="legend"><span><i style="background:var(--mid)"></i>Débutant</span><span><i style="background:var(--good)"></i>Intermédiaire</span></div></div>`;
}
async function viewGuide() {
  await dbCiv('francais');
  const G = D.guides;
  const SIC = { macro: 'clock', 'apprendre-bo': 'bo', reperes: 'target', erreurs: 'down', triangle: 'vs' };
  const point = (p, n, s) => `<div class="gp ${s.id === 'erreurs' ? 'bad' : ''}"><div class="gpi">${(GICO[p.t] || []).map(gi).join('') || `<span class="nb">${n + 1}</span>`}</div><div><b>${esc(p.t)}</b><p>${hl(p.d)}</p></div></div>`;
  return `<h1 style="font-size:34px">Bien jouer</h1>
  <p class="lead">Les fondamentaux pour progresser de débutant à intermédiaire. Pas besoin de micro de fou : la macro fait gagner la majorité des parties à ce niveau.</p>
  <div class="gnav">${G.sections.map(s => `<a href="#/guide" data-scroll="g-${s.id}">${icon(SIC[s.id] || 'bulb')}<b>${esc(s.titre)}</b><span>${esc(s.niveau)}</span></a>`).join('')}</div>
  ${G.sections.map(s => `<section class="gsec" id="g-${s.id}"><div class="sec-title"><h2>${hic(SIC[s.id] || 'bulb', s.id === 'erreurs' ? 'bad' : '')}${esc(s.titre)}</h2><span class="pill">${esc(s.niveau)}</span></div>
    ${s.intro ? `<p class="muted" style="margin:-4px 0 14px">${esc(s.intro)}</p>` : ''}
    ${s.id === 'triangle' ? triangle() : ''}
    ${s.points && s.id !== 'triangle' ? `<div class="gps">${s.points.map((p, n) => point(p, n, s)).join('')}</div>` : ''}
    ${s.tableau ? timeline(s.tableau) + `<div class="tw" style="margin-top:12px"><table>${s.tableau.map((r, i) => `<tr>${r.map(x => i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}</section>`).join('')}`;
}

const viewNotFound = () => `<h1>Page introuvable</h1><p><a href="#/">Retour à l'accueil</a></p>`;

/* ---------- retour ---------- */
let navN = 0;
addEventListener('hashchange', () => navN++);
function parentOf() {
  const [r = '', a] = location.hash.replace(/^#\/?/, '').split('/');
  return r === 'civ' ? '#/civs' : r === 'db' && a ? '#/db' : r === 'matchups' && a ? '#/matchups' : r === 'bo' && a ? '#/bo' : '#/';
}
function goBack() {
  if (navN > 0) { navN -= 2; history.back(); } else location.hash = parentOf();
}
const backBtn = `<button class="back" data-back>${icon('back')}Retour</button>`;

/* ---------- routeur ---------- */
async function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const [r = '', a, b] = parts;
  closeModal();
  renderNav(r);
  const view = $('#view');
  let html;
  try {
    if (r === '') html = viewHome();
    else if (r === 'civs') html = viewCivs();
    else if (r === 'civ') html = await viewCiv(a, b);
    else if (r === 'bo') html = await viewBO(a);
    else if (r === 'matchups') { const me = a === '_' ? '' : (a || store.get('maCiv')); if (me) await fiche(me); html = viewMatchups(a, b); }
    else if (r === 'guide') html = await viewGuide();
    else if (r === 'db') html = await viewDB(a, b);
    else if (r === 'partie') { location.replace(`#/civ/${a}/bo`); return; }
    else html = viewNotFound();
  } catch (e) {
    console.error(e);
    html = `<h1>Oups</h1><p>Impossible de charger les données (${esc(e.message)}). Vérifie ta connexion et recharge.</p>`;
  }
  if (r !== '') html = html.includes('<div class="cover">') ? html.replace('<div class="cover">', '<div class="cover">' + backBtn)
    : html.includes('<div class="dbhead"') ? html.replace(/(<div class="dbhead"[^>]*>)/, '$1' + backBtn) : `<div class="backbar">${backBtn}</div>` + html;
  view.innerHTML = html;
  const c = r === 'civ' && D.bySlug[a];
  document.title = c ? `${c.nom} · Codex AoE IV` : 'Codex AoE IV';
  const pending = sessionStorage.getItem('codex.scroll');
  if (pending && document.getElementById(pending)) { sessionStorage.removeItem('codex.scroll'); document.getElementById(pending).scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else window.scrollTo(0, 0);
}

/* ---------- événements ---------- */
document.addEventListener('click', e => {
  const m = e.target.closest('[data-dbi],[data-close],[data-dbage],[data-dbuq]');
  if (m) {
    if (m.dataset.dbi) { const [c, ty, id] = m.dataset.dbi.split('|'); dbModal(c, ty, id); }
    else if (m.dataset.close !== undefined) closeModal();
    else { if (m.dataset.dbage) $$('[data-dbage]').forEach(x => x.classList.toggle('on', x === m)); else m.classList.toggle('on'); refreshDb(); }
    return;
  }
  if (e.target.matches('.modal')) { closeModal(); return; }
  const t = e.target.closest('[data-set-mine],[data-filter],[data-theme-toggle],[data-scroll],[data-back]');
  if (!t) return;
  if (t.dataset.back !== undefined) { goBack(); return; }
  if (t.dataset.setMine !== undefined) { store.set('maCiv', t.dataset.setMine || null); route(); }
  else if (t.dataset.filter) {
    const f = store.get('filtres', {}); const v = t.dataset.v;
    f[t.dataset.filter] = t.dataset.filter === 'diff' ? +v : v; store.set('filtres', f); route();
  }
  else if (t.dataset.themeToggle !== undefined) { e.preventDefault(); const th = curTheme() === 'dark' ? 'light' : 'dark'; store.set('theme', th); applyTheme(); renderFoot(); }
  else if (t.dataset.scroll) {
    const el = document.getElementById(t.dataset.scroll);
    if (el && location.hash === t.getAttribute('href')) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else sessionStorage.setItem('codex.scroll', t.dataset.scroll);
  }
});
function refreshDb() {
  const q = $('[data-dbq]'); if (!q) return;
  const [c, ty] = q.dataset.dbq.split('|');
  $('[data-dblist]').innerHTML = dbList(c, ty, q.value, +($('[data-dbage].on')?.dataset.dbage || 0), !!$('[data-dbuq].on'));
}
document.addEventListener('input', e => { if (e.target.matches('[data-dbq]')) refreshDb(); });
document.addEventListener('change', e => {
  const s = e.target.closest('[data-mu]');
  if (!s) return;
  const me = $('[data-mu="me"]').value, them = $('[data-mu="them"]').value;
  location.hash = `#/matchups/${me || '_'}${them ? '/' + them : ''}`;
});
document.addEventListener('keydown', e => {
  if ($('[data-modal]') && e.key === 'Escape') closeModal();
});

const curTheme = () => store.get('theme', null) || 'light';
function applyTheme() { document.documentElement.dataset.theme = curTheme(); }

async function init() {
  applyTheme();
  try {
    const [civs, mu, gd] = await Promise.all([getJSON('data/civs.json'), getJSON('data/matchups.json'), getJSON('data/guides.json')]);
    D.civs = civs.civs; D.liens = civs.liens; D.dlcs = civs.dlcs; D.matchups = mu; D.guides = gd;
    D.civs.forEach(c => D.bySlug[c.slug] = c);
  } catch (e) {
    $('#view').innerHTML = `<h1>Oups</h1><p>Impossible de charger les données. Vérifie ta connexion et recharge.</p>`;
    console.error(e); return;
  }
  renderFoot();
  setupSearch();
  addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
init();
