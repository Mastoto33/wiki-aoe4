/* Codex AoE IV — Retour, routeur, événements, démarrage.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- retour ---------- */
/* chaque page ouverte dans l'onglet porte son rang (history.state.n) : « Retour » sait donc s'il y a une page du Codex
   derrière, même après un rechargement ou un passage par les flèches du navigateur. Sinon il remonte à la page parente. */
let rang = history.state?.n || 0, retourY = null, retourEtat = null; // position et filtres à retrouver quand on revient sur une page
const positions = {}, etats = {};
history.scrollRestoration = 'manual';
history.replaceState({ ...history.state, n: rang }, '');
addEventListener('scroll', () => { positions[rang] = scrollY; }, { passive: true });
/* ce que le joueur avait réglé dans la page : champs de recherche, blocs dépliés, pastilles de filtre */
const PASTILLES = '[data-dbage],[data-dbuq],[data-lmmode]';
const photo = () => { const v = $('#view'); return { h: rangHash, q: $$('input[type=search]', v).map(i => i.value), d: $$('details', v).map(d => d.open), t: $$(PASTILLES, v).map(b => b.classList.contains('on')) }; };
function remettre(e) {
  const v = $('#view'), q = $$('input[type=search]', v), t = $$(PASTILLES, v);
  if (t.length === e.t.length) t.forEach((b, i) => { if (e.t[i] && !b.classList.contains('on')) b.click(); });
  if (q.length === e.q.length) q.forEach((x, i) => { if (x.value !== e.q[i]) { x.value = e.q[i]; x.dispatchEvent(new Event('input', { bubbles: true })); } });
  const d = $$('details', v); if (d.length === e.d.length) d.forEach((x, i) => { x.open = e.d[i]; });
}
let rangHash = location.hash;
function suivreHistorique() {
  etats[rang] = photo(); rangHash = location.hash;
  const n = history.state?.n;
  if (n == null) { rang++; retourY = retourEtat = null; Object.keys(positions).forEach(k => { if (+k >= rang) positions[k] = null; }); history.replaceState({ n: rang }, ''); }
  else { retourY = positions[n] ?? null; retourEtat = etats[n]?.h === location.hash ? etats[n] : null; rang = n; }
}
/* change d'adresse sans ajouter de page à l'historique : réglage d'un outil déjà ouvert */
function remplacer(hash, garde = true) {
  if (hash === location.hash) return Promise.resolve();
  if (garde) retourY = scrollY;
  history.replaceState({ n: rang }, '', hash); rangHash = hash; return route();
}
function parentOf() {
  const [r = '', a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (JEUX[jeuDe()]?.vue) return jeuCourant().parent(hashParts().slice(1));
  if (r === 'civ') return '#/civs';
  if (r === 'bo' && a) {
    const [, , , id, mode] = location.hash.replace(/^#\/?/, '').split('/');
    if (b === 'build' && id && mode === 'entrainement') return '#/bo/' + a + '/build/' + id;
    return b && D.bySlug[a] ? '#/bo/' + a : '#/bo';
  }
  if (r === 'db') return a ? '#/db' : '#/encyclopedie';
  if (r === 'e') return '#/encyclopedie';
  if (r === 'savoir') return a === 'landmarks' || a === 'chronologie' || a === 'glossaire' ? '#/encyclopedie' : '#/apprendre';
  if (r === 'guide' || (r === 'apprendre' && a)) return '#/apprendre';
  if (r === 'matchups' && a) return '#/matchups';
  if (r === 'matchups' || r === 'contres' || r === 'comparer') return '#/outils';
  if (r === 'quiz' || (r === 'profil' && a)) return '#/profil';
  return '#/';
}
function goBack() {
  if (rang > 0) history.back(); else remplacer(parentOf(), false);
}
const backBtn = `<button class="back" data-back>${icon('back')}Retour</button>`;

function montrer(el) {
  el.scrollIntoView({ block: el.offsetHeight > innerHeight * .6 ? 'start' : 'center' });
  el.classList.remove('vise'); void el.offsetWidth; el.classList.add('vise');
  if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  setTimeout(() => el.classList.remove('vise'), 3200);
}

/* ---------- routeur ---------- */
let routeVersion = 0;
async function route() {
  const version = ++routeVersion;
  /* #/… : Codex AoE IV ; #/aom/… #/aoe1/… et #/aoe2/… : les autres jeux (js/jeux.js) ; adresse nue ou #/jeux : choix du jeu */
  const jeu = jeuDe(), parts = hashParts();
  if (JEUX[jeu]?.vue) parts.shift();
  const [r = '', a, b] = parts;
  clearBuildTraining();
  closeModal();
  const view = $('#view');
  if (jeu !== 'hub') {
    try { await chargerJeu(jeu); }
    catch (e) {
      console.error(e);
      if (version === routeVersion) view.innerHTML = `<h1>Oups</h1><p>Impossible de charger ${esc(JEUX[jeu].nom)}. Vérifie ta connexion et recharge.</p><p><a class="btn" href="#/jeux">Choisir un autre jeu</a></p>`;
      return;
    }
    if (version !== routeVersion) return;
  }
  habillerJeu();
  if (jeu !== 'hub') renderNav(r, a);
  let html;
  try {
    if (jeu === 'hub') html = viewHub();
    else if (JEUX[jeu].vue) html = await JEUX[jeu].vue(parts);
    else if (r === '') html = viewHome();
    else if (r === 'civs') html = viewCivs();
    else if (r === 'civ') html = await viewCiv(a, b);
    else if (r === 'bo') html = await viewBO(a, b, parts[3], parts[4]);
    else if (r === 'matchups') { const me = a === '_' ? '' : (a || store.get('maCiv')); if (me) await Promise.all([fiche(me), dbCiv(me)]); if (b && D.bySlug[b]?.fiche) await fiche(b); if (b && D.bySlug[b]) await dbCiv(b); html = viewMatchups(a, b); }
    else if (r === 'guide') html = await viewGuide();
    else if (r === 'contres') html = await viewContres(a, b, parts[3]);
    else if (r === 'comparer') html = await viewComparer(a, b, parts[3], parts[4], parts[5]);
    else if (r === 'savoir') html = await viewSavoir(a);
    else if (r === 'db') html = await viewDB(a, b);
    else if (r === 'apprendre') html = await viewApprendre(a);
    else if (r === 'encyclopedie') html = viewEncyclopedie();
    else if (r === 'outils') html = viewOutils();
    else if (r === 'plus') html = viewPlus();
    else if (r === 'e') html = await viewEncyclo(a, b, parts[3]);
    else if (r === 'recherche') html = await viewRecherche(a || '');
    else if (r === 'profil') html = a === 'partie' ? await viewPartie(b, parts[3] === 'analyse') : viewProfil();
    else if (r === 'quiz') { if (a === 'nouveau') quizState = null; html = viewQuiz(); }
    else if (r === 'partie') { remplacer(`#/civ/${a}/bo`, false); return; }
    else html = viewNotFound();
  } catch (e) {
    console.error(e);
    html = `<h1>Oups</h1><p>Impossible de charger les données (${esc(e.message)}). Vérifie ta connexion et recharge.</p>`;
  }
  if (version !== routeVersion) return; // une navigation plus récente a priorité
  if (r !== '' && jeu !== 'hub') html = html.includes('<div class="cover">') ? html.replace('<div class="cover">', '<div class="cover">' + backBtn)
    : html.includes('<div class="dbhead"') ? html.replace(/(<div class="dbhead"[^>]*>)/, '$1' + backBtn) : html.includes('<div class="hhero"') ? html.replace(/(<div class="hhero"[^>]*>)/, '$1' + backBtn) : `<div class="backbar">${backBtn}</div>` + html;
  view.innerHTML = html;
  mountBuildTraining();
  centrerVille();
  const y0 = retourY ?? 0; retourY = null;
  if (retourEtat) { const e = retourEtat; retourEtat = null; remettre(e); }
  if (jeu !== 'iv') { document.title = jeu === 'hub' ? 'Codex Age of Empires' : JEUX[jeu].titreDe(parts); window.scrollTo(0, y0); return; }
  if (r === 'bo' && b === 'build') {
    const build = D.fiches[a]?.bo.find(x => x.id === parts[3]);
    if (build && (boTraining || view.querySelector('.boacc[open]'))) store.set('lastBuild', { civ: a, id: build.id, name: build.nom, training: canTrainBuild(build) });
  }
  const c = r === 'civ' && D.bySlug[a];
  document.title = c ? `${c.nom} · Codex AoE IV` : 'Codex AoE IV';
  /* définition du glossaire ou chapitre du guide visé par l'adresse : on y descend et on le surligne un instant */
  const cible = y0 ? null : r === 'savoir' && a === 'glossaire' && b ? 'mot-' + b : r === 'guide' && a ? 'g-' + a : null;
  const pending = sessionStorage.getItem('codex.scroll');
  if (cible && document.getElementById(cible)) montrer(document.getElementById(cible));
  else if (pending && document.getElementById(pending)) { sessionStorage.removeItem('codex.scroll'); const el = document.getElementById(pending); if (el.tagName === 'DETAILS') { document.querySelectorAll('details.boacc[open]').forEach(d => d !== el && d.removeAttribute('open')); el.open = true; } el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else window.scrollTo(0, y0);
  if (r === 'profil' && !a) loadPlayer();
  /* #/db/<civ>/<type>/<id> : ouvre directement la fiche de l'objet (lien de la recherche) */
  if (r === 'db' && parts[3] && D.db[a]?.[b]) dbModal(a, b, parts[3]);
}

/* ---------- événements ---------- */
document.addEventListener('click', e => {
  const del = e.target.closest('[data-delete-debrief]');
  if (del) { deleteDebrief(del); return; }
  const lt = e.target.closest('[data-lesson-toggle]');
  if (lt) { const y = scrollY; toggleLesson(lt.dataset.lessonToggle); setTimeout(() => scrollTo(0, y), 0); return; }
  const an = e.target.closest('[data-analyser]');
  if (an) { lancerAnalyse(an); return; }
  const off = e.target.closest('[data-offline-all]');
  if (off) { offlineAll(off); return; }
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
  const sw = e.target.closest('[data-swap]');
  if (sw) { remplacer(sw.dataset.swap).then(() => $('[data-swap]')?.focus({ preventScroll: true })); return; }
  /* même adresse que la page affichée : pas de changement de page, mais on montre quand même la cible */
  const la = e.target.closest('a[href^="#/savoir/glossaire/"],a[href^="#/guide/"]');
  if (la && la.getAttribute('href') === location.hash) { const el = document.getElementById(location.hash.replace(/^#\/savoir\/glossaire\//, 'mot-').replace(/^#\/guide\//, 'g-')); if (el) { e.preventDefault(); montrer(el); } return; }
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
  else if (t.dataset.themeToggle !== undefined) { e.preventDefault(); const th = curTheme() === 'dark' ? 'light' : 'dark'; store.set('theme', th); applyTheme(); renderFoot(); if (jeuDe() === 'hub') route(); }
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
  if (e.target.matches('[data-qsearch]')) { e.preventDefault(); location.hash = rechercheUrl(e.target.q.value.trim()); return; }
  if (e.target.matches('[data-debrief]')) { e.preventDefault(); saveDebrief(e.target, e.submitter?.name === 'clear'); return; }
  if (e.target.matches('[data-chiffres]')) { e.preventDefault(); saveChiffres(e.target); return; }
  if (!e.target.matches('[data-psearch]')) return;
  e.preventDefault(); runSearch(e.target.q.value.trim());
});
function rerender() { $('#view').innerHTML = `<div class="backbar">${backBtn}</div>` + viewQuiz(); window.scrollTo(0, 0); }
document.addEventListener('input', e => {
  if (e.target.matches('[data-dbq]')) refreshDb();
  if (e.target.matches('[data-gq]')) { const q = norm(e.target.value.trim()); $$('[data-gt]').forEach(el => el.hidden = !!q && !el.dataset.gt.includes(q)); }
});
document.addEventListener('change', e => {
  const ct = e.target.closest('[data-ct]');
  if (ct) { const age = location.hash.split('/')[4] || ''; remplacer(`#/contres/${$('[data-ct="me"]').value}/${$('[data-ct="them"]').value}${age ? '/' + age : ''}`); return; }
  const cp = e.target.closest('[data-cmp]');
  if (cp) { const v = k => $(`[data-cmp="${k}"]`).value; const k = cp.dataset.cmp; remplacer(`#/comparer/${v('ca')}/${k === 'ca' ? '_' : v('ua')}/${v('cb')}/${k === 'cb' ? '_' : v('ub')}`); return; }
  const cc = e.target.closest('[data-cmpc]');
  if (cc) { remplacer(`#/comparer/civs/${$('[data-cmpc="a"]').value}/${$('[data-cmpc="b"]').value}`); return; }
  const s = e.target.closest('[data-mu]');
  if (!s) return;
  const me = $('[data-mu="me"]').value, them = $('[data-mu="them"]').value;
  const url = `#/matchups/${me || '_'}${them ? '/' + them : ''}`;
  if (hashParts()[2] && them) remplacer(url); else location.hash = url; // le premier adversaire choisi ouvre une page, les suivants la remplacent
});
document.addEventListener('keydown', e => {
  if ($('[data-modal]') && e.key === 'Escape') closeModal();
});

const curTheme = () => store.get('theme', null) || 'light';
function applyTheme() { document.documentElement.dataset.theme = curTheme(); }

/* données communes du Codex AoE IV, chargées à sa première ouverture */
async function chargerIV() {
  const [civs, mu, gd, meta, fo, qz, ve] = await Promise.all([getJSON('data/civs.json'), getJSON('data/matchups.json'), getJSON('data/guides.json'), getJSON('data/meta.json').catch(() => null), getJSON('data/savoir/focus.json'), getJSON('data/quiz.json'), getJSON('data/verdicts.json').catch(() => null)]);
  FOCUS.push(...fo.map(f => [f.id, f.titre, f.resume, f.civs, f.icone]));
  D.civs = civs.civs; D.liens = civs.liens; D.dlcs = civs.dlcs; D.matchups = mu; D.guides = gd; D.meta = meta; D.verdicts = ve;
  D.civs.forEach(c => { D.bySlug[c.slug] = c; if (c.a4w) A4W_CIV[c.a4w] = c.slug; });
  QZ.push(...qz.questions.map(x => ({ q: x.q, axe: x.axe, r: x.r.map(r => [r.t, r.w]) }))); Object.assign(CTR, qz.profils); Object.assign(TRL, qz.traits); Object.assign(ARCH, qz.archetypes || {});
  liveMeta();
}

function init() {
  applyTheme();
  setupSearch();
  addEventListener('hashchange', () => { suivreHistorique(); route(); });
  route();
  /* 127.0.0.1 : pour tester le hors ligne en local (smoke.mjs passe par localhost, sans service worker) */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
init();
