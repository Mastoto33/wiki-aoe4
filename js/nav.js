/* Codex AoE IV — Navigation et recherche.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- navigation : 5 piliers + Moi ---------- */
/* [clé, lien, icône, libellé] ; une section = [titre, page d'accueil du pilier, liens] */
const NAV = [
  [null, null, [['home', '', 'home', 'Accueil'], ['civs', 'civs', 'civs', 'Civilisations']]],
  ['Préparer une partie', 'outils', [['bo', 'bo', 'bo', 'Build orders'], ['mu', 'matchups', 'vs', 'Préparer un matchup'], ['counter', 'contres', 'target', 'Contres & compositions'], ['cmpu', 'comparer', 'scale', "Comparateur d’unités"], ['cmpc', 'comparer/civs', 'civs', 'Comparer les civilisations']]],
  ['Apprendre', 'apprendre', [['guide', 'guide', 'guide', 'Bien jouer'], ['focus', 'savoir', 'book', 'Focus mécaniques']]],
  ['Encyclopédie', 'encyclopedie', [['db', 'db', 'db', 'Base de données'], ['lm', 'savoir/landmarks', 'castle', 'Landmarks'], ['chrono', 'savoir/chronologie', 'clock', 'Chronologie'], ['gloss', 'savoir/glossaire', 'scroll', 'Glossaire']]],
  ['Ma progression', null, [['moi', 'profil', 'user', 'Mes parties & mon profil'], ['quiz', 'quiz', 'quiz', 'Quelle civ pour moi ?']]],
];
/* barre d'onglets mobile : les 5 usages principaux, le reste dans « Plus » */
const TABS = [['home', '', 'home', 'Accueil'], ['civs', 'civs', 'civs', 'Civs'], ['outils', 'outils', 'bo', 'Préparer'], ['apprendre', 'apprendre', 'guide', 'Apprendre'], ['plus', 'plus', 'more', 'Plus']];
/* quelle entrée du menu correspond à la page affichée */
function navKey(r, a) {
  if (r === '') return 'home';
  if (r === 'civ' || r === 'civs') return 'civs';
  if (r === 'savoir') return a === 'glossaire' ? 'gloss' : a === 'landmarks' ? 'lm' : a === 'chronologie' ? 'chrono' : 'focus';
  if (r === 'matchups') return 'mu';
  if (r === 'contres') return 'counter';
  if (r === 'comparer' && a === 'civs') return 'cmpc';
  if (r === 'comparer') return 'cmpu';
  if (r === 'profil') return 'moi';
  return { bo: 'outils', mu: 'outils', counter: 'outils', cmpu: 'outils', cmpc: 'outils', outils: 'outils', guide: 'guide', db: 'db', e: 'db', quiz: 'quiz', apprendre: 'apprendre', encyclopedie: 'encyclopedie', outils: 'outils', plus: 'plus' }[r] || '';
}
const PILLAR = { home: 'home', civs: 'civs', bo: 'outils', mu: 'outils', counter: 'outils', cmpu: 'outils', cmpc: 'outils', outils: 'outils', guide: 'apprendre', focus: 'apprendre', apprendre: 'apprendre' };
function renderNav(r, a) {
  const J = jeuCourant(), k = J.key(r, a); // menu du jeu affiché (js/jeux.js)
  const link = ([key, href, ic, l]) => `<a href="#/${href}" class="${key === k ? 'on' : ''}"${key === k ? ' aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`;
  $('.side [data-nav]').innerHTML = jeuLien + J.nav().map(([t, hub, items]) => `<div class="ngroup">${t ? (hub ? `<a class="nh ${k === hub ? 'on' : ''}" href="#/${hub}">${t}</a>` : `<span class="nh">${t}</span>`) : ''}${items.map(link).join('')}</div>`).join('');
  const tk = r === 'recherche' ? '' : (J.pillar[k] || 'plus');
  $('[data-tabs]').innerHTML = J.tabs().map(([key, href, ic, l]) => `<a href="#/${href}" class="${key === tk ? 'on' : ''}"${key === tk ? ' aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('');
  $('.tbme')?.classList.toggle('on', k === 'moi');
  if (J !== JEUX.iv) { $('[data-mine]').innerHTML = aomMine(); return; }
  const f = favs();
  $('[data-mine]').innerHTML = f.length ? `<h4>${f.length > 1 ? 'Mes civs' : 'Ma civ'}</h4>${f.map((s, i) => `<a class="mine" href="#/civ/${s}">${badge(D.bySlug[s], 'sm')}<b>${esc(nomCourt(D.bySlug[s]))}</b>${i ? '' : '<small>principale</small>'}</a>`).join('')}` : '';
}
function renderFoot() {
  const J = jeuCourant();
  $$('[data-foot]').forEach(el => el.innerHTML = `<h4>Ressources</h4>${J.liens().map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nom)} ↗</a>`).join('')}
    <a href="#" data-theme-toggle>${curTheme() === 'dark' ? icon('sun', 'h-ic') + 'Thème clair' : icon('moon', 'h-ic') + 'Thème sombre'}</a>
    <p class="legal">${J.legal}</p>`);
}

