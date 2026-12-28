/* Codex AoE IV — Détail d'une partie et bouton « Analyser cette partie ».
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale.
   Source : API publique d'AoE4 World (résultat, civs, carte, durée, niveaux, taux de victoire par tranche de niveau).
   Elle ne donne ni les temps de passage d'âge, ni l'économie, ni les pertes : le joueur peut les recopier à la main. */
'use strict';
const partieUrl = (id, an = false) => `#/profil/partie/${id}${an ? '/analyse' : ''}`;
const MIN_PARTIES = 50; // en dessous, un taux de victoire AoE4 World n'est pas utilisé
let gamesCache = null;  // dernières parties du compte lié : { id, t, games }

async function lastGames(pid) {
  if (gamesCache?.id === pid && Date.now() - gamesCache.t < 120e3) return gamesCache.games;
  const g = await a4w(`/players/${pid}/games?per_page=50`);
  gamesCache = { id: pid, t: Date.now(), games: g.games || [] };
  return gamesCache.games;
}
/* la partie demandée et les parties 1v1 et équipe déjà jouées à ce moment-là, de la plus récente à la plus ancienne */
async function loadGame(pid, gid) {
  const list = await lastGames(pid).catch(() => []);
  let gm = list.find(g => String(g.game_id) === gid);
  if (!gm) { const g = await a4w(`/players/${pid}/games/${gid}`); if (String(g.game_id) === gid) gm = g; }
  const x = gm && normalizeGames([gm], pid)[0];
  if (!x) return null;
  const at = Date.parse(gm.started_at);
  return { x, before: normalizeGames(list, pid).filter(y => Date.parse(y.gm.started_at) < at).sort((a, b) => Date.parse(b.gm.started_at) - Date.parse(a.gm.started_at)) };
}

/* ---------- taux de victoire de référence ---------- */
function tranche(kind, r) {
  if (!Number.isFinite(r)) return '';
  if (kind === 'qm_1v1') return r < 900 ? '<899' : r >= 1400 ? '>1400' : `${Math.floor(r / 100) * 100}-${Math.floor(r / 100) * 100 + 99}`;
  return r < 500 ? '<499' : r < 700 ? '500-699' : r < 1000 ? '700-999' : r < 1200 ? '1000-1199' : r < 1400 ? '1200-1399' : '>1400';
}
const trancheFr = t => !t ? 'tous niveaux' : t[0] === '<' ? `moins de ${+t.slice(1) + 1} pts` : t[0] === '>' ? `plus de ${t.slice(1)} pts` : t.replace('-', ' à ') + ' pts';
/* une ligne de statistiques, gardée 3 h pour ne pas solliciter AoE4 World à chaque affichage */
async function statRow(path, rating, key, pick) {
  const k = `codex.st.${path}.${rating}.${key}`;
  try { const c = JSON.parse(sessionStorage.getItem(k) || 'null'); if (c && Date.now() - c.t < 3 * 3600e3) return c.v; } catch { /* pas de cache */ }
  let v = null;
  try {
    const d = await a4w(path + (rating ? '?rating=' + encodeURIComponent(rating) : ''));
    const r = (d.data || []).find(pick);
    if (r) v = { wr: r.win_rate, n: r.games_count, med: r.duration_median, tr: rating, patchs: String(d.patch || '').split(',') };
  } catch { return null; }
  try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v })); } catch { /* stockage plein */ }
  return v;
}
async function gameStats(x) {
  const { gm, me, opp } = x;
  if (!x.solo || !['rm_1v1', 'qm_1v1'].includes(gm.kind) || !me.civilization || !opp[0].civilization) return {};
  const base = gm.kind === 'qm_1v1' ? '/stats/qm_1v1' : '/stats/rm_solo', t = tranche(gm.kind, me.rating);
  const pickMu = r => r.civilization === me.civilization && r.other_civilization === opp[0].civilization, muKey = me.civilization + '/' + opp[0].civilization;
  const [mu, map, civ] = await Promise.all([
    statRow(base + '/matchups', t, muKey, pickMu).then(r => t && (r?.n || 0) < MIN_PARTIES ? statRow(base + '/matchups', '', muKey, pickMu) : r),
    gm.map_id ? statRow(`${base}/maps/${Number(gm.map_id)}`, t, me.civilization, r => r.civilization === me.civilization) : null,
    statRow(base + '/civilizations', t, me.civilization, r => r.civilization === me.civilization),
  ]);
  return { mu, map, civ };
}

