/* Codex AoE IV — Rendu du contenu rédigé : mécaniques, Markdown simplifié, page Histoire.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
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
  /* comparaison sur les mots racines : « Samouraïs hatamoto » = « Samouraï hatamoto » */
  const k = t => stemT(t).trim();
  const STOP = new Set(['de', 'du', 'des', 'et', 'la', 'le', 'les', 'aux', 'sur', 'par', 'pour']);
  const mots = t => k(t).split(' ').filter(w => w.length >= 4 && !STOP.has(w));
  /* deux titres parlent de la même mécanique s'ils partagent un mot significatif (5 premières lettres),
     hors mots communs à plusieurs titres de la fiche (« dynastie », « économie ») */
  const freq = {};
  items.forEach(y => new Set(mots(y.t || '').map(w => w.slice(0, 5))).forEach(w => freq[w] = (freq[w] || 0) + 1));
  const units = (f.unites || []).map(u => k(u.nom));
  const proche = (a, b) => mots(a).some(w => (freq[w.slice(0, 5)] || 0) < 2 && mots(b).some(v => v.slice(0, 5) === w.slice(0, 5)));
  const seen = t => units.some(u => u.includes(k(t))) || items.some(y => y.t && (k(y.t).includes(k(t)) || k(t).includes(k(y.t)) || proche(t, y.t)));
  if (db) officielItems(db).filter(x => x.t && !/bonus de civilisation/i.test(x.t)).forEach(x => { if (!seen(x.t)) items.push(x); });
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
/* reperes : contenu de la carte « Repères » (par défaut, la période et l'origine de la civ) */
function mdHist(src, c, reperes) {
  const L = src.replace(/\r/g, '').split('\n');
  const secs = []; let cur = null;
  for (const l of L) {
    if (l.startsWith('## ')) { cur = { t: l.slice(3).trim(), lines: [] }; secs.push(cur); }
    else { if (!cur) { cur = { t: '', lines: [] }; secs.push(cur); } cur.lines.push(l); }
  }
  /* sections toutes prêtes autour du récit : voir js/histoire.js */
  secs.unshift(...(c.avant || [])); secs.push(...(c.apres || []));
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
  const toc = []; let n = 0, firstP = !c.avant;
  const tete = (id, t) => `<section class="hsec" id="${id}"><div class="hs-h"><span class="hn">${String(n).padStart(2, '0')}</span><h2>${inline(t)}</h2></div>`;
  const body = secs.map(sec => {
    if (sec.html) { n++; toc.push(['h-' + n, sec.t]); return tete('h-' + n, sec.t) + sec.html + '</section>'; }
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
    return tete(id, sec.t) + html + '</section>';
  }).join('');
  const dates = (src.match(/\b(1[0-6]\d\d|[5-9]\d\d)\b/g) || []).map(Number);
  const per = (c.periode || '').split('-').map(Number);
  const lo = Math.min(per[0] || 9999, ...dates), hi = Math.max(per[1] || 0, ...dates);
  const marks = [...new Set(dates)].sort((a, b) => a - b);
  const boutons = () => toc.map(([id, t], i) => `<button data-goto="${id}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(t.replace(/\*\*/g, ''))}</button>`).join('');
  const pos = y => ((y - 500) / (1700 - 500) * 100).toFixed(2) + '%';
  return `<div class="hist">
    <div class="hmain">${c.avant ? `<details class="htocm"><summary>Sommaire</summary><div class="htoc">${boutons()}</div></details>` : ''}${body}</div>
    <aside class="haside">
      <div class="card"><h3>Repères</h3>
        ${reperes || `<dl><dt>Période dans le jeu</dt><dd>${esc(c.periode || '')}</dd><dt>Origine</dt><dd>${esc(c.origine || '')}</dd>${c.base ? `<dt>Variante de</dt><dd><a href="#/civ/${c.base}/histoire">${esc(D.bySlug[c.base]?.nom || '')}</a></dd>` : ''}</dl>
        <div class="hband" title="Dates citées dans le récit, sur l'échelle 500-1700"><span class="hb-r" style="left:${pos(lo)};width:calc(${pos(hi)} - ${pos(lo)})"></span>${marks.map(y => `<i style="left:${pos(y)}" title="${y}"></i>`).join('')}<small style="left:0">500</small><small style="left:50%">1100</small><small style="right:0">1700</small></div>`}
      </div>
      ${toc.length > 1 ? `<div class="card htoc"><h3>Sommaire</h3>${boutons()}</div>` : ''}
    </aside></div>`;
}
