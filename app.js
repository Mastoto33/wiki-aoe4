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

const D = { civs: [], bySlug: {}, matchups: null, guides: null, fiches: {}, liens: [] };

async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(url + ' : ' + r.status);
  return r.json();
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
const stars = n => `<span class="stars" title="Difficulté officielle : ${n}/3">${'⭐'.repeat(n)}</span>`;
const civLink = slug => { const c = D.bySlug[slug]; return c ? `<a href="#/civ/${slug}">${esc(nomCourt(c))}</a>` : ''; };
const vils = (v, cls = '') => `<span class="vils ${cls}">${RES.map(([k, n], i) => `<span class="vil ${k}${v[i] ? '' : ' z'}" title="${n}"><i></i>${v[i]}</span>`).join('')}</span>`;
const legend = `<div class="legend">${RES.map(([k, n]) => `<span><i style="background:var(--${k === 'f' ? 'food' : k === 'w' ? 'wood' : k === 'g' ? 'goldr' : 'stone'})"></i>${n}</span>`).join('')}<span>· villageois par ressource</span></div>`;

function civCard(c) {
  const base = c.base ? D.bySlug[c.base] : null;
  return `<a class="card civcard" href="#/civ/${c.slug}">${badge(c)}<div>
    <b>${esc(c.nom)}</b><p>${esc(c.style)}</p>
    <div class="meta">${stars(c.diff)}${base ? `<span class="pill">Variante · ${esc(nomCourt(base))}</span>` : `<span class="pill" data-o="${esc(c.origine)}">${esc(c.origine)}</span>`}</div>
  </div>${c.fiche ? '<span class="dot" title="Fiche complète et build orders dans l\'app">Fiche complète</span>' : ''}</a>`;
}