/* ---------- chiffres recopiés à la main ---------- */
const CHIFFRES = [['a2', 'Passage à l’Âge II', 'temps'], ['a3', 'Passage à l’Âge III', 'temps'], ['a4', 'Passage à l’Âge IV', 'temps'], ['vil', 'Villageois au maximum', 'nombre'], ['pertes', 'Unités perdues', 'nombre']];
const secs = s => { const m = /^\s*(\d{1,3})\s*[:hm.]\s*([0-5]\d)\s*$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const chiffresDe = (pid, gid) => { const j = store.get('chiffres.' + pid, {}); return (j && typeof j === 'object' && j[gid]) || {}; };
/* lit les champs ; renvoie les valeurs valides et la liste des champs illisibles */
function lireChiffres(get, duree) {
  const v = {}, bad = [];
  CHIFFRES.forEach(([k, l, t]) => ['me', 'opp'].forEach(w => {
    const raw = String(get(`${k}.${w}`) || '').trim(); if (!raw) return;
    const n = t === 'temps' ? secs(raw) : /^\d{1,4}$/.test(raw) ? +raw : null;
    if (n == null || (t === 'temps' && duree && n > duree)) bad.push(`${l} (${w === 'me' ? 'toi' : 'adversaire'})`); else v[`${k}.${w}`] = n;
  }));
  return { v, bad };
}

/* ---------- analyse ---------- */
/* trois niveaux, jamais mélangés à l'affichage :
   - fait : une valeur lue sur AoE4 World ou recopiée par le joueur, avec son sens : p (pour toi), m (contre toi), e (neutre) ;
   - hypothèse (h) : ce que ce fait peut vouloir dire, à confirmer dans le replay ;
   - conseil : une seule priorité, après une défaite. */
function analysePartie(x, S = {}, before = [], C = {}) {
  const { gm, me, opp, mc, oc, win } = x, F = [], V = [], o = opp[0];
  const add = (s, ic, t, d, h = '') => F.push({ s, ic, t, d, h });
  const min = Math.round(gm.duration / 60);
  let p = null, tete;

  if (x.solo) {
    /* niveau : le MMR caché est plus fiable que les points affichés ; formule Elo classique */
    const [a, b, nom] = Number.isFinite(me.mmr) && Number.isFinite(o.mmr) ? [me.mmr, o.mmr, 'MMR'] : [me.rating, o.rating, 'points'];
    if (Number.isFinite(a) && Number.isFinite(b)) {
      p = 1 / (1 + 10 ** ((b - a) / 400)); const d = b - a, P = Math.round(p * 100);
      add(p < .43 ? 'm' : p > .57 ? 'p' : 'e', 'user', p < .43 ? 'Adversaire plus fort sur le papier' : p > .57 ? 'Adversaire moins bien classé' : 'Niveaux très proches',
        `${a} contre ${b} ${nom}${Math.abs(d) >= 1 ? `, soit ${Math.abs(d)} de ${d > 0 ? 'plus' : 'moins'} en face` : ''}. À cet écart, tu gagnes environ ${P} fois sur 100.`);
    }
    /* taux de victoire du matchup et de la carte, seulement s'ils sortent de la marge d'erreur */
    const stat = (s, ic, quoi, fin) => {
      if (!s || !Number.isFinite(s.wr) || s.n < MIN_PARTIES) return;
      const marge = 98 / Math.sqrt(s.n), e = s.wr - 50, net = Math.abs(e) > marge && Math.abs(e) >= 2;
      add(net ? (e > 0 ? 'p' : 'm') : 'e', ic, `${quoi} ${net ? (e > 0 ? 'favorable' : 'défavorable') : 'équilibré'}${fin}`,
        `${s.wr.toFixed(1).replace('.', ',')} % de victoires pour ${esc(nomCourt(mc))} sur ${s.n} parties (${trancheFr(s.tr)}, patch en cours).${net ? (Math.abs(e) < 5 ? ' Un petit écart, pas de quoi décider une partie à lui seul.' : '') : ' L’écart reste dans la marge d’erreur.'}`);
    };
    if (mc && oc && mc !== oc) stat(S.mu, 'vs', 'Matchup', ` contre ${esc(nomCourt(oc))}`);
    if (mc) stat(S.map, 'compass', 'Terrain', ` sur ${esc(gm.map || 'cette carte')}`);
  }

  /* durée comparée à la médiane du matchup, sinon de la civ */
  const ref = S.mu?.n >= MIN_PARTIES && S.mu.med ? [S.mu.med, 'ce matchup'] : S.civ?.med ? [S.civ.med, 'ta civ'] : null;
  const court = ref ? gm.duration < ref[0] * .7 : gm.duration < 15 * 60, longue = ref ? gm.duration > ref[0] * 1.35 : gm.duration > 35 * 60;
  const cmp = ref ? ` La moitié des parties avec ${ref[1]} finissent avant ${Math.round(ref[0] / 60)} min.` : '';
  if (court) add('e', 'clock', `Partie courte : ${min} min`, cmp.trim(), win ? 'Ton ouverture ou ta première attaque a peut-être suffi.' : 'Une partie courte se joue souvent sur l’ouverture, le repérage ou la défense de la première attaque.');
  else if (longue) add('e', 'clock', `Partie longue : ${min} min`, cmp.trim(), win ? 'Ton économie et tes transitions ont sans doute tenu la distance.' : 'Tu n’as pas craqué tôt : regarde du côté des transitions, des améliorations et de l’économie de fin de partie.');
  else add('e', 'clock', `Durée habituelle : ${min} min`, cmp.trim(), 'La durée ne dit rien de particulier ici. En milieu de partie, l’économie accumulée et la composition d’armée tranchent souvent.');

  /* contexte : série, habitude de la civ */
  const at = Date.parse(gm.started_at), session = [];
  for (const y of before) { const ref2 = session.length ? Date.parse(session[session.length - 1].gm.started_at) : at; if (ref2 - Date.parse(y.gm.started_at) > 90 * 60e3) break; session.push(y); }
  const serieL = before.findIndex(y => y.me.result !== 'loss'), perdues = Math.min(serieL < 0 ? before.length : serieL, session.length);
  if (!win && perdues >= 2) add('m', 'down', `${perdues} défaites juste avant, dans la même session`, 'Parties jouées à moins d’une heure et demie d’intervalle.', 'La fatigue ou l’agacement ont pu jouer. Une pause vaut parfois mieux qu’une revanche.');
  if (mc && before.length >= 10) {
    const meme = before.filter(y => y.mc === mc && y.known), w = meme.filter(y => y.win).length;
    if (meme.length <= 2) add(win ? 'p' : 'm', 'star', `Civ peu jouée récemment`, `${meme.length ? `Seulement ${meme.length} partie${meme.length > 1 ? 's' : ''}` : 'Aucune partie'} avec ${esc(nomCourt(mc))} dans tes ${before.length} précédentes.`, win ? '' : 'Une partie des erreurs vient peut-être juste du manque d’habitude.');
    const mu = x.solo && oc ? before.filter(y => y.solo && y.known && y.mc === mc && y.oc === oc) : [];
    if (mu.length >= 3) { const mw = mu.filter(y => y.win).length; add(mw / mu.length >= .6 ? 'p' : mw / mu.length <= .4 ? 'm' : 'e', 'scroll', `Ton historique contre ${esc(nomCourt(oc))}`, `${mw} victoire${mw > 1 ? 's' : ''} sur tes ${mu.length} parties récentes dans ce matchup.`, mw / mu.length <= .4 && !win ? `Ça se répète, mais ${mu.length} parties restent un petit échantillon.` : ''); }
    else if (meme.length >= 5) add('e', 'scroll', `Ton historique avec ${esc(nomCourt(mc))}`, `${w} victoire${w > 1 ? 's' : ''} sur tes ${meme.length} parties récentes.`);
  }

  /* chiffres recopiés */
  const pair = k => Number.isFinite(C[k + '.me']) && Number.isFinite(C[k + '.opp']) ? [C[k + '.me'], C[k + '.opp']] : null;
  const ecarts = [];
  [['a2', 'II', 45], ['a3', 'III', 75], ['a4', 'IV', 120]].forEach(([k, n, seuil]) => {
    const v = pair(k); if (!v) return; const d = v[0] - v[1];
    const s = Math.abs(d) < seuil ? 'e' : d > 0 ? 'm' : 'p';
    add(s, 'castle', `Âge ${n} : ${s === 'e' ? 'presque en même temps' : `${mmss(Math.abs(d))} ${d > 0 ? 'après lui' : 'avant lui'}`}`, `Toi à ${mmss(v[0])}, lui à ${mmss(v[1])}.`, s === 'm' ? 'Il a eu accès avant toi à de nouvelles unités et améliorations : vérifie s’il s’en est servi pour attaquer.' : '');
    if (s !== 'e') ecarts.push({ k: 'age', s, f: Math.abs(d) / seuil, n });
  });
  const vil = pair('vil');
  if (vil) { const d = vil[0] - vil[1], s = Math.abs(d) < 10 ? 'e' : d < 0 ? 'm' : 'p'; add(s, 'up', `Villageois : ${vil[0]} contre ${vil[1]}`, s === 'e' ? 'Économies de taille comparable.' : `${Math.abs(d)} de ${d < 0 ? 'moins' : 'plus'} que lui.`, s === 'm' ? 'Il a pu produire plus, plus longtemps. Reste à voir si tu as moins produit ou si tu en as perdu dans des raids.' : ''); if (s !== 'e') ecarts.push({ k: 'vil', s, f: Math.abs(d) / 10 }); }
  const per = pair('pertes');
  if (per && Math.max(...per) >= 10) { const r = (per[0] + 1) / (per[1] + 1), s = r > 1.3 ? 'm' : r < 1 / 1.3 ? 'p' : 'e'; add(s, 'helmet', `Pertes : ${per[0]} contre ${per[1]}`, s === 'e' ? 'Pertes comparables en nombre d’unités.' : s === 'm' ? 'Tu as perdu nettement plus d’unités que lui.' : 'Tu as perdu nettement moins d’unités que lui.', s === 'm' ? 'Composition, position ou combats pris sous ses défenses : les chiffres ne disent pas laquelle des trois. Un compte d’unités ne dit pas non plus ce qu’elles coûtaient.' : ''); if (s !== 'e') ecarts.push({ k: 'pertes', s, f: Math.max(r, 1 / r) / 1.3 }); }

  /* phrase de tête : ce que le résultat vaut au vu des niveaux, puis la première cause mesurée ou la première piste */
  if (p != null) tete = win
    ? (p < .43 ? 'Belle victoire : sur le papier, tu partais derrière.' : p > .57 ? 'Victoire attendue : tu partais favori.' : 'Victoire entre joueurs de niveau proche.')
    : (p < .43 ? 'Défaite probable au vu des niveaux : tu partais derrière.' : p > .57 ? 'Défaite malgré un avantage de niveau : tu partais favori.' : 'Défaite entre joueurs de niveau proche : elle pouvait basculer des deux côtés.');
  else tete = win ? 'Victoire.' : 'Défaite.';
  const cause = ecarts.filter(e => e.s === (win ? 'p' : 'm')).sort((a, b) => b.f - a.f)[0];
  const CAUSE = {
    age: n => win ? `Ce qui ressort le plus de tes chiffres : ton avance à l’Âge ${n}.` : `Ce qui ressort le plus de tes chiffres : ton retard à l’Âge ${n}.`,
    vil: () => win ? 'Ce qui ressort le plus de tes chiffres : une économie plus grosse que la sienne.' : 'Ce qui ressort le plus de tes chiffres : une économie trop petite.',
    pertes: () => win ? 'Ce qui ressort le plus de tes chiffres : de meilleurs combats.' : 'Ce qui ressort le plus de tes chiffres : trop d’unités perdues.' };
  const suite = cause ? CAUSE[cause.k](cause.n) : `Les données publiques ne montrent pas ce qui l’a décidée${court ? ', seulement qu’elle a été plus courte que d’habitude' : longue ? ', seulement qu’elle a été plus longue que d’habitude' : ''}.`;

  /* une seule priorité, puis les questions pour le replay */
  const R = cause && !win ? cause.k : court ? 'court' : longue ? 'long' : 'milieu';
  const PRIO = {
    age: ['Passe l’âge plus tôt', 'Rejoue le même build jusqu’à tenir ses temps, sans adversaire au besoin.', mc ? '#/bo/' + mc.slug : '#/bo', 'Voir les builds'],
    vil: ['Produis des villageois sans arrêt', 'Garde toujours un villageois en production au forum : c’est le gain le plus facile à aller chercher.', '#/guide', 'Revoir les réflexes d’économie'],
    pertes: ['Prends de meilleurs combats', 'Regarde sa composition avant de t’engager et évite de te battre sous ses défenses.', mc && oc && x.solo ? `#/contres/${mc.slug}/${oc.slug}` : '#/contres', 'Voir les contres'],
    court: ['Tiens les dix premières minutes', 'Envoie ton éclaireur voir sa base et produis tes premières unités de défense avant son attaque.', '#/apprendre/debutant', 'Revoir les bases'],
    long: ['Prépare la fin de partie', `${D.fiches[mc?.slug]?.technos || 'Lance les améliorations d’économie et de forge plus tôt.'} Et change de composition quand il change la sienne.`, '#/apprendre/intermediaire', 'Revoir les transitions'],
    milieu: ['Vérifie ta composition', 'Compare ce que tu produisais avec ce qu’il avait au moment du combat décisif.', mc && oc && x.solo ? `#/contres/${mc.slug}/${oc.slug}` : '#/contres', 'Voir les contres'] };
  V.push(...(court ? ['À quelle minute arrive la première attaque, et l’avais-tu vue venir ?', 'Combien d’unités militaires avais-tu à ce moment-là ?', 'Ton forum a-t-il arrêté de produire des villageois avant ?']
    : longue ? ['Qui avait le plus de villageois et de forums vers 20 minutes ?', 'Avais-tu des ressources qui dormaient pendant les gros combats ?', 'Qui tenait les reliques et les sites sacrés ?']
    : ['Quel combat a fait basculer la partie, et avec quelles unités de chaque côté ?', 'Avais-tu des ressources qui dormaient à ce moment-là ?', 'À quelle minute es-tu passé à l’âge suivant, et lui ?']));
  /* sur quoi repose la priorité : un écart mesuré, ou seulement la durée */
  const base = cause ? 'Tirée du plus gros écart de tes chiffres.' : `Tirée d’une hypothèse, faute de mieux : ${court ? 'la partie a été courte' : longue ? 'la partie a été longue' : 'rien ne ressort des données disponibles'}.${x.solo ? ' Ajoute les chiffres de la partie plus bas pour l’affiner.' : ''}`;
  return { tete, suite, p, mesuree: !!cause, faits: F, prio: win ? null : PRIO[R], base, questions: V };
}

/* ---------- affichage ---------- */
const modeFr = k => MODES.find(m => m[0] === k || (k === 'rm_1v1' && m[0] === 'rm_solo'))?.[1] || (/^rm_/.test(k) ? 'Classé ' + k.slice(3) : /^qm_/.test(k) ? 'Partie rapide ' + k.slice(3) : k || 'Mode inconnu');
const signe = n => Number.isFinite(n) ? `${n > 0 ? '+' : ''}${n}` : '–';
const resFr = r => r === 'win' ? 'Victoire' : r === 'loss' ? 'Défaite' : 'Résultat inconnu';
function gameHead(x) {
  const { gm, me, opp, mc, oc } = x, v = me.result === 'win' ? 'p' : me.result === 'loss' ? 'm' : 'n';
  const nb = Array.isArray(gm.teams) ? gm.teams.flat().map(t => t.player || t).filter(q => !opp.includes(q)).length : 1;
  const side = (c, l, n, r) => `<div class="vsside ${r}" ${c ? `style="background-image:url(${cover(c.slug)})"` : ''}>${c && !r ? badge(c, 'lg') : ''}<div><span>${l}</span><b>${esc(n)}</b>${c ? `<small>${esc(nomCourt(c))}</small>` : ''}</div>${c && r ? badge(c, 'lg') : ''}</div>`;
  return `<h1 class="pt-h1">${resFr(me.result)} sur ${esc(gm.map || 'carte inconnue')}</h1>
  <p class="muted pt-sub">${[modeFr(gm.kind), gm.duration ? Math.round(gm.duration / 60) + ' min' : 'durée inconnue', gm.started_at ? new Date(gm.started_at).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '', gm.server ? 'serveur ' + esc(gm.server) : ''].filter(Boolean).join(' · ')}</p>
  <div class="vsban">${side(mc, 'Toi', me.name || 'Toi', '')}<div class="vsmid"><span class="verd ${v}">${resFr(me.result)}</span>${Number.isFinite(me.rating_diff) ? `<p>${signe(me.rating_diff)} points</p>` : ''}</div>${x.solo ? side(oc, 'En face', opp[0].name || '?', 'r') : side(null, 'En face', `${opp.length} joueur${opp.length > 1 ? 's' : ''} contre ${nb}`, 'r')}</div>`;
}
function gameTable(x) {
  const teams = x.gm.teams.map(t => t.map(q => q.player || q));
  teams.sort((a, b) => b.includes(x.me) - a.includes(x.me));
  return `<div class="pt-tw"><table class="pt-t"><thead><tr><th>Joueur</th><th>Civ</th><th>Classement</th><th>MMR</th><th>Points</th></tr></thead>${teams.map(t => `<tbody>${t.map(q => { const c = civA(q.civilization);
    return `<tr class="${q === x.me ? 'moi' : ''}"><td><b>${esc(q.name || '?')}</b><small class="${q.result === 'win' ? 'up' : q.result === 'loss' ? 'dn' : ''}">${resFr(q.result)}</small></td><td>${c ? `<a href="#/civ/${c.slug}">${badge(c, 'sm')}<span>${esc(nomCourt(c))}</span></a>` : esc(q.civilization || '?')}${q.civilization_randomized ? '<small>au hasard</small>' : ''}</td><td>${q.rating ?? '–'}</td><td>${q.mmr ?? '–'}</td><td>${signe(q.rating_diff)}</td></tr>`; }).join('')}</tbody>`).join('')}</table></div>`;
}
function chiffresForm(x, pid, C) {
  const val = (k, t, w) => { const n = C[`${k}.${w}`]; return Number.isFinite(n) ? (t === 'temps' ? mmss(n) : n) : ''; };
  return `<details class="card pt-ch" ${Object.keys(C).length ? 'open' : ''}><summary>Affiner avec les chiffres de la partie</summary>
    <p class="muted">Ces chiffres ne sont pas fournis au Codex. Recopie ceux que tu vois sur <a href="https://aoe4world.com/players/${Number(pid)}/games/${esc(x.gm.game_id)}" target="_blank" rel="noopener">la page AoE4 World de la partie ↗</a> ou sur l’écran de fin en jeu. Tout est facultatif, mais remplis les deux colonnes d’une ligne pour qu’elle compte.</p>
    <form data-chiffres="${esc(x.gm.game_id)}"><div class="pt-g"><span></span><b>Toi</b><b>Lui</b>${CHIFFRES.map(([k, l, t]) => `<span>${l}</span>${['me', 'opp'].map(w => `<input name="${k}.${w}" value="${val(k, t, w)}" placeholder="${t === 'temps' ? '5:30' : '0'}" autocomplete="off" maxlength="6" aria-label="${l}, ${w === 'me' ? 'toi' : 'adversaire'}">`).join('')}`).join('')}</div>
    <button class="btn primary sm" type="submit">Mettre à jour l’analyse</button><p class="muted fine" role="status" data-chiffres-status></p></form></details>`;
}
function analyseHtml(x, A, S) {
  const { win, mc, oc, gm } = x, n = { p: 0, m: 1, e: 2 }, ordre = win ? ['p', 'm', 'e'] : ['m', 'p', 'e'];
  const T = { p: 'En ta faveur', m: 'Contre toi', e: 'Neutre' }, hyp = A.faits.filter(f => f.h);
  const niv = (k, t) => `<span class="pt-niv ${k}">${t}</span>`;
  const vs = x.solo && oc && (D.matchups.civs[oc.slug] || D.matchups.civs[oc.base]);
  const bo = x.solo && mc && oc ? muBO(mc.slug, verdict(mc.slug, oc.slug)?.k || '=') : null;
  const vieux = S.civ && gm.patch && !S.civ.patchs.includes(String(gm.patch));
  return `<div class="card pt-verdict ${win ? 'w' : 'l'}"><h2>${A.mesuree ? (win ? 'Ce qui a pesé dans ta victoire' : 'Ce qui a pesé dans ta défaite') : (win ? 'Ce que l’on sait de ta victoire' : 'Ce que l’on sait de ta défaite')}</h2><p class="big">${A.tete} ${A.suite}</p></div>
  <div class="pt-cols">
    <section class="card pt-faits">${niv('fait', 'Mesuré')}<h3>Les faits</h3><ul class="pt-f">${ordre.flatMap(s => A.faits.filter(f => f.s === s)).map(f => `<li class="${f.s}">${icon(f.ic)}<div><b>${f.t}</b> <em>${T[f.s]}</em>${f.d ? `<p>${f.d}</p>` : ''}</div></li>`).join('')}</ul></section>
    ${hyp.length ? `<section class="card pt-hyp">${niv('hyp', 'À confirmer')}<h3>Les hypothèses</h3><ul class="pt-f">${hyp.map(f => `<li>${icon('quiz')}<div><b>${f.t}</b><p>${f.h}</p></div></li>`).join('')}</ul><p class="muted fine">Le Codex ne voit pas la partie : seul le replay peut trancher.</p></section>` : ''}
  </div>
  ${A.prio ? `<div class="card pt-prio">${niv('conseil', 'Conseil')}<h3>${icon('target')}La priorité pour la prochaine</h3><p class="big">${A.prio[0]}</p><p>${A.prio[1]}</p><p class="muted fine">${A.base}</p><a class="btn sm" href="${A.prio[2]}">${A.prio[3]} →</a></div>` : ''}
  <div class="pt-cols">
    ${vs ? `<section class="card"><h3>${icon('vs')}${win ? 'Le plan à garder' : 'Le plan à tenter'} contre ${esc(nomCourt(oc))}</h3><p><b>${esc(vs.jouer)}.</b> ${esc(vs.comment)}</p><p class="muted">Le piège : ${esc(vs.eviter)}.</p><div class="game-links pt-l"><a href="#/matchups/${mc ? mc.slug : '_'}/${oc.slug}">Voir le matchup →</a>${bo ? `<a href="${buildUrl(mc.slug, bo.id)}">Build conseillé : ${esc(bo.nom)} →</a>` : ''}</div></section>` : ''}
    <section class="card"><h3>${icon('play')}À vérifier dans le replay</h3><ol class="pt-q">${A.questions.map(q => `<li>${q}</li>`).join('')}</ol></section>
  </div>
  <p class="muted fine">Le résultat, les niveaux, la carte et la durée viennent d’AoE4 World. Tout le reste est déduit.${vieux ? ' La partie date d’un patch précédent, alors que les taux de victoire sont ceux du patch en cours.' : ''}${x.solo && !S.mu && !S.civ ? ' Les taux de victoire n’ont pas pu être chargés.' : ''}</p>`;
}
let partie = null; // partie affichée : { pid, x, before, S }
async function viewPartie(gid, an) {
  const pl = store.get('joueur');
  if (!pl) return '<h1>Détail de la partie</h1><p class="lead">Lie d’abord ton compte AoE4 World pour voir tes parties.</p><a class="btn primary" href="#/profil">Lier mon compte</a>';
  if (!/^\d+$/.test(gid || '')) return '<h1>Partie introuvable</h1><p><a href="#/profil">Revenir à mes parties</a></p>';
  let g;
  try { g = await loadGame(pl.id, gid); }
  catch (e) { return `<h1>Partie indisponible</h1><p>AoE4 World ne répond pas ou ne connaît pas cette partie (${esc(e.message)}). <a href="#/profil">Revenir à mes parties</a></p>`; }
  if (!g) return '<h1>Partie introuvable</h1><p>Cette partie n’est pas dans l’historique public de ton compte. <a href="#/profil">Revenir à mes parties</a></p>';
  const { x } = g, ok = x.known && x.gm.duration >= 180;
  partie = { pid: pl.id, ...g, S: null };
  const zone = !x.known ? '<p class="muted">Le résultat n’est pas encore connu d’AoE4 World : l’analyse sera possible une fois publié.</p>'
    : !ok ? '<p class="muted">Partie de moins de 3 minutes ou sans durée connue : il n’y a rien de fiable à analyser.</p>'
    : an ? await analyseZone() : `<button class="btn primary pt-go" data-analyser>${icon('bulb')}Analyser cette partie</button>`;
  return `<div class="partie">${gameHead(x)}${gameTable(x)}
  <div class="game-links pt-l"><a href="https://aoe4world.com/players/${Number(pl.id)}/games/${gid}" target="_blank" rel="noopener">Voir sur AoE4 World ↗</a></div>
  <div data-analyse>${zone}</div></div>`;
}
async function analyseZone() {
  const P = partie, { x, pid, before } = P;
  P.S ||= await gameStats(x);
  if (x.mc) await fiche(x.mc.slug).catch(() => null);
  const C = x.solo ? chiffresDe(pid, x.gm.game_id) : {};
  return `<div data-analyse-res>${analyseHtml(x, analysePartie(x, P.S, before, C), P.S)}</div>${x.solo ? chiffresForm(x, pid, C) : ''}`;
}
async function lancerAnalyse(btn) {
  const P = partie; if (!P) return;
  btn.disabled = true; btn.textContent = 'Analyse en cours…';
  const html = await analyseZone(), z = $('[data-analyse]');
  if (partie !== P || !z) return; // l'utilisateur a changé de page entre-temps
  z.innerHTML = html;
  history.replaceState(history.state, '', partieUrl(P.x.gm.game_id, true));
}
function saveChiffres(form) {
  const P = partie, gid = form.dataset.chiffres, st = $('[data-chiffres-status]', form);
  if (!P || String(P.x.gm.game_id) !== gid) return;
  const fd = new FormData(form), { v, bad } = lireChiffres(k => fd.get(k), P.x.gm.duration);
  if (bad.length) { st.textContent = `À corriger : ${bad.join(', ')}. Les temps s’écrivent 5:30 et ne dépassent pas la durée de la partie.`; return; }
  const j = store.get('chiffres.' + P.pid, {}) || {};
  if (Object.keys(v).length) j[gid] = v; else delete j[gid];
  store.set('chiffres.' + P.pid, j);
  $('[data-analyse-res]').innerHTML = analyseHtml(P.x, analysePartie(P.x, P.S || {}, P.before, v), P.S || {});
  st.textContent = Object.keys(v).length ? 'Analyse mise à jour. Chiffres gardés sur cet appareil.' : 'Chiffres effacés.';
  $('.pt-verdict').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
