/* Codex AoE IV — Mes civs, compte AoE4 World, quiz.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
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
    ${analyse(GS, p)}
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
  <div class="card pcard" data-player>${pl ? '<p class="muted">Chargement du compte…</p>' : `<p style="margin:0 0 10px">Lie ton compte pour voir ton classement, tes civs les plus jouées et tes dernières parties, comme sur AoE4 World.</p>${playerSearchBox()}`}</div>

  <div class="sec-title"><h2>${icon('down', 'h-ic')}Hors ligne</h2></div>
  <div class="card offl" data-offline>${offlineCard()}</div>`;
}

/* ---------- hors ligne : tout télécharger ---------- */
/* les fiches, histoires et pages Apprendre sont mises en cache dès la première visite (sw.js) ;
   ce bouton ajoute la base de données, les icônes et les illustrations des 25 civs (≈ 12 Mo) */
const offlineFiles = () => [...D.civs.flatMap(c => [`data/db/${c.slug}.json`, `img/db/${c.slug}.webp`, `img/covers/${c.slug}.webp`, `img/flags/${c.slug}.png`]),
  ...['food', 'gold', 'popcap', 'stone', 'time', 'wood'].map(r => `img/res/${r}.png`)];
function offlineCard(msg) {
  const done = store.get('horsLigne');
  const sw = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1');
  return `<p style="margin:0 0 10px">${done ? `Tout est téléchargé (le ${new Date(done).toLocaleDateString('fr-FR')}) : l'app marche sans connexion, base de données et icônes comprises. Après une mise à jour du site, relance le téléchargement.` : `Les fiches, les build orders et les pages Apprendre marchent déjà sans connexion une fois ouverts. Ce bouton ajoute la base de données, les icônes et les illustrations des 25 civs, environ 12 Mo.`}</p>
    ${msg ? `<p class="muted" style="margin:0 0 10px" data-offmsg>${msg}</p>` : ''}
    ${sw ? `<button class="btn primary" data-offline-all>${icon('down')}${done ? 'Retélécharger' : 'Tout télécharger pour le hors ligne'}</button>` : `<p class="muted fine" style="margin:0">Disponible sur le site publié (adresse en https), dans le navigateur ou l'app installée.</p>`}`;
}
let offlineBusy = false;
async function offlineAll(btn) {
  if (offlineBusy) return; offlineBusy = true;
  const files = offlineFiles(); let n = 0, ko = 0;
  btn.disabled = true;
  /* première visite : attendre que le service worker prenne la main, sinon rien ne serait gardé */
  try {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000); });
  } catch { /* pas de service worker : on télécharge quand même, le navigateur gardera ce qu'il peut */ }
  const show = () => { btn.innerHTML = `${icon('down')}Téléchargement… ${Math.round(n / files.length * 100)} %`; };
  show();
  const queue = [...files];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) { const f = queue.shift(); try { const r = await fetch(f); if (!r.ok) ko++; await r.blob(); } catch { ko++; } n++; show(); }
  }));
  offlineBusy = false;
  if (!ko) store.set('horsLigne', Date.now());
  const box = $('[data-offline]');
  if (box) box.innerHTML = offlineCard(ko ? `${ko} fichier${ko > 1 ? 's' : ''} sur ${files.length} n'ont pas pu être téléchargés. Vérifie ta connexion et relance.` : '');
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
