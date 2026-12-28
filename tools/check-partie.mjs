// Règles de l'analyse d'une partie (js/partie.js), sans navigateur ni réseau.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const box = vm.createContext({ console });
for (const p of ['js/core.js', 'js/partie.js']) vm.runInContext(read(p), box);
const { analysePartie, tranche, lireChiffres } = vm.runInContext('({ analysePartie, tranche, lireChiffres })', box);
const J = { slug: 'japonais', nom: 'Japonais' }, F = { slug: 'francais', nom: 'Français' };
const T0 = Date.parse('2026-12-20T20:00:00Z');
const jeu = (o = {}) => { const { win = false, mmr = 900, opp = 900, dur = 1400, min = 0 } = o;
  return { win, known: true, solo: true, mc: J, oc: F, me: { mmr, result: win ? 'win' : 'loss' }, opp: [{ mmr: opp }], gm: { duration: dur, map: 'Gorge', started_at: new Date(T0 - min * 60e3).toISOString() } }; };
const st = (wr, n) => ({ mu: { wr, n, med: 1400, tr: '700-999', patchs: [] } });
const fait = (A, r) => A.faits.find(f => r.test(f.t));

/* niveau : ordre de grandeur Elo et phrase de tête */
assert.equal(Math.round(analysePartie(jeu({ opp: 1100 })).p * 100), 24);
assert.match(analysePartie(jeu({ opp: 1100 })).tete, /probable/);
assert.match(analysePartie(jeu({ opp: 700 })).tete, /malgré un avantage/);
assert.match(analysePartie(jeu({ win: true, opp: 1100 })).tete, /Belle victoire/);
/* un taux de victoire dans la marge d'erreur ou sur trop peu de parties n'explique rien */
assert.equal(fait(analysePartie(jeu(), st(46, 100)), /Matchup/).s, 'e');
assert.equal(fait(analysePartie(jeu(), st(44, 2000)), /Matchup/).s, 'm');
assert.equal(fait(analysePartie(jeu(), st(20, 30)), /Matchup/), undefined);
/* durée : le fait reste brut, son interprétation est rangée dans les hypothèses */
for (const dur of [500, 1400, 2600]) { const f = fait(analysePartie(jeu({ dur }), st(50, 500)), /min$/); assert(f.h); assert.doesNotMatch(f.d, /piste|ouverture|transition|souvent/); }
/* sans chiffres recopiés, aucune cause n'est annoncée et la priorité dit qu'elle repose sur une hypothèse */
for (const o of [{}, { dur: 500 }, { win: true }]) { const A = analysePartie(jeu(o), st(50, 500)); assert.equal(A.mesuree, false); assert.match(A.suite, /ne montrent pas/); assert.match(A.base, /hypothèse/); }
/* chiffres recopiés : le plus gros écart contre le joueur donne la priorité, et une ligne incomplète est ignorée */
const C = { 'a2.me': 450, 'a2.opp': 300, 'vil.me': 60, 'vil.opp': 72 };
assert.match(analysePartie(jeu(), {}, [], C).suite, /retard à l’Âge II/);
assert.match(analysePartie(jeu(), {}, [], C).prio[0], /âge/);
assert.match(analysePartie(jeu(), {}, [], C).base, /chiffres/);
assert.equal(fait(analysePartie(jeu(), {}, [], { 'a2.me': 450 }), /^Âge/), undefined);
assert.equal(analysePartie(jeu({ win: true }), {}, [], C).prio, null);
/* défaites d'affilée : seulement dans la même session */
assert(fait(analysePartie(jeu(), {}, [jeu({ min: 30 }), jeu({ min: 60 })]), /2 défaites/));
assert.equal(fait(analysePartie(jeu(), {}, [jeu({ min: 600 }), jeu({ min: 640 })]), /défaites juste avant/), undefined);
/* partie en équipe : pas de matchup, pas d'erreur */
const eq = { ...jeu(), solo: false, opp: [{}, {}] }; assert.equal(analysePartie(eq, st(30, 900)).p, null);
/* saisies */
const L = o => lireChiffres(k => o[k], 1500);
assert.equal(L({ 'a2.me': '5:30' }).v['a2.me'], 330);
assert.equal(L({ 'a2.me': '5:75' }).bad.length, 1);
assert.equal(L({ 'a2.me': '40:00' }).bad.length, 1);
assert.equal(L({ 'vil.me': 'abc' }).bad.length, 1);
assert.deepEqual([tranche('rm_1v1', 450), tranche('rm_1v1', 999), tranche('rm_1v1', 1400), tranche('qm_1v1', 1050), tranche('rm_1v1')], ['<499', '700-999', '>1400', '1000-1099', '']);
console.log('OK : analyse des parties (niveau, marges d’erreur, pistes, chiffres recopiés, séries, équipes).');
