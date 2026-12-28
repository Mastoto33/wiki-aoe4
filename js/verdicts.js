/* Codex AoE IV — Verdicts des matchups : une seule source pour toute l'app (data/verdicts.json).
   Une paire de civs = une seule valeur, lue dans un sens ou dans l'autre : deux pages ne peuvent pas se contredire.
   Les fiches gardent uniquement les conseils tactiques. Vérifié par tools/check-verdicts.mjs.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* classe de couleur, nom du verdict */
const EVAL = { '+': ['p', 'Favorable'], '=': ['e', 'Équilibré'], '-': ['m', 'Difficile'], '?': ['n', 'Incertain'] };
const pc1 = x => x.toFixed(1).replace('.', ',') + ' %';
/* marge d'erreur à 95 % d'un taux de victoire observé sur n parties, en points */
const margeWr = n => 98 / Math.sqrt(n);
/* « + » ou « - » : l'écart à 50 % dépasse 2 points et la marge d'erreur ; « = » : à 95 %, l'écart ne dépasse pas 5 points
   (ou il est minuscule avec une marge correcte) ; « ? » : pas assez de parties pour trancher */
function jugeWr(wr, n) {
  if (!n) return '?';
  const e = wr - 50, m = margeWr(n), a = Math.abs(e);
  if (a >= 2 && a > m) return e > 0 ? '+' : '-';
  return a + m <= 5 || (a <= 2 && m <= 5) ? '=' : '?';
}
/* le verdict du point de vue de « me » ; null si la civ est inconnue ou si c'est un miroir */
function verdict(me, them, V = D.verdicts) {
  if (!V || !me || !them || me === them) return null;
  const inv = me > them, p = V.paires[inv ? `${them}|${me}` : `${me}|${them}`];
  if (!p) return null;
  const vu = x => x == null ? null : inv ? Math.round((100 - x) * 10) / 10 : x;
  const [wr, n, bas, nBas, haut, nHaut] = p, w = vu(wr), k = jugeWr(w, n);
  return { k, cls: EVAL[k][0], nom: EVAL[k][1], wr: w, n, marge: margeWr(n), bas: { wr: vu(bas), n: nBas }, haut: { wr: vu(haut), n: nHaut } };
}
/* ce que le verdict veut dire, en une phrase */
function verdictPhrase(v) {
  const e = Math.abs(v.wr - 50);
  if (v.k === '+') return e >= 5 ? 'Net avantage pour toi : impose ton rythme.' : 'Léger avantage pour toi : ça aide, sans décider la partie.';
  if (v.k === '-') return e >= 5 ? 'Net avantage pour eux : joue prudent et vise leurs failles.' : 'Léger avantage pour eux : le matchup reste très jouable.';
  if (v.k === '=') return 'Personne n’a l’avantage : le mieux préparé gagne.';
  return e < 1 ? 'Pas assez de parties pour trancher.' : `Ça penche ${v.wr > 50 ? 'pour toi' : 'pour eux'}, mais il manque des parties pour l’affirmer.`;
}
const nFr = n => n.toLocaleString('fr-FR');
const verdictChiffres = v => `${pc1(v.wr)} de victoires sur ${nFr(v.n)} parties${v.k === '?' ? ` (à ${Math.round(v.marge)} points près)` : ''}`;
/* écart selon le niveau, seulement si les deux groupes sont assez fournis et ne disent pas la même chose */
function verdictNiveau(v) {
  const { bas, haut } = v; if (bas.n < 100 || haut.n < 100) return '';
  const a = jugeWr(bas.wr, bas.n), b = jugeWr(haut.wr, haut.n), d = Math.abs(bas.wr - haut.wr);
  const net = d > Math.hypot(margeWr(bas.n), margeWr(haut.n));
  return net && a !== b ? `Ça dépend du niveau : ${pc1(bas.wr)} sous 1000 points, ${pc1(haut.wr)} à partir de 1000.` : '';
}
const verdictSource = () => { const V = D.verdicts; return V ? `<a href="${esc(V.source.url)}" target="_blank" rel="noopener">${esc(V.source.nom)}</a>, ${V.source.detail.toLowerCase()}, patch ${esc(V.patch)}, relevé du ${esc(fmtDate(V.maj))}` : ''; };
const verdPill = (v, cls = '') => `<span class="verd ${v.cls} ${cls}" title="${esc(verdictChiffres(v))}">${v.nom}</span>`;
/* tous les duels d'une civ, du plus favorable au plus difficile */
const duelsDe = me => D.civs.map(c => ({ c, v: verdict(me, c.slug) })).filter(x => x.v).sort((a, b) => b.v.wr - a.v.wr);
/* petite étiquette « civ + taux », colorée selon le verdict */
const duelChip = (me, s) => { const c = D.bySlug[s], v = verdict(me, s); return `<a class="duelc ${v ? v.cls : ''}" href="#/matchups/${me}/${s}"${v ? ` title="${v.nom} : ${esc(verdictChiffres(v))}"` : ''}>${badge(c, 'sm')}<span>${esc(nomCourt(c))}</span>${v ? `<b>${Math.round(v.wr)} %</b>` : ''}</a>`; };
const verdictLegende = () => `<div class="duelleg"><span class="p">Favorable</span><span class="e">Équilibré</span><span class="m">Difficile</span><span class="n">Incertain, trop peu de parties</span></div>`;
