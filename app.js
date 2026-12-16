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
  let hit = null, ht = '';
  for (const type of ['unites', 'batiments', 'technos']) for (const x of d[type]) {
    const n = norm(x.n);
    if (n.length > 3 && t.includes(n) && (!hit || n.length > norm(hit.n).length)) { hit = x; ht = type; }
  }
  return hit ? `<span class="tipic" data-tip="${civ}|${ht}|${hit.id}" data-dbi="${civ}|${ht}|${hit.id}" role="button" tabindex="0">${ico(civ, hit.i)}</span>` : '';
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
function mecaFusion(civ, f, db) {
  const items = [...(f.bonus || [])];
  const units = (f.unites || []).map(u => norm(u.nom));
  const seen = t => units.some(u => u.includes(norm(t))) || items.some(y => y.t && (norm(y.t).includes(norm(t)) || norm(t).includes(norm(y.t))));
  if (db) officielItems(db).filter(x => x.t && !/bonus de civilisation/i.test(x.t) && !seen(x.t)).forEach(x => items.push(x));
  return meca(civ, items);
}
function officielGroupes(civ, db, sansUniques) {
  const it = officielItems(db);
  const named = it.filter(x => x.t), lines = it.filter(x => !x.t);
  const groups = {};
  lines.forEach(x => { const th = theme(x.d); (groups[th[0]] ||= { th, l: [] }).l.push(x); });
  return `${named.length && !sansUniques ? `<div class="sec-title"><h2>${hic('starf', 'gold')}Mécaniques uniques</h2><span class="muted" style="font-size:13px">texte officiel du jeu</span></div>${meca(civ, named)}` : ''}
    <div class="sec-title"><h2>${hic('scroll')}Bonus de civilisation</h2><span class="muted" style="font-size:13px">texte officiel du jeu</span></div>
    <div class="bgroups">${['eco', 'mil', 'bat', 'autre'].filter(k => groups[k]).map(k => `<div class="bg"><h3 class="bt ${k}">${icon(groups[k].th[2])}${groups[k].th[1]}</h3>${meca(civ, groups[k].l)}</div>`).join('')}</div>`;
}


