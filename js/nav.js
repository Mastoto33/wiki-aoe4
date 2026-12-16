/* Codex AoE IV — Navigation et recherche.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- navigation : 5 piliers + Moi ---------- */
/* [clé, lien, icône, libellé] ; une section = [titre, page d'accueil du pilier, liens] */
const NAV = [
  [null, null, [['home', '', 'home', 'Accueil'], ['civs', 'civs', 'civs', 'Civilisations'], ['bo', 'bo', 'bo', 'Build orders']]],
  ['Apprendre', 'apprendre', [['guide', 'guide', 'guide', 'Bien jouer'], ['focus', 'savoir', 'book', 'Focus mécaniques'], ['gloss', 'savoir/glossaire', 'scroll', 'Glossaire']]],
  ['Encyclopédie', 'encyclopedie', [['db', 'db', 'db', 'Base de données'], ['lm', 'savoir/landmarks', 'castle', 'Landmarks'], ['chrono', 'savoir/chronologie', 'clock', 'Chronologie']]],
  ['Outils', 'outils', [['mu', 'matchups', 'vs', 'Préparer un matchup'], ['cmpu', 'comparer', 'scale', "Comparateur d'unités"], ['quiz', 'quiz', 'quiz', 'Quelle civ pour moi ?']]],
  ['Moi', null, [['moi', 'profil', 'user', 'Mon profil']]],
];
/* barre d'onglets mobile : les 5 usages principaux, le reste dans « Plus » */
const TABS = [['home', '', 'home', 'Accueil'], ['civs', 'civs', 'civs', 'Civs'], ['bo', 'bo', 'bo', 'Builds'], ['apprendre', 'apprendre', 'guide', 'Apprendre'], ['plus', 'plus', 'more', 'Plus']];
/* quelle entrée du menu correspond à la page affichée */
function navKey(r, a) {
  if (r === '') return 'home';
  if (r === 'civ' || r === 'civs') return 'civs';
  if (r === 'savoir') return a === 'glossaire' ? 'gloss' : a === 'landmarks' ? 'lm' : a === 'chronologie' ? 'chrono' : 'focus';
  if (r === 'matchups' || r === 'contres' || (r === 'comparer' && a === 'civs')) return 'mu';
  if (r === 'comparer') return 'cmpu';
  if (r === 'profil') return 'moi';
  return { bo: 'bo', guide: 'guide', db: 'db', e: 'db', quiz: 'quiz', apprendre: 'apprendre', encyclopedie: 'encyclopedie', outils: 'outils', plus: 'plus' }[r] || '';
}
const PILLAR = { home: 'home', civs: 'civs', bo: 'bo', guide: 'apprendre', focus: 'apprendre', gloss: 'apprendre', apprendre: 'apprendre' };
function renderNav(r, a) {
  const k = navKey(r, a);
  const link = ([key, href, ic, l]) => `<a href="#/${href}" class="${key === k ? 'on' : ''}"${key === k ? ' aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`;
  $('.side [data-nav]').innerHTML = NAV.map(([t, hub, items]) => `<div class="ngroup">${t ? (hub ? `<a class="nh ${k === hub ? 'on' : ''}" href="#/${hub}">${t}</a>` : `<span class="nh">${t}</span>`) : ''}${items.map(link).join('')}</div>`).join('');
  const tk = PILLAR[k] || 'plus';
  $('[data-tabs]').innerHTML = TABS.map(([key, href, ic, l]) => `<a href="#/${href}" class="${key === tk ? 'on' : ''}"${key === tk ? ' aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('');
  $('.tbme')?.classList.toggle('on', k === 'moi');
  const f = favs();
  $('[data-mine]').innerHTML = f.length ? `<h4>${f.length > 1 ? 'Mes civs' : 'Ma civ'}</h4>${f.map((s, i) => `<a class="mine" href="#/civ/${s}">${badge(D.bySlug[s], 'sm')}<b>${esc(nomCourt(D.bySlug[s]))}</b>${i ? '' : '<small>principale</small>'}</a>`).join('')}` : '';
}
function renderFoot() {
  $$('[data-foot]').forEach(el => el.innerHTML = `<h4>Ressources</h4>${D.liens.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nom)} ↗</a>`).join('')}
    <a href="#" data-theme-toggle>${curTheme() === 'dark' ? icon('sun', 'h-ic') + 'Thème clair' : icon('moon', 'h-ic') + 'Thème sombre'}</a>
    <p class="legal">Age of Empires IV © Microsoft Corporation. Codex AoE IV utilise des éléments du jeu selon les Game Content Usage Rules de Microsoft ; non affilié à Microsoft.</p>`);
}

