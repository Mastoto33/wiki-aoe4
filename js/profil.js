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
  if (f.length >= FAV_MAX) { toast(`${FAV_MAX} civs maximum : retires-en une d'abord (Ma progression).`); return false; }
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
/* identifiant AoE4 World → slug, rempli au démarrage depuis data/civs.json (champ a4w) */
const A4W_CIV = {};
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
/* Les résultats inconnus, les équipes asymétriques et les parties sans joueur sont exclus des statistiques 1v1. */
function normalizeGames(games, playerId) {
  return games.map(gm => {
    const teams = Array.isArray(gm.teams) ? gm.teams.map(t => Array.isArray(t) ? t.map(x => x.player || x) : []) : [];
    const myTeam = teams.find(t => t.some(x => String(x.profile_id) === String(playerId)));
    if (!myTeam) return null;
    const me = myTeam.find(x => String(x.profile_id) === String(playerId));
    const opp = teams.filter(t => t !== myTeam).flat();
    return { gm, me, opp, mc: civA(me.civilization), oc: civA(opp[0]?.civilization),
      win: me.result === 'win', known: ['win','loss'].includes(me.result),
      solo: teams.length === 2 && myTeam.length === 1 && opp.length === 1 };
  }).filter(Boolean);
}
function hardMatchups(games) {
  const groups = {};
  games.filter(x => x.solo && x.known && x.mc && x.oc).forEach(x => {
    const key = x.mc.slug + '/' + x.oc.slug;
    const g = groups[key] ||= { mc: x.mc, oc: x.oc, n: 0, w: 0 };
    g.n++; if (x.win) g.w++;
  });
  return Object.values(groups).filter(x => x.n >= 3 && x.w / x.n < .5)
    .sort((a,b) => a.w/a.n-b.w/b.n || b.n-a.n).slice(0,3);
}
const DEBRIEF_TAGS = [
  ['macro','Économie / production de villageois','#/guide'],
  ['build','Ouverture / timing du build','#/bo'],
  ['scout','Exploration / manque d’information','#/apprendre/debutant'],
  ['defense','Défense / raids adverses','#/guide'],
  ['contres','Mauvaise composition d’armée','#/contres'],
  ['fight','Combats / microgestion','#/apprendre/intermediaire'],
  ['late','Transition / fin de partie','#/apprendre/intermediaire']
];
function debriefJournal(id) {
  const j = store.get('debrief.' + id, {});
  return j && typeof j === 'object' && !Array.isArray(j) ? j : {};
}
function debriefLink(key, mc, oc) {
  if (key === 'build' && mc) return '#/bo/' + mc;
  if (key === 'contres' && mc && oc) return '#/contres/' + mc + '/' + oc;
  return DEBRIEF_TAGS.find(t => t[0] === key)?.[2] || '#/guide';
}
function debriefPatterns(id) {
  const entries = Object.values(debriefJournal(id)).filter(x => x && Array.isArray(x.tags));
  const counts = DEBRIEF_TAGS.map(([key,label]) => ({key,label,n:entries.filter(e => e.tags.includes(key)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  const logs = Object.entries(debriefJournal(id)).filter(([game,e])=>/^\d+$/.test(game) && e && Array.isArray(e.tags))
    .sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  return `<p class="muted fine">${entries.length} débrief${entries.length !== 1 ? 's' : ''} enregistré${entries.length !== 1 ? 's' : ''} sur cet appareil.</p>${counts.length ? `<div class="debrief-patterns">${counts.slice(0,3).map(x=>`<a class="btn sm" href="${debriefLink(x.key)}">${esc(x.label)} · ${x.n}</a>`).join('')}</div>` : '<p class="muted">Identifie une ou deux erreurs dans tes défaites pour repérer les sujets à retravailler.</p>'}
    ${logs.length ? `<details class="chg"><summary>Mon journal de débriefs (${logs.length})</summary><div class="games">${logs.map(([game,e])=>`<article class="game-review"><b>${esc(e.title || 'Partie ' + game)}</b><p class="muted fine">${e.at ? new Date(e.at).toLocaleDateString('fr-FR') : ''} · ${DEBRIEF_TAGS.filter(t=>e.tags.includes(t[0])).map(t=>esc(t[1])).join(' · ')}</p>${e.note ? `<p class="journal-note">${esc(e.note)}</p>` : ''}<div class="game-links"><a href="https://aoe4world.com/players/${Number(id)}/games/${game}" target="_blank" rel="noopener">Détails de la partie ↗</a><button type="button" class="btn sm" data-delete-debrief="${game}" data-player-id="${esc(id)}">Supprimer la note</button></div></article>`).join('')}</div></details>` : ''}`;
}
function debriefResources(tags, mc, oc) {
  return tags.length ? `<div class="debrief-patterns">${DEBRIEF_TAGS.filter(t=>tags.includes(t[0])).map(([k,l])=>`<a class="btn sm" href="${debriefLink(k,mc,oc)}">${esc(l)} →</a>`).join('')}</div>` : '';
}
function debriefForm(x, id) {
  const game = String(x.gm.game_id ?? '');
  if (!/^\d+$/.test(game) || x.me.result !== 'loss') return '';
  const old = debriefJournal(id)[game] || {}, tags = Array.isArray(old.tags) ? old.tags : [];
  return `<details class="debrief"><summary>${old.at ? 'Débrief enregistré · modifier' : 'Débriefer cette défaite'}</summary>
    <form data-debrief="${game}" data-player-id="${esc(id)}" data-game-title="${esc((x.mc ? nomCourt(x.mc) + " · " : "") + (x.gm.map || "Partie " + game))}" data-mc="${x.mc?.slug || ''}" data-oc="${x.solo ? x.oc?.slug || '' : ''}">
      <p class="muted">Qu’est-ce qui a pesé dans la partie ? Coche uniquement ce que tu as remarqué en jouant ou en regardant le replay.</p>
      <fieldset><legend>Points à travailler</legend><div class="debrief-checks">${DEBRIEF_TAGS.map(([k,l])=>`<label><input type="checkbox" name="tag" value="${k}" ${tags.includes(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div></fieldset>
      <label class="debrief-note">Ce que je veux retenir (facultatif)<textarea name="note" rows="3" maxlength="500" placeholder="Ex. J’ai découvert le rush trop tard…">${esc(old.note || '')}</textarea></label>
      <div class="debrief-patterns"><button class="btn primary sm" type="submit">Enregistrer</button><button type="submit" class="btn sm" name="clear" value="1">Effacer le débrief</button></div>
      <p data-debrief-status role="status" class="muted fine"></p><div data-debrief-links>${debriefResources(tags,x.mc?.slug,x.solo && x.oc?.slug)}</div>
    </form></details>`;
}
function saveDebrief(form, clear = false) {
  const { playerId, debrief, mc, oc } = form.dataset;
  const status = form.querySelector('[data-debrief-status]');
  if (!playerId || !debrief) { status.textContent = 'Partie introuvable : recharge la page puis réessaie.'; return; }
  const j = debriefJournal(playerId), data = new FormData(form);
  const tags = clear ? [] : DEBRIEF_TAGS.map(t=>t[0]).filter(k=>data.getAll('tag').includes(k));
  const note = clear ? '' : String(data.get('note') || '').trim().slice(0,500);
  if (clear) { form.reset(); form.querySelectorAll('input[type=checkbox]').forEach(x=>x.checked=false); form.elements.note.value=''; }
  if (!tags.length && !note) delete j[debrief]; else j[debrief] = {tags,note,at:Date.now(),title:form.dataset.gameTitle};
  store.set('debrief.' + playerId,j);
  const saved = debriefJournal(playerId)[debrief];
  if ((tags.length || note) && (!saved || saved.note !== note || JSON.stringify(saved.tags) !== JSON.stringify(tags))) { form.querySelector('[data-debrief-status]').textContent = 'Impossible d’enregistrer sur cet appareil.'; return; }
  if (!tags.length && !note && saved) { form.querySelector('[data-debrief-status]').textContent = 'Impossible de supprimer sur cet appareil.'; return; }
  form.closest('details').querySelector('summary').textContent = saved ? 'Débrief enregistré · modifier' : 'Débriefer cette défaite';
  form.querySelector('[data-debrief-status]').textContent = saved ? 'Enregistré sur cet appareil.' : (!tags.length && !note ? 'Débrief supprimé.' : 'Stockage indisponible.');
  form.querySelector('[data-debrief-links]').innerHTML = debriefResources(tags,mc,oc);
  const patterns = $('[data-debrief-patterns]');
  if (patterns) patterns.innerHTML = debriefPatterns(playerId);
}
function deleteDebrief(button) {
  const {playerId,deleteDebrief:game} = button.dataset;
  if (!playerId || !game) return;
  const form = $(`[data-debrief="${game}"]`);
  if (form) { saveDebrief(form,true); return; }
  const j = debriefJournal(playerId); delete j[game]; store.set('debrief.'+playerId,j);
  if (debriefJournal(playerId)[game]) { toast('Impossible de supprimer sur cet appareil.'); return; }
  const patterns = $('[data-debrief-patterns]'); if (patterns) patterns.innerHTML = debriefPatterns(playerId);
}
async function loadPlayer() {
  const box = $('[data-player]'); const pl = store.get('joueur'); if (!box || !pl) return;
  try {
    const [p, g] = await Promise.all([a4w('/players/' + pl.id), lastGames(pl.id).then(games => ({ games })).catch(() => null)]);
    if (!box.isConnected || String(store.get('joueur')?.id) !== String(pl.id)) return;
    store.set('joueur', { id: p.profile_id, name: p.name });
    const modes = MODES.map(([k, l]) => [k, l, p.modes?.[k]]).filter(x => x[2]?.games_count);
    const f = favs();
    /* stats calculées sur les dernières parties (toutes files confondues) */
    const GS = normalizeGames(g?.games || [], p.profile_id);
    const agg = key => { const m = {}; GS.forEach(x => { const c = x[key]; if (!c || !x.known || (key === 'oc' && !x.solo)) return; (m[c.slug] ||= { c, n: 0, w: 0 }).n++; if (x.win) m[c.slug].w++; }); return Object.values(m).map(x => ({ ...x, wr: x.w / x.n * 100 })); };
    const cv = agg('mc').sort((a, b) => b.n - a.n).slice(0, 6);
    const maxG = Math.max(1, ...cv.map(x => x.n));
    const best = cv.filter(x => x.n >= 4).sort((a, b) => b.wr - a.wr)[0];
    const hard = hardMatchups(GS);
    const games = GS.slice(0, 15).map(x => {
      const {gm, me, opp, mc, oc, win, solo} = x;
      const mu = solo && mc && oc ? `#/matchups/${mc.slug}/${oc.slug}` : '';
      const game = String(gm.game_id ?? '');
      const external = /^\d+$/.test(game) ? `https://aoe4world.com/players/${Number(p.profile_id)}/games/${game}` : '';
      return `<article class="game-review"><div class="gm ${win ? 'w' : me.result === 'loss' ? 'l' : ''}"><span class="res">${win ? 'Victoire' : me.result === 'loss' ? 'Défaite' : 'Inconnu'}</span>
        <span class="vs2">${mc ? badge(mc, 'sm') : ''}<small>vs</small>${solo && oc ? badge(oc, 'sm') : ''}<b>${esc(opp.map(o => o.name).join(', ') || '?')}</b></span>
        <span class="muted">${esc(gm.map || 'Carte inconnue')} · ${gm.duration ? Math.round(gm.duration / 60) + ' min' : 'Durée inconnue'} · ${gm.kind === 'rm_1v1' ? 'Classé 1v1' : gm.kind?.startsWith('qm') ? 'Rapide' : esc(gm.kind || '')}</span></div>
        <div class="game-links">${external && x.known && gm.duration >= 180 ? `<a class="btn sm primary" href="${partieUrl(game, true)}">Analyser</a>` : ''}${external ? `<a href="${partieUrl(game)}">Détails de la partie →</a>` : ''}${mu ? `<a href="${mu}">Voir le matchup →</a>` : ''}${external ? `<a href="${external}" target="_blank" rel="noopener">AoE4 World ↗</a>` : ''}</div>
        ${debriefForm(x,p.profile_id)}</article>`;
    });
    box.innerHTML = `<div class="phead">${p.avatars?.medium ? `<img src="${esc(p.avatars.medium)}" alt="">` : ''}<div><h3>${esc(p.name)}</h3>
      <span class="muted">${p.country ? esc(p.country.toUpperCase()) + ' · ' : ''}<a href="${esc(p.site_url || 'https://aoe4world.com/players/' + p.profile_id)}" target="_blank" rel="noopener">Profil AoE4 World ↗</a></span></div>
      <button class="btn sm" data-unlink>Changer de compte</button></div>
    <div class="pmodes">${modes.map(([k, l, m]) => `<div class="pm"><small>${l}</small><b>${m.rating ? m.rating + ' pts' : '–'}</b>${m.rank_level && m.rank_level !== 'unranked' ? `<span>${rankFr(m.rank_level)}${m.rank ? ' · ' + m.rank + 'e' : ''}</span>` : ''}
      <span class="muted">${m.games_count || 0} parties · ${pct(m.win_rate)} de victoires${m.streak ? ` · série ${m.streak > 0 ? '+' : ''}${m.streak}` : ''}</span></div>`).join('') || '<p class="muted">Aucune partie classée ou rapide cette saison.</p>'}</div>
    ${!g ? '<p class="muted" role="status">Historique indisponible pour le moment. Recharge la page pour réessayer.</p>' : ''}
    <div class="progress-jump"><button class="btn sm" data-goto="parties">Mes dernières parties</button><button class="btn sm" data-goto="bilan">Mes statistiques</button></div>
    <section id="parties"><h4 class="ph4">Points à retravailler</h4><div data-debrief-patterns>${debriefPatterns(p.profile_id)}</div>
    <h4 class="ph4">Dernières parties <span class="muted">(15 maximum)</span></h4>
    <div class="games">${games.slice(0,6).join('') || '<p class="muted">Aucune partie récente disponible.</p>'}</div>
    ${games.length > 6 ? `<details class="chg"><summary>Afficher les ${games.length-6} autres parties</summary><div class="games">${games.slice(6).join('')}</div></details>` : ''}</section>
    <section id="bilan">
    ${cv.length ? `<h4 class="ph4">Tes civs les plus jouées <span class="muted">(sur ${GS.filter(x=>x.known).length} résultats connus)</span></h4>
    <div class="pciv">${cv.map(x => { const c = x.c; const d = x.wr - 50;
      return `<div class="pc"><a href="#/civ/${c.slug}">${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b></a><span class="pbar"><i style="width:${x.n / maxG * 100}%"></i><em>${x.n} partie${x.n > 1 ? 's' : ''}</em></span>
      <span class="wv ${d >= 2 ? 'up' : d <= -2 ? 'dn' : ''}">${pct(x.wr)}</span>${f.includes(c.slug) ? `<span class="pill">${icon('check')}Dans mes civs</span>` : `<button class="btn sm" data-fav="${c.slug}">${icon('star')}Ajouter</button>`}</div>`; }).join('')}</div>
    ${best ? `<p class="tipline">${icon('bulb')}<span>Ton meilleur taux de victoire observé : <b>${esc(nomCourt(best.c))}</b> (${pct(best.wr)} sur ${best.n} parties).</span></p>` : ''}` : ''}
    ${hard.length ? `<h4 class="ph4">Tes matchups les plus durs <span class="muted">(1v1, au moins 3 parties)</span></h4><div class="hardmu">${hard.map(x => `<a class="card" href="#/matchups/${x.mc.slug}/${x.oc.slug}">${badge(x.mc, 'sm')}${badge(x.oc, 'sm')}<div><b>${esc(nomCourt(x.mc))} vs ${esc(nomCourt(x.oc))}</b><span class="wv dn">${x.w} victoire${x.w > 1 ? 's' : ''} sur ${x.n}</span></div><em>Voir le matchup →</em></a>`).join('')}</div>` : ''}
    ${analyse(GS, p)}
    </section>`;
  } catch (e) {
    if (!box.isConnected) return;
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
  return `<div class="profhead"><h1 style="font-size:34px">Ma progression</h1><p class="lead">Comprends tes résultats, retiens les erreurs de tes défaites et retrouve les ressources pour progresser à ton rythme. Tes notes et préférences restent dans ce navigateur.</p></div>
  <div class="sec-title"><h2>${icon('user', 'h-ic')}Mes parties & statistiques</h2><a href="https://aoe4world.com" target="_blank" rel="noopener">AoE4 World ↗</a></div>
  <div class="card pcard" data-player>${pl ? '<p class="muted">Chargement du compte…</p>' : `<p style="margin:0 0 10px">Retrouve tes parties à partir de ton pseudo public. Analyse tes défaites, note les erreurs que tu as repérées et accède aux guides utiles. Aucun mot de passe nécessaire.</p>${playerSearchBox()}`}</div>

  <div class="sec-title"><h2>Mes civs <span class="muted" style="font-size:14px;font-weight:500">${f.length}/${FAV_MAX}</span></h2><span class="muted hidem" style="font-size:13px">La principale sert par défaut dans les build orders et les matchups</span></div>
  <div class="favs">${f.map(slot).join('')}${f.length < FAV_MAX ? `<div class="favc add"><div>${icon('star')}<b>${f.length ? 'Ajoute une autre civ' : 'Choisis ta première civ'}</b><span>Clique sur un drapeau ci-dessous (${FAV_MAX} max).</span></div></div>` : ''}</div>
  <details class="chg" ${f.length ? '' : 'open'}><summary>${f.length < FAV_MAX ? 'Ajouter ou retirer une civ' : 'Modifier mes civs'}</summary>${favPicker()}</details>

  <div class="sec-title"><h2>${icon('quiz', 'h-ic')}Quelle civ est faite pour toi ?</h2></div>
  <a class="card qzcta" href="#/quiz"><div><b>${qz ? 'Refaire le quiz' : 'Fais le quiz'}</b><span>9 questions décalées, jamais les mêmes, une minute chrono.</span>
    ${qz?.top ? `<span class="qzlast">Ton dernier résultat : ${qz.top.map(s => D.bySlug[s] ? badge(D.bySlug[s], 'sm') + esc(nomCourt(D.bySlug[s])) : '').join(' · ')}</span>` : ''}</div>${icon('play')}</a>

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
/* questions, traits et profils des civs : data/quiz.json, chargé au démarrage */
const QZ = [], CTR = {}, TRL = {}, ARCH = { noms: {}, adj: {} };
const ctr = s => CTR[s] || {};
let quizState = null;
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
/* une question tirée au hasard par axe, plus une question bonus ; ordre des questions et des réponses mélangé */
function newQuiz() {
  const axes = {}; QZ.forEach((q, i) => (axes[q.axe || i] ||= []).push(i));
  const picked = Object.values(axes).map(l => l[Math.floor(Math.random() * l.length)]);
  const rest = QZ.map((_, i) => i).filter(i => !picked.includes(i));
  if (rest.length) picked.push(rest[Math.floor(Math.random() * rest.length)]);
  const qs = shuffle(picked);
  return { qs, perm: qs.map(qi => shuffle(QZ[qi].r.map((_, i) => i))), ans: [] };
}
function quizScore(ans, qs = quizState?.qs || QZ.map((_, i) => i)) {
  const w = {}; let reg = null;
  ans.forEach((ai, n) => Object.entries(QZ[qs[n]].r[ai][1]).forEach(([k, v]) => { if (k === 'reg') reg = v; else w[k] = (w[k] || 0) + v; }));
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
/* profil de joueur : les deux traits les plus marqués donnent un nom et un adjectif */
function quizArchetype(w) {
  const tops = Object.keys(TRL).filter(k => (w[k] || 0) > 0).sort((a, b) => w[b] - w[a]);
  if (!tops.length) return null;
  const nom = ARCH.noms[tops[0]], adj = tops[1] ? ARCH.adj[tops[1]] : '';
  return { nom: adj ? `${nom} ${adj}` : nom, tops: tops.slice(0, 5) };
}
function viewQuiz() {
  if (!quizState) quizState = newQuiz();
  const { qs, perm, ans } = quizState, n = ans.length;
  if (n < qs.length) {
    const Q = QZ[qs[n]];
    return `<div class="quiz"><div class="qzprog"><i style="width:${n / qs.length * 100}%"></i></div>
      <small class="muted">Question ${n + 1} sur ${qs.length}</small><h1 class="qzq">${esc(Q.q)}</h1>
      <div class="qzr">${perm[n].map((i, k) => `<button class="qzb" data-qa="${i}"><span>${String.fromCharCode(65 + k)}</span>${esc(Q.r[i][0])}</button>`).join('')}</div>
      ${n ? '<button class="lnk" data-qback>← Question précédente</button>' : ''}</div>`;
  }
  const { res, w } = quizScore(quizState.ans, quizState.qs);
  const top = res.slice(0, 3);
  store.set('quiz', { top: top.map(r => r.c.slug), at: Date.now() });
  const f = favs(), arch = quizArchetype(w);
  const exp = r => r.why.length ? `Elle colle à ton goût pour ${r.why.join(' et ')}${(w.s || 0) >= 3 && r.c.diff === 1 ? ', et elle est simple à prendre en main' : ''}.` : (r.c.retenir || r.c.style);
  /* la surprise : la civ la plus originale qui te va bien, hors podium ; l'écueil : celle qui te ressemble le moins */
  const surprise = res.slice(3).find(r => ctr(r.c.slug).o >= 3) || res[3];
  const ecueil = res[res.length - 1];
  const maxW = Math.max(1, ...Object.keys(TRL).map(k => w[k] || 0));
  return `<div class="quiz res"><small class="muted">Résultat du quiz</small><h1 class="qzq">La civ faite pour toi</h1>
    <div class="qzwin" style="background-image:url(${cover(top[0].c.slug)})"><div>${badge(top[0].c, 'lg')}<div><span class="qzp">${top[0].p} % de compatibilité</span><h2>${esc(top[0].c.nom)}</h2><p>${esc(exp(top[0]))}</p></div></div></div>
    <div class="qzalt">${top.slice(1).map(r => `<a class="card" href="#/civ/${r.c.slug}">${badge(r.c, 'sm')}<div><b>${esc(nomCourt(r.c))}</b> <span class="qzp sm">${r.p} %</span><p>${esc(exp(r))}</p></div></a>`).join('')}</div>
    ${arch ? `<div class="card qzarch"><small class="muted">Ton profil de joueur</small><h3>${esc(arch.nom)}</h3>
      <div class="qztraits">${arch.tops.map(k => `<div><span>${esc(TRL[k])}</span><i><b style="width:${Math.round((w[k] || 0) / maxW * 100)}%"></b></i></div>`).join('')}</div></div>` : ''}
    <div class="qzalt">${surprise ? `<a class="card" href="#/civ/${surprise.c.slug}">${badge(surprise.c, 'sm')}<div><b>La surprise : ${esc(nomCourt(surprise.c))}</b> <span class="qzp sm">${surprise.p} %</span><p>Hors podium, mais c'est la plus originale de celles qui te vont : ${esc(surprise.c.retenir || surprise.c.style)}</p></div></a>` : ''}
      <a class="card" href="#/civ/${ecueil.c.slug}">${badge(ecueil.c, 'sm')}<div><b>À éviter pour l'instant : ${esc(nomCourt(ecueil.c))}</b><p>C'est la civ qui ressemble le moins à tes réponses : ${esc(ecueil.c.style.replace(/\.$/, ''))}.</p></div></a></div>
    <div class="qzact">${top.map(r => f.includes(r.c.slug) ? `<span class="pill">${icon('check')}${esc(nomCourt(r.c))} dans mes civs</span>` : `<button class="btn sm" data-fav="${r.c.slug}">${icon('star')}Ajouter ${esc(nomCourt(r.c))}</button>`).join('')}
      <a class="btn sm primary" href="#/bo/${top[0].c.slug}">${icon('bo')}Ses build orders</a><button class="btn sm" data-qreset>Refaire le quiz</button></div>
    <p class="muted fine">Les questions changent à chaque partie : refais-le pour confirmer. Le quiz croise tes réponses avec le profil de chaque civ (style, difficulté officielle, région). La méta du moment n'entre pas en compte.</p></div>`;
}
