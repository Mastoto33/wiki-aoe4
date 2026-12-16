/* Codex AoE IV — Base de données : listes, fiche détaillée, infobulles.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- base de données ---------- */
const ICO = 44;
function ico(civ, i, cls = '') {
  const d = D.db[civ]; if (!d || i < 0) return `<span class="ico ${cls}"></span>`;
  const s = cls === 'lg' ? 72 : cls === 'sm' ? 30 : ICO, c = d.sprite.cols;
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
