/* Codex AoE IV — Méta en direct et analyse des parties.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- méta en direct (AoE4 World) ---------- */
async function liveMeta() {
  if (!D.meta) return;
  let m = null;
  try { m = JSON.parse(sessionStorage.getItem('codex.live') || 'null'); } catch { m = null; }
  if (!m || Date.now() - m.t > 3 * 3600e3) {
    try {
      const d = await a4w('/stats/rm_solo/civilizations');
      const stats = (d.data || []).map(x => ({ civ: A4W_CIV[x.civilization], wr: x.win_rate, pr: x.pick_rate, n: x.games_count, dur: x.duration_median })).filter(x => x.civ && D.bySlug[x.civ]);
      m = { t: Date.now(), stats, n: stats.reduce((s, x) => s + x.n, 0) };
      sessionStorage.setItem('codex.live', JSON.stringify(m));
    } catch (e) { return; }
  }
  if (m.stats.length < 10) return;
  D.meta.stats = m.stats; D.meta.live = m;
  const r = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (r === '') { const y = scrollY; $('#view').innerHTML = viewHome(); scrollTo(0, y); }
}

/* ---------- analyse des parties ---------- */
function analyse(GS, p) {
  const solo = GS.filter(x => x.solo && x.gm.duration >= 180);
  if (solo.length < 5) return '';
  const B = [[0, 15, 'Moins de 15 min'], [15, 25, '15 à 25 min'], [25, 35, '25 à 35 min'], [35, 999, 'Plus de 35 min']].map(([a, b, l]) => {
    const g = solo.filter(x => x.gm.duration / 60 >= a && x.gm.duration / 60 < b); return { l, n: g.length, w: g.filter(x => x.win).length };
  });
  const maps = {}; solo.forEach(x => { const k = x.gm.map || '?'; (maps[k] ||= { n: 0, w: 0 }).n++; if (x.win) maps[k].w++; });
  const mapL = Object.entries(maps).filter(([, v]) => v.n >= 3).map(([k, v]) => ({ k, ...v, wr: v.w / v.n * 100 })).sort((a, b) => b.n - a.n).slice(0, 5);
  const rated = solo.filter(x => x.me.rating && x.opp[0]?.rating);
  const up = rated.filter(x => x.opp[0].rating > x.me.rating + 25), dn = rated.filter(x => x.opp[0].rating < x.me.rating - 25);
  const wr = a => a.length ? a.filter(x => x.win).length / a.length * 100 : null;
  const trend = GS.filter(x => x.gm.kind === 'rm_1v1' && x.me.rating).slice().reverse();
  const losses = solo.filter(x => !x.win && x.me.result === 'loss');
  const shortL = losses.filter(x => x.gm.duration < 15 * 60).length, longL = losses.filter(x => x.gm.duration >= 30 * 60).length;
  const main = favs()[0] || solo[0].mc?.slug;
  const f = main && D.fiches[main];
  const boOf = k => f?.bo.find(b => b.but === k);
  const adv = [];
  if (losses.length >= 3 && shortL / losses.length >= 0.35) { const b = boOf('defense'); adv.push(['down', `<b>${shortL} de tes ${losses.length} défaites durent moins de 15 minutes.</b> Tu te fais surprendre tôt : éclaire dès la 1re minute, garde des lanciers ou des archers sous ton forum et pense palissade contre les civs agressives.`, b ? `#/bo/${main}` : '#/guide', b ? `Build défensif : ${b.nom}` : 'Revoir les fondamentaux']); }
  if (losses.length >= 3 && longL / losses.length >= 0.35) { const b = boOf('tardif') || boOf('eco'); adv.push(['clock', `<b>${longL} défaites après 30 minutes.</b> Ta fin de partie coince : technos de forge et d'Âge IV, commerce ou reliques pour l'or, et siège lourd pour finir.`, b ? `#/bo/${main}` : '#/guide', b ? `Build : ${b.nom}` : 'Voir le guide']); }
  const bestB = B.filter(x => x.n >= 3).sort((a, b) => b.w / b.n - a.w / a.n)[0];
  if (bestB) adv.push(['up', `Tu gagnes surtout les parties de <b>${bestB.l.toLowerCase()}</b> (${pct(bestB.w / bestB.n * 100)}). Joue vers ce rythme : ${/Moins|15 à/.test(bestB.l) ? 'mets la pression tôt plutôt que de laisser traîner' : 'sécurise les premières minutes et emmène la partie vers le late'}.`]);
  const badMap = mapL.filter(m => m.wr < 40).sort((a, b) => a.wr - b.wr)[0];
  if (badMap) adv.push(['compass', `Sur <b>${esc(badMap.k)}</b>, tu ne gagnes que ${badMap.w} partie${badMap.w > 1 ? 's' : ''} sur ${badMap.n}. Prépare un plan spécifique (ou bannis-la si tu peux).`]);
  if (up.length >= 3 && wr(up) >= 40) adv.push(['starf', `Contre des joueurs mieux classés, tu tiens ${pct(wr(up))} de victoires : ton niveau réel est sans doute au-dessus de ton classement actuel.`]);
  if (dn.length >= 3 && wr(dn) < 55) adv.push(['target', `Contre des joueurs moins bien classés, seulement ${pct(wr(dn))} de victoires : souvent un manque de régularité (forum qui s'arrête, maisons en retard) plus qu'un problème de stratégie.`, '#/guide', 'Les règles de macro']);
  const spark = trend.length >= 4 ? (() => { const ys = trend.map(x => x.me.rating), lo = Math.min(...ys), hi = Math.max(...ys), W = 300, H = 60, sx = W / (ys.length - 1);
    const pts = ys.map((y, i) => `${(i * sx).toFixed(1)},${(H - 6 - (y - lo) / ((hi - lo) || 1) * (H - 12)).toFixed(1)}`).join(' ');
    const dlt = ys[ys.length - 1] - ys[0];
    return `<div class="spark"><div><small>Ton classement 1v1 sur tes ${ys.length} dernières parties classées</small><b class="wv ${dlt > 0 ? 'up' : dlt < 0 ? 'dn' : ''}">${dlt > 0 ? '+' : ''}${dlt} pts</b><span class="muted">de ${ys[0]} à ${ys[ys.length - 1]}</span></div>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg></div>`; })() : '';
  const bar = x => { const w = x.n ? x.w / x.n * 100 : 0; return `<div class="ab"><span>${x.l}</span><span class="abar"><i class="${w >= 50 ? 'p' : 'n'}" style="width:${x.n ? Math.max(4, w) : 0}%"></i></span><b>${x.n ? pct(w) : '–'}</b><em>${x.n} partie${x.n > 1 ? 's' : ''}</em></div>`; };
  return `<h4 class="ph4">Analyse de tes parties <span class="muted">(${solo.length} parties en 1v1)</span></h4>
  <div class="anal">
    <div class="card"><h3>${icon('clock')}Victoires selon la durée</h3>${B.map(bar).join('')}</div>
    ${mapL.length ? `<div class="card"><h3>${icon('compass')}Par carte</h3>${mapL.map(m => bar({ l: esc(m.k), n: m.n, w: m.w })).join('')}</div>` : ''}
    ${rated.length >= 5 ? `<div class="card"><h3>${icon('vs')}Selon le niveau d'en face</h3>${bar({ l: 'Mieux classé', n: up.length, w: up.filter(x => x.win).length })}${bar({ l: 'Niveau proche', n: rated.length - up.length - dn.length, w: rated.filter(x => !up.includes(x) && !dn.includes(x) && x.win).length })}${bar({ l: 'Moins bien classé', n: dn.length, w: dn.filter(x => x.win).length })}</div>` : ''}
  </div>
  ${spark}
  ${adv.length ? `<div class="advs">${adv.map(([i, t, l, lt]) => `<div class="adv">${icon(i)}<div><p>${t}</p>${l ? `<a href="${l}">${lt} →</a>` : ''}</div></div>`).join('')}</div>` : ''}
  <p class="muted fine">Les temps de passage d'âge et le détail des builds ne sont pas fournis par l'API publique d'AoE4 World : l'analyse se base sur la durée, la carte, l'adversaire et le classement de chaque partie.</p>`;
}