/* ---------- recherche universelle ---------- */
/* index généré par tools/build_index.mjs : civs, unités, bâtiments, technos, landmarks, BO, glossaire, focus, pages */
const KIND = { civ: 'Civ', unite: 'Unité', batiment: 'Bâtiment', techno: 'Techno', landmark: 'Landmark', merveille: 'Merveille', bo: 'Build order', mot: 'Glossaire', focus: 'Focus', page: 'Page', dieu: 'Dieu majeur', mineur: 'Dieu mineur', pouvoir: 'Pouvoir' };
const KIND_ORDER = ['civ', 'dieu', 'mineur', 'page', 'pouvoir', 'unite', 'landmark', 'merveille', 'bo', 'batiment', 'mot', 'focus', 'techno'];
const KIND_TITLE = { civ: 'Civilisations', page: 'Pages', unite: 'Unités', landmark: 'Landmarks', merveille: 'Merveilles', bo: 'Build orders', batiment: 'Bâtiments', mot: 'Glossaire', focus: 'Focus mécaniques', techno: 'Technologies', dieu: 'Dieux majeurs', mineur: 'Dieux mineurs', pouvoir: 'Pouvoirs divins' };
const SPRITE_COLS = 16; // tools/build_db.py : 16 icônes par ligne
let searchIndex = null;
function loadIndex() {
  return searchIndex ||= getJSON('data/index.json').then(d => d.e.map(e => {
    // Compatibilité avec l’index statique déjà publié ; le générateur reprend les mêmes libellés.
    if (e.k === 'page' && e.u === '#/profil') e = {...e,n:'Ma progression',s:'Mes civs, statistiques, débrief des défaites et journal',a:'mon profil compte classement elo analyse parties defaites'};
    if (e.k === 'page' && e.u === '#/outils') e = {...e,n:'Préparer une partie',s:'Build orders, matchups, contres et comparateurs',a:'outils strategie preparation'};
    return {...e,_n:searchNorm(e.n),_a:searchNorm(e.a || ''),_s:searchNorm(e.s || ''),_tokens:searchNorm(e.n + ' ' + (e.a || '')).split(' ')};
  }))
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
  if (e.html) return e.html; // icône fournie par l'index du jeu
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
  if (e.k === 'civ' || e.k === 'dieu') s += 15; else if (e.k === 'page') s += 8;
  else if (e.k === 'unite' || e.k === 'landmark') s += 4;
  if (e.ic && favs().some(f => e.ic.some(x => x[0] === f))) s += 3;
  return s - Math.min(n.length, 40) / 20;
}
// Accents, ligatures, tirets et apostrophes sont équivalents dans la recherche.
const searchNorm = value => norm(value).replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, ' ').trim();
// Une faute simple (y compris une inversion de lettres), deux pour les mots longs.
function editDistance(a, b) {
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1] !== b[j-1]));
    if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