/* ---------- recherche universelle ---------- */
/* index généré par tools/build_index.mjs : civs, unités, bâtiments, technos, landmarks, BO, glossaire, focus, pages */
const KIND = { civ: 'Civ', unite: 'Unité', batiment: 'Bâtiment', techno: 'Techno', landmark: 'Landmark', merveille: 'Merveille', bo: 'Build order', mot: 'Glossaire', focus: 'Focus', page: 'Page' };
const KIND_ORDER = ['civ', 'page', 'unite', 'landmark', 'merveille', 'bo', 'batiment', 'mot', 'focus', 'techno'];
const KIND_TITLE = { civ: 'Civilisations', page: 'Pages', unite: 'Unités', landmark: 'Landmarks', merveille: 'Merveilles', bo: 'Build orders', batiment: 'Bâtiments', mot: 'Glossaire', focus: 'Focus mécaniques', techno: 'Technologies' };
const SPRITE_COLS = 16; // tools/build_db.py : 16 icônes par ligne
let searchIndex = null;
function loadIndex() {
  return searchIndex ||= getJSON('data/index.json').then(d => d.e.map(e => ({ ...e, _n: norm(e.n), _a: norm(e.a || ''), _s: norm(e.s || '') })))
    .catch(e => { searchIndex = null; throw e; });
}
/* la civ à utiliser pour un objet présent chez plusieurs civs : ma civ si elle l'a, sinon la première */
function pickCiv(e) {
  const mine = favs();
  return (e.ic && (mine.map(s => e.ic.find(x => x[0] === s)).find(Boolean) || e.ic[0])) || null;
}
function hitUrl(e) {
  if (e.k === 'bo' && e.c?.[0] && e.sc?.startsWith('bo-')) return buildUrl(e.c[0], e.sc.slice(3));
  if (e.u) return e.u;
  const p = pickCiv(e); const T = { unite: 'unites', batiment: 'batiments', techno: 'technos' }[e.k];
  return eUrl(T, p[2], p[0]);
}
function hitIcon(e) {
  if (e.k === 'civ') return badge(D.bySlug[e.c[0]], 'sm');
  const p = pickCiv(e);
  if (p && p[1] >= 0) return `<span class="ico sm" style="background-image:url(img/db/${p[0]}.webp);background-size:${SPRITE_COLS * 30}px auto;background-position:-${(p[1] % SPRITE_COLS) * 30}px -${Math.floor(p[1] / SPRITE_COLS) * 30}px"></span>`;
  if (e.c?.length && D.bySlug[e.c[0]]) return badge(D.bySlug[e.c[0]], 'sm');
  return `<span class="mi">${icon({ page: 'compass', mot: 'scroll', focus: 'book' }[e.k] || 'bulb')}</span>`;
}
/* score : nom exact > début du nom > début d'un mot > contenu ; tous les mots de la requête doivent se trouver */
function searchScore(e, q, words) {
  const n = e._n;
  let s = n === q ? 100 : n.startsWith(q) ? 80 : (' ' + n).includes(' ' + q) ? 60 : n.includes(q) ? 45 : 0;
  if (!s) {
    const hay = ' ' + n + ' ' + e._a + ' ';
    if (words.every(w => hay.includes(' ' + w) || hay.includes(w))) s = 35;
    else if (words.every(w => (hay + e._s).includes(w))) s = 10;
    else return 0;
  }
  if (e.k === 'civ') s += 15; else if (e.k === 'page') s += 8;
  else if (e.k === 'unite' || e.k === 'landmark') s += 4;
  if (e.ic && favs().some(f => e.ic.some(x => x[0] === f))) s += 3;
  return s - Math.min(n.length, 40) / 20;
}
async function runQuery(raw) {
  const all = await loadIndex();
  const q = norm(raw.trim()); if (!q) return [];
  const words = q.split(/[\s'’-]+/).filter(Boolean);
  return all.map(e => [searchScore(e, q, words), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
const hitRow = (e, on) => `<a href="${esc(hitUrl(e))}"${e.sc && e.k !== 'bo' ? ` data-scroll="${esc(e.sc)}"` : ''} class="hit ${on ? 'on' : ''}">${hitIcon(e)}<span class="ht"><b>${esc(e.n)}</b><small>${esc((e.s || '').slice(0, 110))}</small></span><em class="hk">${KIND[e.k]}</em></a>`;
function setupSearch() {
  $$('[data-search]').forEach(box => {
    const input = $('input', box);
    let res = null, idx = 0, hits = [], seq = 0;
    const close = () => { res?.remove(); res = null; };
    const draw = async () => {
      const raw = input.value.trim(), my = ++seq;
      if (!raw) return close();
      let all;
      try { all = await runQuery(raw); } catch { all = null; }
      if (my !== seq) return;
      if (!res) { res = document.createElement('div'); res.className = 'results'; res.setAttribute('role', 'listbox'); box.append(res); }
      if (box.closest('.side')) { const r = input.getBoundingClientRect(); res.style.top = (r.bottom + 6) + 'px'; res.style.left = r.left + 'px'; }
      if (!all) { res.innerHTML = '<div class="muted" style="padding:8px">Recherche indisponible hors ligne pour le moment.</div>'; return; }
      hits = all.slice(0, 8);
      idx = Math.min(idx, Math.max(0, hits.length - 1));
      res.innerHTML = hits.length
        ? hits.map((e, i) => hitRow(e, i === idx)).join('') + `<a class="hit all" href="#/recherche/${encodeURIComponent(raw)}">Tous les résultats (${all.length}) →</a>`
        : `<div class="muted" style="padding:8px">Rien trouvé pour « ${esc(raw)} ».</div>`;
    };
    input.addEventListener('focus', () => loadIndex().catch(() => {}), { once: true });
    input.addEventListener('input', () => { idx = 0; draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { idx = Math.min(idx + 1, hits.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { idx = Math.max(idx - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && input.value.trim()) {
        const h = hits[idx];
        if (h) { if (h.sc && h.k !== 'bo') sessionStorage.setItem('codex.scroll', h.sc); location.hash = hitUrl(h); }
        else location.hash = '#/recherche/' + encodeURIComponent(input.value.trim());
        input.value = ''; close(); input.blur();
      }
      else if (e.key === 'Escape') { input.value = ''; close(); input.blur(); }
    });
    input.addEventListener('blur', () => setTimeout(close, 200));
    box.addEventListener('click', e => { if (e.target.closest('a')) { input.value = ''; close(); } });
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      const inp = $$('[data-search] input').find(i => i.offsetParent);
      if (inp) { e.preventDefault(); inp.focus(); }
    }
  });
}
/* page de résultats : #/recherche/<texte> */
async function viewRecherche(q = '') {
  const all = q ? await runQuery(q) : [];
  const by = {}; all.forEach(e => (by[e.k] ||= []).push(e));
  return `<h1 style="font-size:34px">Recherche</h1>
  <form class="psearch" data-qsearch style="margin-top:10px"><input name="q" type="search" value="${esc(q)}" placeholder="Une civ, une unité, un landmark, un build, un mot du jeu…" aria-label="Rechercher"><button class="btn primary" type="submit">Chercher</button></form>
  ${q ? `<p class="muted" style="margin:12px 0 0">${all.length ? `${all.length} résultat${all.length > 1 ? 's' : ''} pour « ${esc(q)} »` : `Rien trouvé pour « ${esc(q)} ». Essaie un nom plus court ou sans accent.`}</p>` : '<p class="muted">Cherche dans les 25 civs, toutes les unités, bâtiments et technologies, les landmarks, les build orders et le glossaire.</p>'}
  ${KIND_ORDER.filter(k => by[k]).map(k => `<div class="sec-title"><h2>${KIND_TITLE[k]}</h2><span class="muted" style="font-size:13px">${by[k].length}</span></div>
    <div class="hits">${by[k].slice(0, 30).map(e => hitRow(e)).join('')}${by[k].length > 30 ? `<p class="muted fine">… et ${by[k].length - 30} autres : précise ta recherche.</p>` : ''}</div>`).join('')}`;
}