/* ---------- navigation ---------- */
const NAV = [
  ['', 'home', 'Accueil'], ['civs', 'civs', 'Civilisations'], ['bo', 'bo', 'Build orders'], ['matchups', 'vs', 'Matchups'], ['guide', 'guide', 'Bien jouer']
];
function renderNav(route) {
  const html = NAV.map(([r, i, l]) => `<a href="#/${r}" class="${route === r || (r === 'civs' && route === 'civ') ? 'on' : ''}">${icon(i)}<span>${l}</span></a>`).join('');
  $$('[data-nav]').forEach(n => n.innerHTML = html);
  const mine = store.get('maCiv');
  const c = mine && D.bySlug[mine];
  $('[data-mine]').innerHTML = c ? `<h4>Ma civ</h4><a class="mine" href="#/civ/${c.slug}">${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b></a>` : '';
}
function renderFoot() {
  $('[data-foot]').innerHTML = `<h4>Ressources</h4>${D.liens.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nom)} ↗</a>`).join('')}
    <a href="#" data-theme-toggle>${curTheme() === 'dark' ? '☀️ Thème clair' : '🌙 Thème sombre'}</a>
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
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !$('#play').innerHTML) {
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
  <div class="flagstrip" aria-hidden="true">${D.civs.map(x => `<img src="img/flags/${x.slug}.png" alt="" loading="lazy">`).join('')}</div>
  <div class="hero">
    <div class="card">
      <h1>👑 Codex AoE IV</h1>
      <p class="lead">Ton wiki Notion en version compagnon : la fiche d'une civ en deux secondes, des build orders à suivre étape par étape pendant la partie, et quoi jouer contre qui.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <a class="btn primary" href="#/bo">${icon('play')}Lancer un build order</a>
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

  <div class="sec-title"><h2>🧭 Accès rapide</h2></div>
  <div class="quick">
    <a class="card" href="#/civs">${icon('civs')}<b>Civilisations</b><span>${D.civs.filter(x => x.type === 'principale').length} principales, ${D.civs.filter(x => x.type === 'variante').length} variantes</span></a>
    <a class="card" href="#/bo">${icon('bo')}<b>Build orders</b><span>Mode partie pas à pas</span></a>
    <a class="card" href="#/matchups">${icon('vs')}<b>Matchups</b><span>Ma civ contre la sienne</span></a>
    <a class="card" href="#/guide">${icon('guide')}<b>Bien jouer</b><span>Macro, timings, erreurs</span></a>
  </div>

  <div class="sec-title"><h2>📖 Fiches complètes</h2><a href="#/civs">Toutes les civs →</a></div>
  <div class="civgrid">${fiches.map(civCard).join('')}</div>`;
}

function viewCivs(params) {
  const f = Object.assign({ type: 'tout', origine: 'tout', diff: 0 }, store.get('filtres', {}), params);
  const list = D.civs.filter(c => (f.type === 'tout' || c.type === f.type) && (f.origine === 'tout' || c.origine === f.origine) && (!f.diff || c.diff === f.diff));
  const chip = (k, v, l) => `<button class="chip ${f[k] === v ? 'on' : ''}" data-filter="${k}" data-v="${v}">${l}</button>`;
  return `<h1 style="font-size:34px">👑 Civilisations</h1>
  <p class="lead">Les ${D.civs.length} civilisations du wiki. Les cartes marquées <span class="dot" style="position:static">Fiche complète</span> ont leur fiche complète et leurs build orders dans l'app ; les autres renvoient vers la page Notion.</p>
  <div class="filters">
    ${chip('type', 'tout', 'Toutes')}${chip('type', 'principale', 'Principales')}${chip('type', 'variante', 'Variantes')}
    <span style="width:1px;background:var(--line);margin:0 4px"></span>
    ${['tout', 'Europe', 'Asie', 'Moyen-Orient', 'Afrique'].map(o => chip('origine', o, o === 'tout' ? 'Toutes origines' : o)).join('')}
    <span style="width:1px;background:var(--line);margin:0 4px"></span>
    ${[0, 1, 2, 3].map(d => `<button class="chip ${f.diff === d ? 'on' : ''}" data-filter="diff" data-v="${d}">${d ? '⭐'.repeat(d) : 'Toute difficulté'}</button>`).join('')}
  </div>
  <div class="civgrid">${list.map(civCard).join('') || '<p class="muted">Aucune civ avec ces filtres.</p>'}</div>`;
}

async function viewCiv(slug, tab = 'apercu') {
  const c = D.bySlug[slug];
  if (!c) return viewNotFound();
  const f = await fiche(slug);
  const base = c.base ? D.bySlug[c.base] : null;
  const mine = store.get('maCiv') === slug;
  const tabs = f ? [['apercu', 'Aperçu'], ['bo', `Build orders (${f.bo.length})`], ['landmarks', 'Landmarks'], ['matchups', 'Matchups'], ['histoire', 'Histoire']] : [];
  if (f && !tabs.some(t => t[0] === tab)) tab = 'apercu';

  const head = `<div class="cover" aria-hidden="true"><i style="background-image:url(img/flags/${c.slug}.png)"></i></div><div class="civhead">${badge(c, 'lg')}<div>
      <h1>${esc(c.nom)}</h1>
      <div class="meta">${stars(c.diff)}<span class="pill" data-o="${esc(c.origine)}">${esc(c.origine)}</span><span class="pill">${esc(c.periode)}</span>${base ? `<a class="pill acc" href="#/civ/${base.slug}" style="text-decoration:none">Variante de ${esc(nomCourt(base))}</a>` : ''}</div>
    </div>
    <div class="acts">
      <button class="btn sm" data-set-mine="${mine ? '' : slug}">${icon('star')}${mine ? 'Ma civ ✓' : 'Définir comme ma civ'}</button>
      <a class="btn sm" href="${esc(c.notion)}" target="_blank" rel="noopener">${icon('ext')}Page Notion</a>
    </div></div>
    ${f?.citation ? `<p class="quote">« ${esc(f.citation)} »</p>` : ''}`;

  if (!f) return head + viewCivLight(c);

  const tabsHtml = `<nav class="tabs">${tabs.map(([k, l]) => `<a href="#/civ/${slug}${k === 'apercu' ? '' : '/' + k}" class="${tab === k ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
  const aside = `<aside class="aside">
    <div class="card"><h3>À retenir</h3><p style="margin:0">${esc(c.retenir || c.style)}</p></div>
    <div class="card"><h3>Landmarks conseillés</h3><ul class="list">${[2, 3, 4].map(a => { const l = f.landmarks.find(x => x.age === a && x.reco); return l ? `<li><span class="muted" style="font-size:12px">${AGE_SHORT[a]}</span><b>${esc(l.nom)}</b></li>` : ''; }).join('')}</ul></div>
    <div class="card"><h3>Matchups</h3><ul class="list">${f.matchups.map(m => `<li style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span style="color:var(--ink);font-size:14px">${esc(m.type)}</span><span class="ev ${EVAL[m.eval][0]}">${EVAL[m.eval][1]}</span></li>`).join('')}</ul></div>
    ${f.variantes.length ? `<div class="card"><h3>Variantes</h3><div class="exs">${f.variantes.map(civLink).join('')}</div></div>` : ''}
  </aside>`;

  let body = '';
  if (tab === 'apercu') {
    body = `<p class="lead" style="margin-top:0">${esc(f.intro)}</p>
      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h2 style="font-size:16px;margin-bottom:12px">🟢 Forces</h2><ul class="list">${f.forces.map(x => `<li class="fb"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></div>
        <div class="card"><h2 style="font-size:16px;margin-bottom:12px">🔴 Faiblesses</h2><ul class="list">${f.faiblesses.map(x => `<li class="fb bad"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></div>
      </div>
      <div class="sec-title"><h2>🕐 Stratégie par âge</h2></div>
      <div class="tw"><table><tr><th>Âge</th><th>Priorités</th><th>Focus</th></tr>${f.phases.map(p => `<tr><td><b>${AGE_SHORT[p.age]}</b></td><td>${esc(p.prio)}</td><td><span class="pill">${esc(p.focus)}</span></td></tr>`).join('')}</table></div>
      <div class="sec-title"><h2>🪖 Unités clés</h2></div>
      <div class="tw"><table><tr><th>Unité</th><th>Rôle</th><th>Particularité</th></tr>${f.unites.map(u => `<tr><td><b>${esc(u.nom)}</b></td><td>${esc(u.role)}</td><td class="muted">${esc(u.cap)}</td></tr>`).join('')}</table></div>
      <div class="sec-title"><h2>🎁 Bonus uniques</h2></div>
      <div class="grid g2">${f.bonus.map(b => `<div class="card tip"><b>${esc(b.t)}</b><div class="muted" style="font-size:14px;margin-top:4px">${esc(b.d)}</div></div>`).join('')}</div>
      <div class="sec-title"><h2>💡 Pro tips</h2></div>
      <div class="grid g2">${f.tips.map(t => `<div class="card tip"><b>${esc(t.t)}</b><div style="font-size:14px;margin-top:4px">${esc(t.d)}</div></div>`).join('')}</div>`;
  } else if (tab === 'bo') {
    body = `<p class="lead" style="margin-top:0">Lance le <b>mode partie</b> pour suivre un build étape par étape (flèches ou espace sur PC, gros boutons sur mobile).</p>
      <div class="grid g2" style="margin-top:14px">${f.bo.map(b => boCard(c, b)).join('')}</div>
      ${f.bo.map(b => boDetail(c, b)).join('')}`;
  } else if (tab === 'landmarks') {
    body = [2, 3, 4].map(a => `<div class="sec-title" style="${a === 2 ? 'margin-top:0' : ''}"><h2>${AGES[a]}</h2></div>
      <div class="grid g2">${f.landmarks.filter(l => l.age === a).map(l => `<div class="card" style="${l.reco ? 'border-color:var(--accent)' : ''}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3 style="font-size:16px">${esc(l.nom)}</h3>${l.reco ? '<span class="pill acc">Conseillé</span>' : l.tag ? `<span class="pill">${esc(l.tag)}</span>` : ''}</div>
        <p style="margin:8px 0;font-size:14px">${esc(l.effet)}</p><p class="muted" style="margin:0;font-size:13.5px">→ ${esc(l.conseil)}</p></div>`).join('')}</div>`).join('');
  } else if (tab === 'matchups') {
    body = `<p class="lead" style="margin-top:0">Tendances générales, sans pourcentage : les taux de victoire bougent à chaque patch (<a href="https://aoe4world.com/" target="_blank" rel="noopener">AoE4 World</a> pour les stats à jour).</p>
      <div class="tw" style="margin-top:14px"><table><tr><th>Adversaire</th><th>Éval</th><th>Comment jouer</th></tr>${f.matchups.map(m => `<tr><td><b>${esc(m.type)}</b><div class="exs" style="margin-top:6px">${m.ex.map(civLink).join('')}</div></td><td><span class="ev ${EVAL[m.eval][0]}">${EVAL[m.eval][1]}</span></td><td>${esc(m.comment)}</td></tr>`).join('')}</table></div>
      <p style="margin-top:16px"><a class="btn" href="#/matchups/${slug}">Préparer un matchup précis →</a></p>`;
  } else if (tab === 'histoire') {
    body = `<div class="card"><h2 class="display" style="font-size:20px;margin-bottom:10px">${esc(f.histoire.titre)}</h2><p style="margin:0;font-size:15.5px">${esc(f.histoire.resume)}</p></div>
      <div class="callout" style="margin-top:14px"><b>Le saviez-vous ?</b> ${esc(f.histoire.saviez)}</div>
      <p style="margin-top:16px">Le contexte historique complet, avec les sources, les monuments et la frise des âges, est sur la page Notion.</p>
      <a class="btn" href="${esc(c.notion)}" target="_blank" rel="noopener">${icon('ext')}Lire l'histoire complète sur Notion</a>`;
  }
  return head + tabsHtml + `<div class="layout"><div>${body}</div>${aside}</div>`;
}

function viewCivLight(c) {
  const vs = D.matchups.civs[c.slug] || D.matchups.civs[c.base];
  const vNote = D.matchups.variantes[c.slug];
  const kids = D.civs.filter(x => x.base === c.slug);
  return `<div class="layout" style="margin-top:22px"><div>
    <div class="card"><h2 style="font-size:16px;margin-bottom:8px">Style de jeu</h2><p style="margin:0">${esc(c.style)}</p></div>
    ${vs ? `<div class="sec-title"><h2>L'affronter</h2>${c.base ? `<span class="muted" style="font-size:13px">d'après la fiche ${esc(nomCourt(D.bySlug[c.base]))}</span>` : ''}</div>
      <div class="card"><dl class="kv">
        <dt>Son plan</dt><dd>${esc(vs.plan)}</dd><dt>La menace</dt><dd>${esc(vs.menace)}</dd>
        <dt>Quoi jouer</dt><dd>${esc(vs.quoi)}</dd><dt>Comment</dt><dd>${esc(vs.comment)}</dd>
        ${vNote ? `<dt>Spécificité</dt><dd><b>${esc(vNote)}</b></dd>` : ''}
      </dl></div>` : ''}
    <div class="callout" style="margin-top:18px">La fiche complète de cette civ (build orders pas à pas, landmarks, matchups) n'est pas encore dans l'app. Tout le contenu est sur la page Notion en attendant.</div>
  </div>
  <aside class="aside">
    <div class="card"><a class="btn primary" style="width:100%" href="${esc(c.notion)}" target="_blank" rel="noopener">${icon('ext')}Ouvrir la fiche Notion</a></div>
    ${kids.length ? `<div class="card"><h3>Variantes</h3><div class="exs">${kids.map(k => civLink(k.slug)).join('')}</div></div>` : ''}
    ${vs ? `<div class="card"><h3>En bref</h3><ul class="list"><li><span>À jouer</span><b>${esc(vs.jouer)}</b></li><li><span>À éviter</span><b>${esc(vs.eviter)}</b></li></ul></div>` : ''}
  </aside></div>`;
}

const lvl = n => `<span class="pill">${['', 'Débutant', 'Intermédiaire', 'Avancé'][n]}</span>`;
function boCard(c, b) {
  return `<div class="card bocard">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${badge(c, 'sm')}<span class="muted" style="font-size:13px">${esc(nomCourt(c))}</span>${lvl(b.niveau)}${b.detail ? '<span class="pill acc">Pas à pas</span>' : '<span class="pill">Plan de jeu</span>'}</div>
    <h3>${esc(b.nom)}</h3><p>${esc(b.objectif)}</p>
    <div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap">
      ${b.detail ? `<a class="btn primary sm" href="#/partie/${c.slug}/${b.id}">${icon('play')}Mode partie</a>` : ''}
      <a class="btn sm" href="#/civ/${c.slug}/bo" data-scroll="bo-${b.id}">Détail</a>
    </div></div>`;
}
function boDetail(c, b) {
  let html = `<div class="sec-title" id="bo-${b.id}"><h2>${esc(b.nom)}</h2>${b.detail ? `<a href="#/partie/${c.slug}/${b.id}">▶ Mode partie</a>` : ''}</div><p class="muted" style="margin:-4px 0 12px">${esc(b.objectif)}</p>`;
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

async function viewBO() {
  const withF = D.civs.filter(c => c.fiche);
  await Promise.all(withF.map(c => fiche(c.slug)));
  const mine = store.get('maCiv');
  withF.sort((a, b) => (b.slug === mine) - (a.slug === mine));
  return `<h1 style="font-size:34px">📘 Build orders</h1>
  <p class="lead">Les builds <b style="color:var(--accent)">pas à pas</b> se suivent en mode partie, avec la répartition des villageois à chaque étape. Les <b>plans de jeu</b> donnent la direction par âge.</p>
  <div class="callout" style="margin:16px 0">Version 1 : les étapes sont basées sur les plans de ton wiki et les ouvertures standard de la communauté. Les timings sont indicatifs (niveau débutant/intermédiaire) : à caler en jeu, puis on ajuste ensemble.</div>
  ${withF.map(c => `<div class="sec-title"><h2 style="display:flex;gap:10px;align-items:center">${badge(c, 'sm')}${esc(c.nom)}</h2><a href="#/civ/${c.slug}/bo">Voir le détail →</a></div>
    <div class="grid g3">${D.fiches[c.slug].bo.map(b => boCard(c, b)).join('')}</div>`).join('')}
  <p class="muted" style="margin-top:26px">Pour les autres civs, les build orders minute par minute sont sur <a href="https://jeandogaming.com/fr" target="_blank" rel="noopener">Jeando Gaming</a> et <a href="https://aoe4guides.com/" target="_blank" rel="noopener">AOE4 Guides</a>.</p>`;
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
      <div class="card"><a class="btn" style="width:100%" href="#/civ/${them}">Fiche ${esc(nomCourt(t))}</a></div>
    </aside></div>`;
  }
  return `<h1 style="font-size:34px">⚔️ Matchups</h1>
  <p class="lead">« ${esc(M.citation)} » Choisis ta civ et celle d'en face.</p>
  <div class="card picker" style="margin-top:16px">
    <label>Je joue<select data-mu="me">${opt(me, 'Ma civ…')}</select></label>
    <div class="vs">VS</div>
    <label>Contre<select data-mu="them">${opt(them, 'Adversaire…')}</select></label>
  </div>
  ${res}
  ${!them ? `<div class="sec-title"><h2>🧠 Les 6 règles qui valent contre tout le monde</h2></div><ol class="rules">${M.regles.map(r => `<li>${r}</li>`).join('')}</ol>
  <div class="sec-title"><h2>📋 Résumé express</h2></div>
  <div class="tw"><table><tr><th>Adversaire</th><th>À jouer</th><th>À éviter</th></tr>${Object.entries(M.civs).map(([s, v]) => `<tr><td>${civLink(s)}</td><td>${esc(v.jouer)}</td><td class="muted">${esc(v.eviter)}</td></tr>`).join('')}</table></div>` : ''}`;
}

function viewGuide() {
  const G = D.guides;
  return `<h1 style="font-size:34px">🧠 Bien jouer</h1>
  <p class="lead">Les fondamentaux pour progresser de débutant à intermédiaire. Pas besoin de micro de fou : la macro fait gagner la majorité des parties à ce niveau.</p>
  <div class="filters">${G.sections.map(s => `<a class="chip" href="#/guide" data-scroll="g-${s.id}" style="text-decoration:none">${esc(s.titre)}</a>`).join('')}</div>
  ${G.sections.map(s => `<div class="sec-title" id="g-${s.id}"><h2>${esc(s.titre)}</h2><span class="pill">${esc(s.niveau)}</span></div>
    ${s.intro ? `<p class="muted" style="margin:-4px 0 12px">${esc(s.intro)}</p>` : ''}
    ${s.points ? `<div class="grid g2">${s.points.map(p => `<div class="card tip"><b>${esc(p.t)}</b><div style="font-size:14px;margin-top:4px">${esc(p.d)}</div></div>`).join('')}</div>` : ''}
    ${s.tableau ? `<div class="tw"><table>${s.tableau.map((r, i) => `<tr>${r.map(x => i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}`).join('')}`;
}

const viewNotFound = () => `<h1>Page introuvable</h1><p><a href="#/">Retour à l'accueil</a></p>`;

/* ---------- mode partie ---------- */
const play = { b: null, c: null, i: 0, t0: 0, acc: 0, run: false, tick: null, lock: null };
function openPlay(slug, id) {
  const c = D.bySlug[slug], b = D.fiches[slug]?.bo.find(x => x.id === id);
  if (!c || !b?.detail) { location.hash = '#/bo'; return; }
  Object.assign(play, { b, c, i: 0, acc: 0, run: false });
  drawPlay();
  try { navigator.wakeLock?.request('screen').then(l => play.lock = l).catch(() => {}); } catch { /* pas de wake lock */ }
}
function closePlay() {
  clearInterval(play.tick); play.run = false;
  play.lock?.release?.(); play.lock = null;
  $('#play').innerHTML = '';
  document.body.style.overflow = '';
}
const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const elapsed = () => play.acc + (play.run ? Date.now() - play.t0 : 0);
function drawPlay() {
  const { b, c, i } = play, s = b.etapes[i], n = b.etapes.length;
  document.body.style.overflow = 'hidden';
  $('#play').innerHTML = `<div class="play" role="dialog" aria-label="Mode partie">
    <header>${badge(c, 'sm')}<h2>${esc(b.nom)}</h2>
      <button class="btn sm" data-p="timer">${play.run ? 'Pause' : elapsed() ? 'Reprendre' : 'Chrono'}</button>
      <span class="timer" data-p="clock">${fmt(elapsed())}</span>
      <button class="btn sm" data-p="close" aria-label="Fermer">${icon('x')}</button></header>
    <div class="body">
      <div class="now">
        <div class="k">${AGES[s.age]} · étape ${i + 1}/${n} · ${s.pop} pop${s.t ? ' · ' + esc(s.t) : ''}</div>
        <div class="txt">${esc(s.txt)}</div>
        ${vils(s.vils)}
        ${b.etapes[i + 1] ? `<div class="muted" style="font-size:15px"><b>Ensuite :</b> ${esc(b.etapes[i + 1].txt)}</div>` : `<div class="callout">${(b.conseils || []).map(esc).join('<br>')}</div>`}
      </div>
      <div class="next">${b.etapes.map((x, k) => `<div class="it ${k === i ? 'on' : k < i ? 'done' : ''}" data-go="${k}"><b>${x.pop}</b> · ${esc(x.txt.length > 90 ? x.txt.slice(0, 88) + '…' : x.txt)}</div>`).join('')}</div>
    </div>
    <footer>
      <button class="btn" data-p="prev" ${i ? '' : 'disabled'}>← Précédent</button>
      <div class="prog" aria-hidden="true"><i style="width:${((i + 1) / n) * 100}%"></i></div>
      <button class="btn primary" data-p="next">${i < n - 1 ? 'Suivant →' : 'Terminer'}</button>
    </footer>
    <div class="kbd" style="text-align:center;padding:0 0 8px">Espace / → : suivant · ← : précédent · C : chrono · Échap : quitter</div>
  </div>`;
}
function playAction(a) {
  const n = play.b.etapes.length;
  const back = () => { location.hash = `#/civ/${play.c.slug}/bo`; };
  if (a === 'next') { if (play.i < n - 1) play.i++; else return back(); }
  else if (a === 'prev') { if (play.i > 0) play.i--; }
  else if (a === 'close') return back();
  else if (a === 'timer') {
    if (play.run) { play.acc += Date.now() - play.t0; play.run = false; clearInterval(play.tick); }
    else { play.t0 = Date.now(); play.run = true; play.tick = setInterval(() => { const el = $('[data-p="clock"]'); if (el) el.textContent = fmt(elapsed()); }, 250); }
  }
  drawPlay();
}

/* ---------- routeur ---------- */
async function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const [r = '', a, b] = parts;
  if (r !== 'partie' && $('#play').innerHTML) closePlay();
  renderNav(r);
  const view = $('#view');
  let html;
  try {
    if (r === '') html = viewHome();
    else if (r === 'civs') html = viewCivs();
    else if (r === 'civ') html = await viewCiv(a, b);
    else if (r === 'bo') html = await viewBO();
    else if (r === 'matchups') { const me = a === '_' ? '' : (a || store.get('maCiv')); if (me) await fiche(me); html = viewMatchups(a, b); }
    else if (r === 'guide') html = viewGuide();
    else if (r === 'partie') { await fiche(a); if (!$('#view').innerHTML) view.innerHTML = await viewCiv(a, 'bo'); openPlay(a, b); return; }
    else html = viewNotFound();
  } catch (e) {
    console.error(e);
    html = `<h1>Oups</h1><p>Impossible de charger les données (${esc(e.message)}). Vérifie ta connexion et recharge.</p>`;
  }
  view.innerHTML = html;
  const c = r === 'civ' && D.bySlug[a];
  document.title = c ? `${c.nom} · Codex AoE IV` : 'Codex AoE IV';
  const pending = sessionStorage.getItem('codex.scroll');
  if (pending && document.getElementById(pending)) { sessionStorage.removeItem('codex.scroll'); document.getElementById(pending).scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else window.scrollTo(0, 0);
}

/* ---------- événements ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-set-mine],[data-filter],[data-p],[data-go],[data-theme-toggle],[data-scroll]');
  if (!t) return;
  if (t.dataset.setMine !== undefined) { store.set('maCiv', t.dataset.setMine || null); route(); }
  else if (t.dataset.filter) {
    const f = store.get('filtres', {}); const v = t.dataset.v;
    f[t.dataset.filter] = t.dataset.filter === 'diff' ? +v : v; store.set('filtres', f); route();
  }
  else if (t.dataset.p) playAction(t.dataset.p);
  else if (t.dataset.go) { play.i = +t.dataset.go; drawPlay(); }
  else if (t.dataset.themeToggle !== undefined) { e.preventDefault(); const th = curTheme() === 'dark' ? 'light' : 'dark'; store.set('theme', th); applyTheme(); renderFoot(); }
  else if (t.dataset.scroll) {
    const el = document.getElementById(t.dataset.scroll);
    if (el && location.hash === t.getAttribute('href')) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else sessionStorage.setItem('codex.scroll', t.dataset.scroll);
  }
});
document.addEventListener('change', e => {
  const s = e.target.closest('[data-mu]');
  if (!s) return;
  const me = $('[data-mu="me"]').value, them = $('[data-mu="them"]').value;
  location.hash = `#/matchups/${me || '_'}${them ? '/' + them : ''}`;
});
document.addEventListener('keydown', e => {
  if (!$('#play').innerHTML) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); playAction('next'); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); playAction('prev'); }
  else if (e.key === 'Escape') playAction('close');
  else if (e.key.toLowerCase() === 'c') playAction('timer');
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && $('#play').innerHTML && !play.lock) {
    try { navigator.wakeLock?.request('screen').then(l => play.lock = l).catch(() => {}); } catch { /* rien */ }
  }
});

const curTheme = () => store.get('theme', null) || 'light';
function applyTheme() { document.documentElement.dataset.theme = curTheme(); }

async function init() {
  applyTheme();
  try {
    const [civs, mu, gd] = await Promise.all([getJSON('data/civs.json'), getJSON('data/matchups.json'), getJSON('data/guides.json')]);
    D.civs = civs.civs; D.liens = civs.liens; D.matchups = mu; D.guides = gd;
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