function typoScore(e, words) {
  let edits = 0;
  for (const w of words) {
    if (e._tokens.some(t => t.startsWith(w))) continue;
    if (w.length < 4 || w.length > 32) return 0;
    const max = w.length >= 8 ? 2 : 1;
    let best = max + 1;
    for (const t of e._tokens) if (Math.abs(t.length-w.length) <= max) best = Math.min(best, editDistance(w,t));
    if (best > max) return 0;
    edits += best;
  }
  return edits ? 27 - edits * 4 - Math.min(e._n.length,40)/20 : 0;
}
async function runQuery(raw) {
  const all = await jeuCourant().index();
  const q = searchNorm(raw).slice(0,120); if (!q) return [];
  const words = q.split(' ').filter(Boolean);
  return all.map(e => [searchScore(e, q, words) || typoScore(e, words), e]).filter(x => x[0] > 0).sort((a,b) => b[0]-a[0]).map(x => x[1]);
}
const hitRow = (e, on, attrs = '') => `<a href="${esc(hitUrl(e))}"${e.sc && e.k !== 'bo' ? ` data-scroll="${esc(e.sc)}"` : ''} class="hit ${on ? 'on' : ''}" ${attrs}>${hitIcon(e)}<span class="ht"><b>${esc(e.n)}</b><small>${esc((e.s || '').slice(0, 110))}</small></span><em class="hk">${KIND[e.k]}</em></a>`;
function setupSearch() {
  $$('[data-search]').forEach((box, i) => {
    const input = $('input', box), id = 'search-results-' + i;
    input.setAttribute('role','combobox');
    input.setAttribute('aria-autocomplete','list');
    input.setAttribute('aria-controls',id);
    input.setAttribute('aria-expanded','false');
    let res = null, idx = -1, hits = [], seq = 0, blurTimer;
    const close = () => { ++seq; res?.remove(); res = null; hits = []; idx = -1; input.setAttribute('aria-expanded','false'); input.removeAttribute('aria-activedescendant'); };
    const select = n => {
      idx = n;
      if (!res) return;
      const options = $$('[role=option]',res);
      options.forEach((o,j) => { o.classList.toggle('on',j===idx); o.setAttribute('aria-selected', String(j===idx)); });
      if (options[idx]) { input.setAttribute('aria-activedescendant',options[idx].id); options[idx].scrollIntoView({block:'nearest'}); }
      else input.removeAttribute('aria-activedescendant');
    };
    const draw = async () => {
      close();
      const raw = input.value.trim(), my = ++seq;
      if (!raw) return;
      let all;
      try { all = await runQuery(raw); } catch { all = null; }
      if (my !== seq || document.activeElement !== input) return;
      res = document.createElement('div'); res.id = id; res.className = 'results'; res.setAttribute('role','listbox'); box.append(res);
      input.setAttribute('aria-expanded','true');
      if (box.closest('.side')) { const r = input.getBoundingClientRect(); res.style.top = (r.bottom + 6) + 'px'; res.style.left = r.left + 'px'; }
      if (!all) { res.innerHTML = '<div role="status" class="search-status">Recherche indisponible. Réessaie avec une connexion.</div>'; return; }
      hits = all.slice(0,8);
      res.innerHTML = hits.length
        ? hits.map((e,j) => hitRow(e,false,`id="${id}-${j}" role="option" aria-selected="false"`)).join('') + `<a class="hit all" id="${id}-${hits.length}" role="option" aria-selected="false" href="${rechercheUrl(raw)}">Tous les résultats (${all.length}) →</a>`
        : `<div class="search-status" role="status">Rien trouvé pour « ${esc(raw)} ». Essaie un terme plus court.</div>`;
    };
    input.addEventListener('focus', () => { clearTimeout(blurTimer); if (input.value.trim()) draw(); else jeuCourant().index().catch(() => {}); });
    input.addEventListener('input', draw);
    input.addEventListener('keydown', e => {
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) { select(e.key === 'ArrowDown' ? Math.min(idx+1,hits.length) : Math.max(idx-1,-1)); e.preventDefault(); }
      else if (e.key === 'Enter' && input.value.trim()) {
        e.preventDefault();
        const raw = input.value.trim(), h = hits[idx];
        if (h) { if (h.sc && h.k !== 'bo') sessionStorage.setItem('codex.scroll',h.sc); location.hash = hitUrl(h); }
        else location.hash = rechercheUrl(raw);
        input.value = ''; close(); input.blur();
      } else if (e.key === 'Escape') { e.preventDefault(); close(); input.blur(); }
    });
    input.addEventListener('blur', () => { ++seq; blurTimer = setTimeout(close,180); });
    box.addEventListener('click', e => { if (e.target.closest('a')) { input.value = ''; close(); } });
    addEventListener('hashchange', () => { if (document.activeElement !== input) close(); });
  });
  document.addEventListener('keydown', e => {
    if ((e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) && !document.activeElement.closest('input,select,textarea,[contenteditable]')) {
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
  <form class="psearch" data-qsearch style="margin-top:10px"><input name="q" type="search" value="${esc(q)}" placeholder="${jeuCourant().quoi}" aria-label="Rechercher"><button class="btn primary" type="submit">Chercher</button></form>
  ${q ? `<p class="muted" style="margin:12px 0 0">${all.length ? `${all.length} résultat${all.length > 1 ? 's' : ''} pour « ${esc(q)} »` : `Rien trouvé pour « ${esc(q)} ». Essaie un nom plus court ou sans accent.`}</p>` : `<p class="muted">${jeuCourant().aide}</p>`}
  ${all.length ? `<nav class="search-categories" aria-label="Catégories de résultats">${KIND_ORDER.filter(k => by[k]).map(k => `<button class="chip" data-goto="search-kind-${k}">${KIND_TITLE[k]} · ${by[k].length}</button>`).join('')}</nav>` : ''}
  ${KIND_ORDER.filter(k => by[k]).map(k => `<div class="sec-title" id="search-kind-${k}"><h2>${KIND_TITLE[k]}</h2><span class="muted" style="font-size:13px">${by[k].length}</span></div>
    <div class="hits">${by[k].slice(0, 30).map(e => hitRow(e)).join('')}${by[k].length > 30 ? `<p class="muted fine">… et ${by[k].length - 30} autres : précise ta recherche.</p>` : ''}</div>`).join('')}`;
}