/* ---------- rendu du contenu rédigé (Markdown simplifié) ---------- */
function inline(t) {
  return esc(t)
    .replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(«'’]|&#39;)\*(.+?)\*(?=[\s).,;:!?»]|$)/g, '$1<i>$2</i>')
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


/* ---------- page Histoire habillée ---------- */
const HICO = [[/guerr|bataille|arm[ée]e|conqu|invasion|si[èe]ge|militaire|soldat|cavalier|chevalier|garde|varègue|samoura|onna/i, 'helmet'],
  [/roi|reine|empereur|sultan|khan|dynastie|tr[ôo]ne|pouvoir|seigneur|princes?|daimyo|calife|shogun/i, 'starf'],
  [/fort|ch[âa]teau|muraille|forteresse|bâtiss|construct|architect|palais|temple|mosqu|cathédrale/i, 'castle'],
  [/commerce|monnaie|marchand|or\b|argent|trésor|économ|tribut|route/i, 'up'],
  [/savoir|écriture|lettr|culture|art|thé|wabi|école|science|chronique|religi|islam|bouddh|église|foi/i, 'scroll']];
const hico = t => (HICO.find(([r]) => r.test(t)) || [0, 'compass'])[1];
const AGEC = t => /^Âges? I\b|^Âge I$/.test(t) ? 'a1' : /^Âge II\b/.test(t) ? 'a2' : /^Âge III\b/.test(t) ? 'a3' : /^Âge IV\b/.test(t) ? 'a4' : /Merveille/i.test(t) ? 'aw' : 'ad';
function mdHist(src, c) {
  const L = src.replace(/\r/g, '').split('\n');
  const secs = []; let cur = null;
  for (const l of L) {
    if (l.startsWith('## ')) { cur = { t: l.slice(3).trim(), lines: [] }; secs.push(cur); }
    else { if (!cur) { cur = { t: '', lines: [] }; secs.push(cur); } cur.lines.push(l); }
  }
  const blocks = lines => { // -> [{k:'p'|'h3'|'info'|'frise'|'ul'|'pull', ...}]
    const out = []; let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      if (l.startsWith(':::frise')) { const t = l.slice(8).trim(); i++; const it = []; while (i < lines.length && lines[i] !== ':::') { const [a, b, x] = lines[i].split(' | '); it.push({ a, b, x: x || '' }); i++; } i++; out.push({ k: 'frise', t, it }); continue; }
      if (l.startsWith(':::info')) { const t = l.slice(7).trim(); i++; const b = []; while (i < lines.length && lines[i] !== ':::') b.push(lines[i++]); i++; out.push({ k: 'info', t, x: b.join(' ') }); continue; }
      if (l.startsWith('### ')) { out.push({ k: 'h3', t: l.slice(4).trim() }); i++; continue; }
      if (/^\s*- /.test(l)) { const it = []; while (i < lines.length && /^\s*- /.test(lines[i])) it.push(lines[i++].replace(/^\s*- /, '')); out.push({ k: 'ul', it }); continue; }
      const pp = []; while (i < lines.length && lines[i].trim() && !/^(#{2,3} |:::|\s*- )/.test(lines[i])) pp.push(lines[i++]);
      const txt = pp.join(' ');
      out.push({ k: /^\*«/.test(txt) ? 'pull' : 'p', x: txt });
    }
    return out;
  };
  const rb = (b, first) => b.k === 'p' ? (first ? `<p class="hlead">${inline(b.x).replace(/^([A-Za-zÀ-ÖØ-öø-ÿ])/, '<span class="dc">$1</span>')}</p>` : `<p>${inline(b.x)}</p>`)
    : b.k === 'pull' ? `<blockquote class="hpull">${inline(b.x)}</blockquote>`
    : b.k === 'ul' ? `<ul>${b.it.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`
    : b.k === 'info' ? `<aside class="hsav"><span>${icon('bulb')}</span><div><b>${esc(b.t || 'Le saviez-vous ?')}</b><p>${inline(b.x)}</p></div></aside>`
    : b.k === 'frise' ? `<div class="htl">${b.t ? `<h4>${esc(b.t)}</h4>` : ''}<ol>${b.it.map(x => { const gi = gameIcon(c.slug, x.b); return `<li class="${AGEC(x.a)}"><span class="node">${gi || icon(/Merveille/i.test(x.a) ? 'starf' : /^\d/.test(x.a) ? 'clock' : 'castle')}</span><div class="tc"><div class="th"><em>${esc(x.a)}</em><b>${esc(x.b)}</b></div><p>${inline(x.x)}</p></div></li>`; }).join('')}</ol></div>` : '';
  const toc = []; let n = 0, firstP = true;
  const body = secs.map(sec => {
    const bl = blocks(sec.lines);
    // regroupe h3 + contenu en cartes
    const parts = []; let card = null;
    for (const b of bl) {
      if (b.k === 'h3') { card = { t: b.t, bl: [] }; parts.push(card); }
      else if (card && b.k !== 'frise') card.bl.push(b);
      else { card = null; parts.push(b); }
    }
    const cards = parts.filter(x => x.bl);
    const short = cards.length >= 2 && cards.every(x => x.bl.reduce((s, b) => s + (b.x || '').length + (b.it ? b.it.join(' ').length : 0), 0) < 650);
    let html = '', run = [];
    const flush = () => { if (!run.length) return; html += `<div class="${short ? 'hgrid' : 'hstack'}">${run.join('')}</div>`; run = []; };
    for (const x of parts) {
      if (x.bl) run.push(`<section class="hcard"><div class="hc-h"><span class="hi">${icon(hico(x.t + ' ' + x.bl.map(b => b.x || '').join(' ').slice(0, 200)))}</span><h3>${inline(x.t)}</h3></div>${x.bl.map(b => rb(b)).join('')}</section>`);
      else { flush(); html += rb(x, firstP && x.k === 'p' && !(firstP = false)); }
    }
    flush();
    if (!sec.t) return html;
    n++; const id = 'h-' + n; toc.push([id, sec.t]);
    return `<section class="hsec" id="${id}"><div class="hs-h"><span class="hn">${String(n).padStart(2, '0')}</span><h2>${inline(sec.t)}</h2></div>${html}</section>`;
  }).join('');
  const dates = (src.match(/\b(1[0-6]\d\d|[5-9]\d\d)\b/g) || []).map(Number);
  const per = (c.periode || '').split('-').map(Number);
  const lo = Math.min(per[0] || 9999, ...dates), hi = Math.max(per[1] || 0, ...dates);
  const marks = [...new Set(dates)].sort((a, b) => a - b);
  const pos = y => ((y - 500) / (1700 - 500) * 100).toFixed(2) + '%';
  return `<div class="hist">
    <div class="hmain">${body}</div>
    <aside class="haside">
      <div class="card"><h3>Repères</h3>
        <dl><dt>Période dans le jeu</dt><dd>${esc(c.periode || '')}</dd><dt>Origine</dt><dd>${esc(c.origine || '')}</dd>${c.base ? `<dt>Variante de</dt><dd><a href="#/civ/${c.base}/histoire">${esc(D.bySlug[c.base]?.nom || '')}</a></dd>` : ''}</dl>
        <div class="hband" title="Dates citées dans le récit, sur l'échelle 500-1700"><span class="hb-r" style="left:${pos(lo)};width:calc(${pos(hi)} - ${pos(lo)})"></span>${marks.map(y => `<i style="left:${pos(y)}" title="${y}"></i>`).join('')}<small style="left:0">500</small><small style="left:50%">1100</small><small style="right:0">1700</small></div>
      </div>
      ${toc.length > 1 ? `<div class="card htoc"><h3>Sommaire</h3>${toc.map(([id, t], i) => `<button data-goto="${id}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(t.replace(/\*\*/g, ''))}</button>`).join('')}</div>` : ''}
    </aside></div>`;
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
/* infobulle au survol (unités, bâtiments, technos) */
function dbTip(el) {
  const [civ, type, id] = (el.dataset.tip || el.dataset.dbi).split('|');
  const x = D.db[civ]?.[type]?.find(y => y.id === id); if (!x) return;
  const s = (x.v || [])[0];
  const w = s?.w?.[0];
  const desc = x.d.split('\n')[0];
  const t = document.createElement('div'); t.className = 'dbtip'; t.dataset.dbtip = '';
  t.innerHTML = `<div class="tt">${ico(civ, x.i)}<div><b>${esc(x.n)}${x.u ? '<span class="uq">Unique</span>' : ''}</b><span>${esc(x.cl)} · dès l'${AGE_SHORT[x.a]}</span></div></div>
    ${costs(s ? s.c : x.c || [])}
    ${s ? `<div class="ts">${s.hp ? `<span><b>${s.hp}</b> PV</span>` : ''}<span><b>${s.ar[0]}/${s.ar[1]}</b> armure</span>${w ? `<span><b>${w.dmg}</b> ${esc(w.t.toLowerCase())}${w.rng ? ' · portée ' + w.rng : ''}</span>` : ''}</div>` : ''}
    ${(w?.b || []).slice(0, 2).map(b => `<div class="tb">+${b[1]} contre ${esc(b[0])}</div>`).join('')}
    <p>${esc(desc.length > 190 ? desc.slice(0, 187) + '…' : desc)}</p><small>Clic pour la fiche complète</small>`;
  document.body.append(t);
  const r = el.getBoundingClientRect(), W = t.offsetWidth, H = t.offsetHeight;
  const left = Math.min(innerWidth - W - 10, Math.max(10, r.left + r.width / 2 - W / 2));
  let top = r.bottom + 8; if (top + H > innerHeight - 10) top = r.top - H - 8;
  t.style.left = left + 'px'; t.style.top = Math.max(10, top) + 'px';
}
const hideTip = () => $$('[data-dbtip]').forEach(t => t.parentNode.removeChild(t));
if (matchMedia('(hover: hover)').matches) {
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-tip],.dbi[data-dbi]');
    if (!el || el.contains(e.relatedTarget)) return;
    hideTip(); dbTip(el);
  });
  document.addEventListener('mouseout', e => { const el = e.target.closest('[data-tip],.dbi[data-dbi]'); if (el && !el.contains(e.relatedTarget)) hideTip(); });
  addEventListener('scroll', hideTip, { passive: true });
}
function closeModal() { hideTip(); $('[data-modal]')?.remove(); document.body.style.overflow = ''; }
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
  ['', 'home', 'Accueil'], ['civs', 'civs', 'Civilisations', 'Civs'], ['bo', 'bo', 'Build orders', 'Builds'], ['matchups', 'vs', 'Matchups'], ['db', 'db', 'Base de données', 'Données'], ['guide', 'guide', 'Bien jouer', 'Guide'], ['profil', 'user', 'Mon profil', 'Profil']
];
function renderNav(route) {
  const html = NAV.map(([r, i, l, s]) => `<a href="#/${r}" class="${route === r || (r === 'civs' && route === 'civ') || (r === 'profil' && route === 'quiz') ? 'on' : ''}">${icon(i)}<span class="nl">${l}</span><span class="ns">${s || l}</span></a>`).join('');
  $$('[data-nav]').forEach(n => n.innerHTML = html);
  const f = favs();
  $('[data-mine]').innerHTML = f.length ? `<h4>${f.length > 1 ? 'Mes civs' : 'Ma civ'}</h4>${f.map((s, i) => `<a class="mine" href="#/civ/${s}">${badge(D.bySlug[s], 'sm')}<b>${esc(nomCourt(D.bySlug[s]))}</b>${i ? '' : '<small>principale</small>'}</a>`).join('')}` : '';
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
/* sélecteur de civ par drapeaux */
function flagPicker(cur) {
  const grp = t => D.civs.filter(c => c.type === t).map(c => `<button class="fp ${c.slug === cur ? 'on' : ''}" data-set-mine="${c.slug}" title="${esc(c.nom)}">${badge(c, 'fpf')}<span>${esc(nomCourt(c))}</span></button>`).join('');
  return `<div class="fpick"><small>Civilisations principales</small><div class="fpg">${grp('principale')}</div><small>Variantes</small><div class="fpg">${grp('variante')}</div></div>`;
}
const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
function metaBlock() {
  const M = D.meta; if (!M) return '';
  const mine = store.get('maCiv');
  const st = [...M.stats].sort((a, b) => b.wr - a.wr);
  const maxP = Math.max(...st.map(x => x.pr));
  const row = (x, i) => { const c = D.bySlug[x.civ]; if (!c) return ''; const d = x.wr - 50;
    return `<a class="wr ${x.civ === mine ? 'me' : ''}" href="#/civ/${c.slug}"><span class="rk">${i + 1}</span>${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b>
      <span class="wbar"><i class="${d >= 0 ? 'p' : 'n'}" style="${d >= 0 ? 'left:50%' : `left:${50 + d * 5}%`};width:${Math.min(50, Math.abs(d) * 5)}%"></i></span>
      <span class="wv ${d >= 1 ? 'up' : d <= -1 ? 'dn' : ''}">${x.wr.toFixed(1).replace('.', ',')} %</span>
      <span class="pbar" title="Taux de sélection"><i style="width:${x.pr / maxP * 100}%"></i><em>${x.pr.toFixed(1).replace('.', ',')} %</em></span></a>`; };
  const TON = { up: ['up', 'En hausse'], down: ['down', 'En baisse'], mid: ['compass', 'Ajusté'] };
  const myStat = mine && M.stats.find(x => x.civ === mine);
  const myRank = myStat ? st.indexOf(myStat) + 1 : 0;
  const myNote = mine && M.patchnotes.find(x => x.civ === mine);
  return `
  <div class="sec-title"><h2>En ce moment</h2><a href="${esc(M.patch.url)}" target="_blank" rel="noopener">Notes du patch ↗</a></div>
  <div class="patchband">
    <div><span class="pill acc">${esc(M.patch.nom)}</span><b>Sorti le ${fmtDate(M.patch.date)}</b><span class="muted">${esc(M.patch.build)}</span></div>
    <ul>${M.general.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
  </div>
  ${myStat ? `<div class="card mymeta">${badge(D.bySlug[mine], 'lg')}<div><small>Ta civ en ce moment</small><b>${esc(D.bySlug[mine].nom)} : ${myRank}<sup>e</sup> sur ${st.length}</b>
    <span>${myStat.wr.toFixed(1).replace('.', ',')} % de victoires, jouée dans ${myStat.pr.toFixed(1).replace('.', ',')} % des parties.</span>
    ${myNote ? `<span class="pn ${myNote.ton}">${icon(TON[myNote.ton][0])}<em>Patch ${esc(M.patch.nom.replace('Patch ', ''))}</em> ${esc(myNote.t)}</span>` : ''}</div></div>` : ''}
  <div class="metagrid">
    <div class="card trend">
      <h3>Ce qui marche</h3>
      ${M.tendances.map(t => `<div class="tr ${t.ton}"><div class="trf">${t.civs.map(s => D.bySlug[s] ? badge(D.bySlug[s], 'sm') : '').join('')}</div><div><b>${esc(t.t)}</b><p>${esc(t.d)}</p></div></div>`).join('')}
    </div>
    <div class="card ladder">
      <h3>Taux de victoire <small>${esc(M.source.detail)}</small></h3>
      <div class="wrhead"><span></span><span>Victoires (50 % au centre)</span><span>Joué</span></div>
      ${st.map(row).join('')}
      <p class="src">Source : <a href="${esc(M.source.url)}" target="_blank" rel="noopener">${esc(M.source.nom)}</a>, relevé du ${fmtDate(M.maj)}. Un taux de victoire n'est pas une difficulté : une civ peu jouée par des spécialistes gagne plus.</p>
    </div>
  </div>
  <div class="sec-title"><h2>Stratégies du moment</h2></div>
  <div class="grid g2">${M.strats.map(x => { const c = D.bySlug[x.civ]; return `<a class="card strat" href="#/bo/${c.slug}"><div class="sc" style="background-image:url(${cover(c.slug)})">${badge(c, 'gf')}</div><div><div style="display:flex;gap:6px;flex-wrap:wrap">${butTag(x)}<span class="pill">${esc(nomCourt(c))}</span></div><b>${esc(x.t)}</b><p>${esc(x.d)}</p></div></a>`; }).join('')}</div>
  <div class="sec-title"><h2>Ce que le patch a changé</h2><a href="${esc(M.patch.url)}" target="_blank" rel="noopener">Tout le détail ↗</a></div>
  <div class="pnotes">${M.patchnotes.map(n => { const c = D.bySlug[n.civ]; return `<a class="pnote ${n.ton}" href="#/civ/${c.slug}">${badge(c, 'sm')}<div><b>${esc(nomCourt(c))}</b><span class="tag">${icon(TON[n.ton][0])}${TON[n.ton][1]}</span><p>${esc(n.t)}</p></div></a>`; }).join('')}</div>`;
}

function viewHome() {
  const mine = store.get('maCiv');
  const c = mine && D.bySlug[mine];
  return `
  <div class="homecover" aria-hidden="true"><i style="background-image:url(${cover(c ? c.slug : 'francais')})"></i></div>
  <div class="hero">
    <div class="card">
      <h1>Codex AoE IV</h1>
      <p class="lead">Ton compagnon de partie : la fiche d'une civ en deux secondes, des build orders à suivre étape par étape, quoi jouer contre qui, et toutes les unités et bâtiments du jeu.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <a class="btn primary" href="#/bo${c ? '/' + c.slug : ''}">${icon('bo')}Choisir un build order</a>
        <a class="btn" href="#/matchups">Préparer un matchup</a>
      </div>
    </div>
    <div class="card minecard">
      <div class="mclabel">Ma civ</div>
      ${c ? `<a href="#/civ/${c.slug}" class="mchead">${badge(c, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(c.nom)}</h2>${stars(c.diff)}</div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(c.retenir || c.style)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/bo/${c.slug}">Ses build orders</a><a class="btn sm" href="#/matchups/${c.slug}">Ses matchups</a></div>
        ${favs().length > 1 ? `<div class="mcother"><span class="muted">Aussi :</span>${favs().slice(1).map(s => `<a href="#/civ/${s}">${badge(D.bySlug[s], 'sm')}${esc(nomCourt(D.bySlug[s]))}</a>`).join('')}</div>` : ''}
        <div class="mclinks"><details class="chg"><summary>Changer de civ principale</summary>${flagPicker(c.slug)}</details><a href="#/profil">Mon profil →</a></div>`
      : `<p style="margin:6px 0 10px;font-size:14px">Clique sur le drapeau de ta civ principale : elle restera épinglée ici et dans le menu.</p>${flagPicker('')}`}
    </div>
  </div>

  <div class="sec-title"><h2>Accès rapide</h2></div>
  <div class="quick">
    <a class="card" href="#/civs">${icon('civs')}<b>Civilisations</b><span>${D.civs.filter(x => x.type === 'principale').length} principales, ${D.civs.filter(x => x.type === 'variante').length} variantes</span></a>
    <a class="card" href="#/bo">${icon('bo')}<b>Build orders</b><span>Par civ et par objectif</span></a>
    <a class="card" href="#/matchups">${icon('vs')}<b>Matchups</b><span>Ma civ contre la sienne</span></a>
    <a class="card" href="#/db">${icon('db')}<b>Base de données</b><span>Unités, bâtiments, technos</span></a>
    <a class="card" href="#/guide">${icon('guide')}<b>Bien jouer</b><span>Macro, timings, erreurs</span></a>
    <a class="card" href="#/profil">${icon('user')}<b>Mon profil</b><span>Mes civs, mon compte, le quiz</span></a>
    <a class="card" href="#/quiz/nouveau">${icon('quiz')}<b>Quiz</b><span>Quelle civ est faite pour toi ?</span></a>
  </div>
  ${metaBlock()}`;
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
      ${favs().includes(slug) ? `${mine ? `<span class="pill">${icon('star')}Ma civ principale</span>` : `<button class="btn sm" data-fav-main="${slug}">${icon('star')}Mettre en principale</button>`}<button class="btn sm" data-fav="${slug}">${icon('check')}Dans mes civs · retirer</button>`
        : `<button class="btn sm" data-fav="${slug}">${icon('star')}Ajouter à mes civs</button>`}
    </div></div>
    ${f?.citation ? `<p class="quote">« ${esc(f.citation)} »</p>` : ''}`;

  const tabsHtml = `<nav class="tabs">${tabs.map(([k, l]) => `<a href="#/civ/${slug}${k === 'apercu' ? '' : '/' + k}" class="${tab === k || (k === 'unites' && isDb) ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
  if (isDb) return head + tabsHtml + dbBlock(slug, tab, '#/civ/' + slug).replace('<nav class="tabs" style="margin-top:8px">', '<nav class="tabs sub">');
  if (tab === 'histoire' && hist) return head + tabsHtml + mdHist(hist, c);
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
      <div class="sec-title"><h2>${hic('starf', 'gold')}Mécaniques uniques</h2><span class="muted" style="font-size:13px">survole une icône pour le détail</span></div>
      ${mecaFusion(slug, f, db)}
      ${db ? `<details class="offi"><summary>${icon('scroll')}Bonus de civilisation chiffrés (texte officiel du jeu)</summary>${officielGroupes(slug, db, true)}</details>` : ''}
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
  return `<a class="card bocard" href="#/bo/${c.slug}" data-scroll="bo-${b.id}">
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${butTag(b)}${lvl(b.niveau)}${b.detail ? '<span class="pill acc">Pas à pas</span>' : ''}${b.source ? '<span class="pill srcp">Source aoe4guides</span>' : ''}</div>
    <h3>${esc(b.nom)}</h3><p>${esc(b.objectif)}</p>
    ${b.quand ? `<p class="quand"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}</a>`;
}
function boDetail(c, b, head = true) {
  let html = !head ? '' : `<div class="sec-title" id="bo-${b.id}"><h2>${esc(b.nom)}</h2>${butTag(b)}</div><p class="muted" style="margin:-4px 0 6px">${esc(b.objectif)}</p>${b.quand ? `<p class="quand" style="margin:0 0 12px"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}`;
  if (b.detail) {
    html += legend + '<div class="steps">';
    let age = 0;
    b.etapes.forEach(s => {
      if (s.age !== age) { age = s.age; html += `<div class="agebar">${AGES[age]}</div>`; }
      html += `<div class="step ${s.cle ? 'cle' : ''}"><div class="when"><b>${s.pop}</b>pop${s.t ? `<br>${esc(s.t)}` : ''}</div><div>${esc(s.txt)}</div>${vils(s.vils)}</div>`;
    });
    html += '</div>';
    if (b.conseils?.length) html += `<div class="callout" style="margin-top:12px"><b>À savoir</b><ul style="margin:6px 0 0;padding-left:18px">${b.conseils.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    if (b.source) html += `<p class="bosrc">${icon('ext')}D'après « ${esc(b.source.titre)} » (${esc(b.source.auteur)}) sur <a href="${esc(b.source.url)}" target="_blank" rel="noopener">aoe4guides.com ↗</a>, adapté et traduit.</p>`;
  } else {
    html += `<div class="card plan">${b.plan.map(p => `<div class="age"><b>${AGE_SHORT[p.age]}</b><ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  }
  return html;
}

const BUTD = { agressif: "Frapper l'éco adverse dès l'Âge II", eco: "Grossir plus vite que l'adversaire", chateau: "Sauter le Féodal et arriver fort à l'Âge III", defense: 'Encaisser la pression, puis contre-attaquer', tardif: "Tenir jusqu'à l'Âge IV et gagner sur la durée" };
async function viewBO(x, y) {
  const withF = D.civs.filter(c => c.fiche);
  await Promise.all(withF.map(c => fiche(c.slug)));
  const mine = store.get('maCiv');
  const civ = D.bySlug[x]?.fiche ? D.bySlug[x] : null;
  const but = BUTS[civ ? y : x] ? (civ ? y : x) : '';
  if (!civ) {
    const tile = c => { const bos = D.fiches[c.slug].bo; const n = bos.filter(b => !but || b.but === but).length;
      return `<a class="botile ${n ? '' : 'off'} ${c.slug === mine ? 'me' : ''}" href="#/bo/${c.slug}${but ? '/' + but : ''}"><div class="bt-c" style="background-image:url(${cover(c.slug)})">${badge(c, 'gf')}${c.slug === mine ? '<span class="dot">Ma civ</span>' : ''}</div>
        <div class="bt-b"><b>${esc(nomCourt(c))}</b><span>${n} build${n > 1 ? 's' : ''}${but ? ' « ' + BUTS[but][0].toLowerCase() + ' »' : ''}</span><div class="bt-i">${[...new Set(bos.map(b => b.but))].map(k => BUTS[k] ? `<i class="but-${k}" title="${BUTS[k][0]}">${icon(BUTS[k][1])}</i>` : '').join('')}</div></div></a>`; };
    const sorted = t => withF.filter(c => c.type === t).sort((a, b) => (b.slug === mine) - (a.slug === mine));
    return `<h1 style="font-size:34px">Build orders</h1>
    <p class="lead">Choisis ta civ, ses build orders se déroulent en dessous. Tu peux aussi filtrer d'abord par <b>ce que tu veux faire de ta partie</b>.</p>
    <div class="buts mini">${Object.entries(BUTS).map(([k, [l, i]]) => `<a class="butc but-${k} ${but === k ? 'on' : ''}" href="#/bo${but === k ? '' : '/' + k}">${icon(i)}<b>${l}</b><span>${BUTD[k]}</span></a>`).join('')}</div>
    ${mine && D.bySlug[mine]?.fiche ? '' : ''}
    <div class="sec-title"><h2>Civilisations principales</h2></div><div class="botiles">${sorted('principale').map(tile).join('')}</div>
    <div class="sec-title"><h2>Variantes</h2></div><div class="botiles">${sorted('variante').map(tile).join('')}</div>
    <p class="muted" style="margin-top:18px;font-size:13.5px">Les civs sans fiche complète n'ont pas encore de build orders : elles arrivent au fil des mises à jour.</p>`;
  }
  const f = D.fiches[civ.slug];
  const list = f.bo.filter(b => !but || b.but === but);
  const has = new Set(f.bo.map(b => b.but));
  const others = withF.filter(c => c.slug !== civ.slug);
  return `<div class="dbhead" style="background-image:url(${cover(civ.slug)})"><div class="dbh-in">${badge(civ, 'lg')}<div><div class="k">Build orders</div><h1>${esc(civ.nom)}</h1><span>${f.bo.length} builds · ${esc(civ.retenir || civ.style)}</span></div>
    <a class="btn sm" href="#/civ/${civ.slug}">Fiche complète →</a></div></div>
  <div class="buts mini">${Object.entries(BUTS).filter(([k]) => has.has(k)).map(([k, [l, i]]) => `<a class="butc but-${k} ${but === k ? 'on' : ''}" href="#/bo/${civ.slug}${but === k ? '' : '/' + k}">${icon(i)}<b>${l}</b><span>${f.bo.filter(b => b.but === k).length} build${f.bo.filter(b => b.but === k).length > 1 ? 's' : ''}</span></a>`).join('')}</div>
  <div class="bolist">${list.map((b, i) => `<details class="boacc" ${i === 0 ? 'open' : ''} id="bo-${b.id}"><summary>
      <div class="bs-l">${butTag(b)}${lvl(b.niveau)}${b.detail ? '<span class="pill acc">Pas à pas</span>' : ''}${b.source ? '<span class="pill srcp">Source aoe4guides</span>' : ''}</div>
      <h3>${esc(b.nom)}</h3><p>${esc(b.objectif)}</p>${b.quand ? `<p class="quand"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}<span class="chev">${icon('down')}</span></summary>
      <div class="boin">${boDetail(civ, b, false)}</div></details>`).join('')}</div>
  <div class="sec-title"><h2>Autre civ</h2></div>
  <div class="dbcivs">${others.map(c => `<a href="#/bo/${c.slug}"><img src="img/flags/${c.slug}.png" alt="" loading="lazy">${esc(nomCourt(c))}</a>`).join('')}</div>
  <div class="callout" style="margin-top:22px">Les étapes sont tirées de ton wiki et des ouvertures standard. Les timings sont indicatifs (débutant, intermédiaire) : l'important, c'est de ne jamais couper la production de villageois.</div>`;
}

const MUV = { '+': ['p', 'Favorable', 'Tu as l\'avantage : impose ton rythme.'], '=': ['e', 'Équilibré', 'Personne n\'a l\'avantage : le mieux préparé gagne.'], '-': ['m', 'Difficile', 'Ils ont l\'avantage : joue prudent et vise leurs failles.'] };
const muRow = (me, them) => { const f = me && D.fiches[me]; if (!f) return null; const b = D.bySlug[them]?.base;
  return f.matchups.find(m => m.ex.includes(them)) || (b && f.matchups.find(m => m.ex.includes(b))) || null; };
const muBO = (me, ev) => { const f = D.fiches[me]; if (!f) return null;
  const pref = ev === '+' ? ['agressif', 'chateau', 'eco'] : ev === '-' ? ['defense', 'chateau', 'eco', 'tardif'] : ['eco', 'chateau', 'agressif'];
  for (const k of pref) { const b = f.bo.find(x => x.but === k); if (b) return b; } return f.bo[0]; };
const doDont = (jouer, eviter, cls = '') => `<div class="dd ${cls}"><div class="do"><span class="ddl">${icon('check')}Joue</span><p>${esc(jouer)}</p></div><div class="dont"><span class="ddl">${icon('x')}Évite</span><p>${esc(eviter)}</p></div></div>`;
function viewMatchups(me, them) {
  const all = D.civs;
  me = me === '_' ? '' : (me || store.get('maCiv') || '');
  const opt = (sel, ph) => `<option value="">${ph}</option>` + ['principale', 'variante'].map(t => `<optgroup label="${t === 'principale' ? 'Principales' : 'Variantes'}">${all.filter(c => c.type === t).map(c => `<option value="${c.slug}" ${c.slug === sel ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</optgroup>`).join('');
  const M = D.matchups;
  let res = '';
  if (them) {
    const t = D.bySlug[them], mc = me ? D.bySlug[me] : null;
    const key = M.civs[them] ? them : t?.base;
    const vs = M.civs[key];
    const vNote = M.variantes[them];
    const tf = D.fiches[them];
    const row = muRow(me, them);
    const v = row ? MUV[row.eval] : null;
    const bo = row ? muBO(me, row.eval) : null;
    const theirBo = tf?.bo?.[0];
    const li = a => a.map(x => `<li><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('');
    res = `<div class="vsban">
      <div class="vsside" style="background-image:url(${cover(mc ? me : them)})">${mc ? `${badge(mc, 'lg')}<div><span>Toi</span><b>${esc(nomCourt(mc))}</b></div>` : `<div><span>Choisis ta civ</span><b>pour un plan sur mesure</b></div>`}</div>
      <div class="vsmid">${v ? `<span class="verd ${v[0]}">${v[1]}</span><p>${v[2]}</p>` : '<span class="verd n">VS</span>'}</div>
      <div class="vsside r" style="background-image:url(${cover(them)})"><div><span>En face</span><b>${esc(nomCourt(t))}</b></div>${badge(t, 'lg')}</div>
    </div>
    ${row ? `<div class="card mukey"><h3>${icon('target')}Le matchup en une phrase</h3><p>${esc(row.comment)}</p></div>` : ''}
    ${vs ? `<div class="sec-title"><h2>${hic('vs')}Ton plan contre ${esc(nomCourt(t))}</h2>${key !== them ? `<span class="muted" style="font-size:13px">conseils de base ${esc(nomCourt(D.bySlug[key]))}</span>` : ''}</div>
      <div class="muplan">
        <div class="card mp-them"><h3>${icon('info')}Ce qu'ils vont faire</h3><p>${esc(vs.plan)}</p><div class="danger"><b>${icon('clock')}La menace</b><p>${esc(vs.menace)}</p></div>${theirBo ? `<p class="muted" style="margin:10px 0 0;font-size:13.5px">Ouverture fréquente : <a href="#/bo/${them}">${esc(theirBo.nom)}</a></p>` : ''}</div>
        <div class="card mp-do"><h3>${icon('check')}À faire</h3><p class="big">${esc(vs.jouer)}</p><p><b>Quoi produire :</b> ${esc(vs.quoi)}</p><p><b>Comment :</b> ${esc(vs.comment)}</p>${vNote ? `<p><b>Spécial ${esc(nomCourt(t))} :</b> ${esc(vNote)}</p>` : ''}</div>
        <div class="card mp-dont"><h3>${icon('x')}À éviter</h3><p class="big">${esc(vs.eviter)}</p>${tf ? `<p class="muted" style="font-size:13.5px;margin-bottom:4px">Ce qu'ils font de mieux :</p><ul class="mul">${li(tf.forces.slice(0, 3))}</ul>` : ''}</div>
      </div>` : ''}
    <div class="muboth">
      ${tf ? `<div class="card"><h3>${icon('target')}Leurs failles à exploiter</h3><ul class="mul ok">${li(tf.faiblesses.slice(0, 3))}</ul></div>` : ''}
      ${tf ? `<div class="card"><h3>${icon('helmet')}Leurs unités clés</h3><ul class="mul">${tf.unites.slice(0, 4).map(u => `<li><b>${esc(u.nom)}</b><span>${esc(u.role)}</span></li>`).join('')}</ul></div>` : ''}
      ${bo ? `<a class="card mubo" href="#/bo/${me}" data-scroll="bo-${bo.id}"><h3>${icon('bo')}Ton build conseillé</h3><b>${esc(bo.nom)}</b><p>${esc(bo.objectif)}</p><span class="btn sm">Voir le build →</span></a>` : (me ? '' : `<div class="card"><h3>${icon('bo')}Ton build conseillé</h3><p class="muted">Choisis ta civ en haut pour un build adapté à ce matchup.</p></div>`)}
    </div>
    <div class="muother"><a class="gcard" href="#/civ/${them}"><div class="gc" style="background-image:url(${cover(them)})">${badge(t, 'gf')}</div><div class="gb"><b>Fiche ${esc(nomCourt(t))}</b><p>${esc(t.style)}</p></div></a></div>`;
  }
  const mine = me && D.fiches[me];
  const tiles = Object.entries(M.civs).map(([s, v]) => { const c = D.bySlug[s]; const r = muRow(me, s); return { s, v, c, r }; });
  if (mine) tiles.sort((a, b) => '+=-'.indexOf(a.r?.eval ?? '=') - '+=-'.indexOf(b.r?.eval ?? '='));
  return `<h1 style="font-size:34px">Matchups</h1>
  <p class="lead">« ${esc(M.citation)} » Choisis ta civ et celle d'en face.</p>
  <div class="card picker" style="margin-top:16px">
    <label>Je joue<select data-mu="me">${opt(me, 'Ma civ…')}</select></label>
    <div class="vs">VS</div>
    <label>Contre<select data-mu="them">${opt(them, 'Adversaire…')}</select></label>
  </div>
  ${res}
  ${!them ? `<div class="sec-title"><h2>${hic("bo")}${mine ? `${esc(nomCourt(D.bySlug[me]))} contre chaque civ` : 'Résumé express'}</h2><span class="muted" style="font-size:13px">clique sur une civ pour le plan complet</span></div>
  ${mine ? '' : `<p class="muted" style="margin:-6px 0 12px;font-size:14px">Choisis ta civ en haut pour voir, sur chaque carte, si le matchup est favorable, équilibré ou difficile pour toi.</p>`}
  <div class="mulegend"><span class="dd-k do">${icon('check')}Joue</span> ce qui marche contre eux <span class="dd-k dont">${icon('x')}Évite</span> le piège à ne pas faire${mine ? ' · <span class="verd p sm">Favorable</span><span class="verd e sm">Équilibré</span><span class="verd m sm">Difficile</span> pour toi' : ''}</div>
  <div class="mutiles">${tiles.map(({ s, v, c, r }) => `<a class="mut" href="#/matchups/${me || '_'}/${s}"><div class="mc-c" style="background-image:url(${cover(s)})">${badge(c, 'gf')}${r ? `<span class="verd ${MUV[r.eval][0]} sm on">${MUV[r.eval][1]}</span>` : ''}</div><div class="mc-b"><b>${esc(c.nom)}</b>${doDont(v.jouer, v.eviter, 'sm')}</div></a>`).join('')}</div>
  <div class="sec-title"><h2>${hic("compass")}Les 6 règles qui valent contre tout le monde</h2></div><ol class="rules">${M.regles.map(r => `<li>${r}</li>`).join('')}</ol>` : ''}`;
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

/* ---------- mes civs (1 à 3) ---------- */
const FAV_MAX = 3;
function favs() {
  const m = store.get('maCiv');
  let f = store.get('favs');
  if (!Array.isArray(f)) f = m ? [m] : [];
  f = f.filter(s => D.bySlug[s]);
  if (m && D.bySlug[m] && f[0] !== m) f = [m, ...f.filter(s => s !== m)];
  return f.slice(0, FAV_MAX);
}
function setFavs(f) {
  f = [...new Set(f)].filter(s => D.bySlug[s]).slice(0, FAV_MAX);
  store.set('favs', f); store.set('maCiv', f[0] || null);
}
function toggleFav(slug) {
  const f = favs();
  if (f.includes(slug)) { setFavs(f.filter(s => s !== slug)); return true; }
  if (f.length >= FAV_MAX) { toast(`${FAV_MAX} civs maximum : retires-en une d'abord (Mon profil).`); return false; }
  setFavs([...f, slug]); return true;
}
function toast(msg) {
  $('[data-toast]')?.remove();
  const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
  t.dataset.toast = ''; document.body.append(t); setTimeout(() => t.remove(), 3200);
}
/* sélecteur de favoris : clic = ajoute ou retire */
function favPicker() {
  const f = favs();
  const grp = t => D.civs.filter(c => c.type === t).map(c => `<button class="fp ${f.includes(c.slug) ? 'on' : ''}" data-fav="${c.slug}" title="${esc(c.nom)}">${badge(c, 'fpf')}<span>${esc(nomCourt(c))}</span></button>`).join('');
  return `<div class="fpick"><small>Civilisations principales</small><div class="fpg">${grp('principale')}</div><small>Variantes</small><div class="fpg">${grp('variante')}</div></div>`;
}

/* ---------- compte AoE4 World ---------- */
const A4W = 'https://aoe4world.com/api/v0';
const A4W_CIV = { french: 'francais', english: 'anglais', holy_roman_empire: 'saint-empire', rus: 'rus', byzantines: 'byzantins', chinese: 'chinois', japanese: 'japonais', mongols: 'mongols', delhi_sultanate: 'delhi', abbasid_dynasty: 'abbassides', ottomans: 'ottomans', malians: 'maliens', vikings: 'vikings', scots: 'ecossais', sengoku_daimyo: 'sengoku', zhu_xis_legacy: 'zhu-xi', jin_dynasty: 'jin', golden_horde: 'horde-or', tughlaq_dynasty: 'tughluq', ayyubids: 'ayyubides', order_of_the_dragon: 'ordre-dragon', jeanne_darc: 'jeanne', knights_templar: 'templiers', macedonian_dynasty: 'macedonienne', house_of_lancaster: 'lancastre' };
const MODES = [['rm_solo', 'Classé 1v1'], ['rm_team', 'Classé en équipe'], ['qm_1v1', 'Partie rapide 1v1']];
const RANKS = { bronze: 'Bronze', silver: 'Argent', gold: 'Or', platinum: 'Platine', diamond: 'Diamant', conqueror: 'Conquérant' };
const rankFr = r => { if (!r || r === 'unranked') return 'Non classé'; const [n, k] = r.split('_'); return (RANKS[n] || n) + (k ? ' ' + 'I'.repeat(+k) : ''); };
const pct = x => (x == null ? '–' : Math.round(x) + ' %');
const civA = s => D.bySlug[A4W_CIV[s]];
async function a4w(path) {
  const r = await fetch(A4W + path);
  if (!r.ok) throw new Error('AoE4 World : ' + r.status);
  return r.json();
}
function playerSearchBox() {
  return `<form class="psearch" data-psearch><input name="q" type="search" placeholder="Ton pseudo en jeu (Steam ou Xbox)" autocomplete="off" required minlength="3" aria-label="Pseudo en jeu"><button class="btn primary" type="submit">Chercher</button></form>
  <div data-presults></div>
  <p class="muted fine">Les données viennent de l'API publique d'AoE4 World (parties classées et rapides). Rien n'est envoyé ailleurs : ton choix reste dans ce navigateur.</p>`;
}
async function runSearch(q) {
  const box = $('[data-presults]'); if (!box) return;
  box.innerHTML = '<p class="muted">Recherche…</p>';
  try {
    const d = await a4w('/players/search?query=' + encodeURIComponent(q));
    const ps = (d.players || []).slice(0, 8);
    box.innerHTML = ps.length ? `<div class="plist">${ps.map(p => {
      const m = p.leaderboards?.rm_solo || p.modes?.rm_solo || p.leaderboards?.qm_1v1 || {};
      return `<button class="prow" data-link-player="${p.profile_id}">${p.avatars?.small ? `<img src="${esc(p.avatars.small)}" alt="" loading="lazy">` : '<span class="pav"></span>'}
        <b>${esc(p.name)}</b><span class="muted">${p.country ? esc(p.country.toUpperCase()) + ' · ' : ''}${m.rating ? m.rating + ' pts · ' + rankFr(m.rank_level) : 'Pas de classement 1v1'}</span><em>C'est moi</em></button>`; }).join('')}</div>`
      : '<p class="muted">Aucun joueur trouvé. Essaie le pseudo exact affiché en jeu.</p>';
  } catch (e) { box.innerHTML = `<p class="muted">Impossible de joindre AoE4 World (${esc(e.message)}).</p>`; }
}
async function loadPlayer() {
  const box = $('[data-player]'); const pl = store.get('joueur'); if (!box || !pl) return;
  try {
    const [p, g] = await Promise.all([a4w('/players/' + pl.id), a4w(`/players/${pl.id}/games?limit=50`).catch(() => ({ games: [] }))]);
    store.set('joueur', { id: p.profile_id, name: p.name });
    const modes = MODES.map(([k, l]) => [k, l, p.modes?.[k]]).filter(x => x[2]?.games_count);
    const f = favs();
    /* stats calculées sur les dernières parties (toutes files confondues) */
    const GS = (g.games || []).map(gm => {
      const all = gm.teams.flat().map(x => x.player || x);
      const me = all.find(x => x.profile_id === p.profile_id); if (!me) return null;
      const myTeam = gm.teams.find(t => t.some(x => (x.player || x).profile_id === p.profile_id)) || [];
      const opp = all.filter(x => !myTeam.some(y => (y.player || y).profile_id === x.profile_id));
      return { gm, me, opp, mc: civA(me.civilization), oc: civA(opp[0]?.civilization), win: me.result === 'win', solo: gm.teams.length === 2 && myTeam.length === 1 };
    }).filter(Boolean);
    const agg = key => { const m = {}; GS.forEach(x => { const c = x[key]; if (!c || (key === 'oc' && !x.solo)) return; (m[c.slug] ||= { c, n: 0, w: 0 }).n++; if (x.win) m[c.slug].w++; }); return Object.values(m).map(x => ({ ...x, wr: x.w / x.n * 100 })); };
    const cv = agg('mc').sort((a, b) => b.n - a.n).slice(0, 6);
    const maxG = Math.max(1, ...cv.map(x => x.n));
    const best = cv.filter(x => x.n >= 4).sort((a, b) => b.wr - a.wr)[0];
    const hard = agg('oc').filter(x => x.n >= 3 && x.wr < 50).sort((a, b) => a.wr - b.wr || b.n - a.n).slice(0, 3);
    const games = GS.slice(0, 6).map(({ gm, me, opp, mc, oc, win }) => {
      const mu = mc && oc ? `#/matchups/${mc.slug}/${oc.slug}` : '';
      return `<${mu ? `a href="${mu}"` : 'div'} class="gm ${win ? 'w' : me.result === 'loss' ? 'l' : ''}"><span class="res">${win ? 'Victoire' : me.result === 'loss' ? 'Défaite' : '–'}</span>
        <span class="vs2">${mc ? badge(mc, 'sm') : ''}<small>vs</small>${oc ? badge(oc, 'sm') : ''}<b>${esc(opp.map(o => o.name).join(', ') || '?')}</b></span>
        <span class="muted">${esc(gm.map || '')} · ${Math.round((gm.duration || 0) / 60)} min · ${gm.kind === 'rm_1v1' ? 'Classé' : gm.kind?.startsWith('qm') ? 'Rapide' : esc(gm.kind || '')}</span></${mu ? 'a' : 'div'}>`;
    }).join('');
    box.innerHTML = `<div class="phead">${p.avatars?.medium ? `<img src="${esc(p.avatars.medium)}" alt="">` : ''}<div><h3>${esc(p.name)}</h3>
      <span class="muted">${p.country ? esc(p.country.toUpperCase()) + ' · ' : ''}<a href="${esc(p.site_url || 'https://aoe4world.com/players/' + p.profile_id)}" target="_blank" rel="noopener">Profil AoE4 World ↗</a></span></div>
      <button class="btn sm" data-unlink>Changer de compte</button></div>
    <div class="pmodes">${modes.map(([k, l, m]) => `<div class="pm"><small>${l}</small><b>${m.rating ? m.rating + ' pts' : '–'}</b>${m.rank_level && m.rank_level !== 'unranked' ? `<span>${rankFr(m.rank_level)}${m.rank ? ' · ' + m.rank + 'e' : ''}</span>` : ''}
      <span class="muted">${m.games_count || 0} parties · ${pct(m.win_rate)} de victoires${m.streak ? ` · série ${m.streak > 0 ? '+' : ''}${m.streak}` : ''}</span></div>`).join('') || '<p class="muted">Aucune partie classée ou rapide cette saison.</p>'}</div>
    ${cv.length ? `<h4 class="ph4">Tes civs les plus jouées <span class="muted">(sur tes ${GS.length} dernières parties)</span></h4>
    <div class="pciv">${cv.map(x => { const c = x.c; const d = x.wr - 50;
      return `<div class="pc"><a href="#/civ/${c.slug}">${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b></a><span class="pbar"><i style="width:${x.n / maxG * 100}%"></i><em>${x.n} partie${x.n > 1 ? 's' : ''}</em></span>
      <span class="wv ${d >= 2 ? 'up' : d <= -2 ? 'dn' : ''}">${pct(x.wr)}</span>${f.includes(c.slug) ? `<span class="pill">${icon('check')}Dans mes civs</span>` : `<button class="btn sm" data-fav="${c.slug}">${icon('star')}Ajouter</button>`}</div>`; }).join('')}</div>
    ${best ? `<p class="tipline">${icon('bulb')}<span>Ta civ la plus efficace en ce moment : <b>${esc(nomCourt(best.c))}</b> (${pct(best.wr)} sur ${best.n} parties).</span></p>` : ''}` : ''}
    ${hard.length ? `<h4 class="ph4">Tes matchups les plus durs <span class="muted">(1v1, au moins 3 parties)</span></h4><div class="hardmu">${hard.map(x => `<a class="card" href="#/matchups/${(cv[0]?.c.slug) || '_'}/${x.c.slug}">${badge(x.c, 'sm')}<div><b>Contre ${esc(nomCourt(x.c))}</b><span class="wv dn">${x.w} victoire${x.w > 1 ? 's' : ''} sur ${x.n}</span></div><em>Voir le matchup →</em></a>`).join('')}</div>` : ''}
    ${games ? `<h4 class="ph4">Dernières parties <span class="muted">(clique pour ouvrir le matchup)</span></h4><div class="games">${games}</div>` : ''}`;
  } catch (e) {
    box.innerHTML = `<p class="muted">Impossible de charger ton compte (${esc(e.message)}). <button class="btn sm" data-unlink>Changer de compte</button></p>`;
  }
}

function viewProfil() {
  const f = favs();
  const pl = store.get('joueur');
  const qz = store.get('quiz');
  const slot = (s, i) => {
    const c = D.bySlug[s];
    return `<div class="favc"><a class="fc-top" href="#/civ/${c.slug}" style="background-image:url(${cover(c.slug)})">${badge(c, 'gf')}${i === 0 ? '<span class="dot">Principale</span>' : ''}</a>
      <div class="fc-b"><b>${esc(c.nom)}</b><p>${esc(c.retenir || c.style)}</p>
      <div class="fc-a"><a class="btn sm" href="#/bo/${c.slug}">${icon('bo')}Build orders</a><a class="btn sm" href="#/matchups/${c.slug}">${icon('vs')}Matchups</a></div>
      <div class="fc-a sub">${i ? `<button class="lnk" data-fav-main="${c.slug}">${icon('star')}Mettre en principale</button>` : ''}<button class="lnk" data-fav="${c.slug}">${icon('x')}Retirer</button></div></div></div>`;
  };
  return `<div class="profhead"><h1 style="font-size:34px">Mon profil</h1><p class="lead">Tes civs préférées, ton compte en jeu et le quiz pour savoir quelle civ est faite pour toi. Tout reste enregistré dans ce navigateur.</p></div>
  <div class="sec-title"><h2>Mes civs <span class="muted" style="font-size:14px;font-weight:500">${f.length}/${FAV_MAX}</span></h2><span class="muted hidem" style="font-size:13px">La principale sert par défaut dans les build orders et les matchups</span></div>
  <div class="favs">${f.map(slot).join('')}${f.length < FAV_MAX ? `<div class="favc add"><div>${icon('star')}<b>${f.length ? 'Ajoute une autre civ' : 'Choisis ta première civ'}</b><span>Clique sur un drapeau ci-dessous (${FAV_MAX} max).</span></div></div>` : ''}</div>
  <details class="chg" ${f.length ? '' : 'open'}><summary>${f.length < FAV_MAX ? 'Ajouter ou retirer une civ' : 'Modifier mes civs'}</summary>${favPicker()}</details>

  <div class="sec-title"><h2>${icon('quiz', 'h-ic')}Quelle civ est faite pour toi ?</h2></div>
  <a class="card qzcta" href="#/quiz"><div><b>${qz ? 'Refaire le quiz' : 'Fais le quiz'}</b><span>8 questions sur ta façon de jouer, une minute chrono.</span>
    ${qz?.top ? `<span class="qzlast">Ton dernier résultat : ${qz.top.map(s => D.bySlug[s] ? badge(D.bySlug[s], 'sm') + esc(nomCourt(D.bySlug[s])) : '').join(' · ')}</span>` : ''}</div>${icon('play')}</a>

  <div class="sec-title"><h2>${icon('user', 'h-ic')}Mon compte en jeu</h2><a href="https://aoe4world.com" target="_blank" rel="noopener">AoE4 World ↗</a></div>
  <div class="card pcard" data-player>${pl ? '<p class="muted">Chargement du compte…</p>' : `<p style="margin:0 0 10px">Lie ton compte pour voir ton classement, tes civs les plus jouées et tes dernières parties, comme sur AoE4 World.</p>${playerSearchBox()}`}</div>`;
}

/* ---------- quiz ---------- */
const QZ = [
  { q: 'Les 5 premières minutes idéales ?', r: [['Je cours chez lui et je casse tout', { a: 3 }], ['Je fais tourner mon économie au max', { e: 3 }], ['Je me mets à l\'abri derrière des murs', { d: 3 }], ['Je file vers l\'Âge III', { l: 2, e: 1 }]] },
  { q: 'Ton unité de cœur ?', r: [['Les chevaliers qui chargent', { c: 3 }], ['L\'infanterie lourde qui ne recule pas', { i: 3 }], ['Les archers bien rangés', { t: 3 }], ['Un éléphant, un chameau, un truc qu\'on ne voit nulle part', { o: 3 }]] },
  { q: 'La macro (villageois, maisons, technos), pour toi c\'est…', r: [['Une corvée : je veux que ça tourne tout seul', { s: 3 }], ['Ça va, si ce n\'est pas trop chargé', { s: 1 }], ['Le cœur du jeu, j\'adore jongler', { x: 3 }]] },
  { q: 'Ta partie parfaite dure…', r: [['15 minutes, il a quitté', { a: 2, c: 1 }], ['25 minutes, bien disputée', { e: 1, i: 1 }], ['45 minutes, trébuchets et Âge IV', { l: 3 }]] },
  { q: 'Ça tourne mal, tu fais quoi ?', r: [['Je contre-attaque chez lui', { a: 2, c: 1 }], ['Je m\'enterre et je tiens', { d: 3 }], ['Je relance l\'éco et le commerce', { e: 1, m: 2 }], ['Je prie (littéralement)', { r: 3 }]] },
  { q: 'Ton mot d\'ordre ?', r: [['Pillage', { a: 2, o: 1 }], ['Or et commerce', { m: 3 }], ['Foi et reliques', { r: 3 }], ['Honneur et discipline', { i: 2, d: 1 }]] },
  { q: 'Plutôt classique ou original ?', r: [['Classique : une civ solide, sans surprise', { o: -2, s: 1 }], ['Un peu des deux', {}], ['Original : des mécaniques qu\'on ne voit nulle part', { o: 3 }]] },
  { q: 'Quelle région du monde te parle ?', r: [['L\'Europe', { reg: 'Europe' }], ['L\'Asie', { reg: 'Asie' }], ['L\'Afrique et le Moyen-Orient', { reg: 'MO' }], ['Peu importe', {}]] }
];
/* profils des civs (0 à 3) : a attaque, e éco, d défense, c cavalerie, i infanterie, t tir, l fin de partie, o originalité, r religion, m commerce */
const CTR = {
  francais: 'a2e2d1c3i1t1l1o0r0m2', anglais: 'a1e2d3c0i1t3l1o0r0m0', 'saint-empire': 'a1e1d2c0i3t0l2o1r3m0', rus: 'a2e2d1c3i0t2l1o1r2m1', byzantins: 'a1e2d2c2i2t1l2o3r1m2',
  chinois: 'a0e3d2c0i1t2l3o2r0m1', japonais: 'a1e2d2c1i3t1l2o1r1m0', mongols: 'a3e1d0c3i0t2l1o3r0m2', delhi: 'a1e1d2c0i1t0l3o2r3m0', abbassides: 'a1e2d2c2i1t1l2o1r1m1',
  ottomans: 'a2e1d1c2i2t2l3o1r0m1', maliens: 'a2e2d1c1i2t2l1o3r0m3', vikings: 'a3e2d0c0i3t0l0o2r0m0', ecossais: 'a1e1d3c0i2t1l1o2r0m0', sengoku: 'a1e2d2c2i2t2l2o2r1m0',
  'zhu-xi': 'a1e3d2c0i2t2l3o2r0m1', jin: 'a2e2d1c3i0t1l2o3r0m0', 'horde-or': 'a3e1d0c3i0t1l1o3r0m0', tughluq: 'a2e1d2c1i0t0l2o3r0m0', ayyubides: 'a1e2d1c2i1t1l2o2r0m1',
  'ordre-dragon': 'a1e1d1c1i3t1l3o2r1m0', jeanne: 'a2e1d1c3i1t1l2o2r1m1', templiers: 'a2e1d2c3i1t0l2o2r2m1', macedonienne: 'a1e2d2c1i3t1l2o2r0m2', lancastre: 'a1e2d3c0i1t3l2o1r0m0'
};
const TRL = { a: 'l\'attaque tôt', e: 'l\'économie', d: 'la défense', c: 'la cavalerie', i: 'l\'infanterie', t: 'les tireurs', l: 'la fin de partie', o: 'les mécaniques originales', r: 'la religion', m: 'le commerce' };
const ctr = s => Object.fromEntries((CTR[s] || '').match(/[a-z]\d/g).map(x => [x[0], +x[1]]));
let quizState = null;
function quizScore(ans) {
  const w = {}; let reg = null;
  ans.forEach((ai, qi) => Object.entries(QZ[qi].r[ai][1]).forEach(([k, v]) => { if (k === 'reg') reg = v; else w[k] = (w[k] || 0) + v; }));
  const res = D.civs.filter(c => CTR[c.slug]).map(c => {
    const t = ctr(c.slug); let s = 0; const why = [];
    for (const k in TRL) { const v = (w[k] || 0) * (t[k] || 0); s += v; if ((w[k] || 0) > 0 && t[k] >= 2) why.push([v, k]); }
    s += (w.s || 0) * (3 - c.diff) * 2 + (w.x || 0) * (c.diff - 1) * 2;
    if (reg && (reg === c.origine || (reg === 'MO' && /Afrique|Moyen/.test(c.origine)))) s += 4;
    return { c, s, why: why.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => TRL[x[1]]) };
  }).sort((a, b) => b.s - a.s);
  const hi = res[0].s, lo = res[res.length - 1].s;
  res.forEach(r => r.p = Math.round(55 + 43 * (r.s - lo) / Math.max(1, hi - lo)));
  return { res, w };
}
function viewQuiz() {
  if (!quizState) quizState = { ans: [] };
  const n = quizState.ans.length;
  if (n < QZ.length) {
    const Q = QZ[n];
    return `<div class="quiz"><div class="qzprog"><i style="width:${n / QZ.length * 100}%"></i></div>
      <small class="muted">Question ${n + 1} sur ${QZ.length}</small><h1 class="qzq">${esc(Q.q)}</h1>
      <div class="qzr">${Q.r.map((r, i) => `<button class="qzb" data-qa="${i}"><span>${String.fromCharCode(65 + i)}</span>${esc(r[0])}</button>`).join('')}</div>
      ${n ? '<button class="lnk" data-qback>← Question précédente</button>' : ''}</div>`;
  }
  const { res, w } = quizScore(quizState.ans);
  const top = res.slice(0, 3);
  store.set('quiz', { top: top.map(r => r.c.slug), at: Date.now() });
  const f = favs();
  const exp = r => r.why.length ? `Elle colle à ton goût pour ${r.why.join(' et ')}${(w.s || 0) >= 3 && r.c.diff === 1 ? ', et elle est simple à prendre en main' : ''}.` : (r.c.retenir || r.c.style);
  return `<div class="quiz res"><small class="muted">Résultat du quiz</small><h1 class="qzq">La civ faite pour toi</h1>
    <div class="qzwin" style="background-image:url(${cover(top[0].c.slug)})"><div>${badge(top[0].c, 'lg')}<div><span class="qzp">${top[0].p} % de compatibilité</span><h2>${esc(top[0].c.nom)}</h2><p>${esc(exp(top[0]))}</p></div></div></div>
    <div class="qzalt">${top.slice(1).map(r => `<a class="card" href="#/civ/${r.c.slug}">${badge(r.c, 'sm')}<div><b>${esc(nomCourt(r.c))}</b> <span class="qzp sm">${r.p} %</span><p>${esc(exp(r))}</p></div></a>`).join('')}</div>
    <div class="qzact">${top.map(r => f.includes(r.c.slug) ? `<span class="pill">${icon('check')}${esc(nomCourt(r.c))} dans mes civs</span>` : `<button class="btn sm" data-fav="${r.c.slug}">${icon('star')}Ajouter ${esc(nomCourt(r.c))}</button>`).join('')}
      <a class="btn sm primary" href="#/bo/${top[0].c.slug}">${icon('bo')}Ses build orders</a><button class="btn sm" data-qreset>Refaire le quiz</button></div>
    <p class="muted fine">Pour le fun : le quiz croise tes réponses avec le profil de chaque civ (style, difficulté officielle, région). La méta du moment n'entre pas en compte.</p></div>`;
}

/* ---------- retour ---------- */
let navN = 0;
addEventListener('hashchange', () => navN++);
function parentOf() {
  const [r = '', a] = location.hash.replace(/^#\/?/, '').split('/');
  return r === 'civ' ? '#/civs' : r === 'quiz' ? '#/profil' : r === 'db' && a ? '#/db' : r === 'matchups' && a ? '#/matchups' : r === 'bo' && a ? (b && D.bySlug[a] ? '#/bo/' + a : '#/bo') : '#/';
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
    else if (r === 'bo') html = await viewBO(a, b);
    else if (r === 'matchups') { const me = a === '_' ? '' : (a || store.get('maCiv')); if (me) await fiche(me); if (b && D.bySlug[b]?.fiche) await fiche(b); html = viewMatchups(a, b); }
    else if (r === 'guide') html = await viewGuide();
    else if (r === 'db') html = await viewDB(a, b);
    else if (r === 'profil') html = viewProfil();
    else if (r === 'quiz') { if (a === 'nouveau') quizState = null; html = viewQuiz(); }
    else if (r === 'partie') { location.replace(`#/civ/${a}/bo`); return; }
    else html = viewNotFound();
  } catch (e) {
    console.error(e);
    html = `<h1>Oups</h1><p>Impossible de charger les données (${esc(e.message)}). Vérifie ta connexion et recharge.</p>`;
  }
  if (r !== '') html = html.includes('<div class="cover">') ? html.replace('<div class="cover">', '<div class="cover">' + backBtn)
    : html.includes('<div class="dbhead"') ? html.replace(/(<div class="dbhead"[^>]*>)/, '$1' + backBtn) : html.includes('<div class="hhero"') ? html.replace(/(<div class="hhero"[^>]*>)/, '$1' + backBtn) : `<div class="backbar">${backBtn}</div>` + html;
  view.innerHTML = html;
  const c = r === 'civ' && D.bySlug[a];
  document.title = c ? `${c.nom} · Codex AoE IV` : 'Codex AoE IV';
  const pending = sessionStorage.getItem('codex.scroll');
  if (pending && document.getElementById(pending)) { sessionStorage.removeItem('codex.scroll'); const el = document.getElementById(pending); if (el.tagName === 'DETAILS') { document.querySelectorAll('details.boacc[open]').forEach(d => d !== el && d.removeAttribute('open')); el.open = true; } el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else window.scrollTo(0, 0);
  if (r === 'profil') loadPlayer();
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
  const q = e.target.closest('[data-fav],[data-fav-main],[data-qa],[data-qback],[data-qreset],[data-link-player],[data-unlink]');
  if (q) {
    const ds = q.dataset;
    if (ds.fav) { toggleFav(ds.fav) && route(); }
    else if (ds.favMain) { setFavs([ds.favMain, ...favs().filter(s => s !== ds.favMain)]); route(); }
    else if (ds.qa) { quizState.ans.push(+ds.qa); rerender(); }
    else if (ds.qback !== undefined) { quizState.ans.pop(); rerender(); }
    else if (ds.qreset !== undefined) { quizState = null; rerender(); }
    else if (ds.linkPlayer) { store.set('joueur', { id: +ds.linkPlayer }); route(); }
    else if (ds.unlink !== undefined) { store.set('joueur', null); route(); }
    return;
  }
  const g = e.target.closest('[data-goto]');
  if (g) { document.getElementById(g.dataset.goto)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const t = e.target.closest('[data-set-mine],[data-filter],[data-theme-toggle],[data-scroll],[data-back]');
  if (!t) return;
  if (t.dataset.back !== undefined) { goBack(); return; }
  if (t.dataset.setMine !== undefined) { const s = t.dataset.setMine; setFavs(s ? [s, ...favs().filter(x => x !== s)] : favs().slice(1)); route(); }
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
document.addEventListener('submit', e => {
  if (!e.target.matches('[data-psearch]')) return;
  e.preventDefault(); runSearch(e.target.q.value.trim());
});
function rerender() { $('#view').innerHTML = `<div class="backbar">${backBtn}</div>` + viewQuiz(); window.scrollTo(0, 0); }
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
    const [civs, mu, gd, meta] = await Promise.all([getJSON('data/civs.json'), getJSON('data/matchups.json'), getJSON('data/guides.json'), getJSON('data/meta.json').catch(() => null)]);
    D.civs = civs.civs; D.liens = civs.liens; D.dlcs = civs.dlcs; D.matchups = mu; D.guides = gd; D.meta = meta;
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
