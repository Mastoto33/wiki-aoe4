// Tests sans navigateur : données, routes, rendu et logique du mode entraînement.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const civs = JSON.parse(read('data/civs.json')).civs;
const fiches = Object.fromEntries(civs.filter(c => c.fiche).map(c => [c.slug, JSON.parse(read(`data/fiches/${c.slug}.json`))]));
let now = 1000, activeRoot = null, timerId = 0;
const nodes = new Map(), intervals = new Set();
const stub = () => ({ textContent: '', innerHTML: '', value: 0, disabled: false });
const document = { addEventListener() {}, querySelector(s) { return s === '[data-bo-train]' ? activeRoot : null; } };
const sandbox = vm.createContext({ console, document, Date: class extends Date { static now() { return now; } }, setInterval() { const id = ++timerId; intervals.add(id); return id; }, clearInterval(id) { intervals.delete(id); }, fiches, civs, activeRoot: null });
const exec = code => vm.runInContext(code, sandbox);
for (const p of ['js/core.js', 'js/vues.js', 'js/nav.js', 'js/entrainement.js']) exec(read(p));
exec(`D.civs = civs; D.bySlug = Object.fromEntries(civs.map(c => [c.slug,c])); D.fiches = fiches;
  D.meta = { patch: { date: '2026-12-01', nom: 'Patch 17.1' } };
  fiche = async slug => D.fiches[slug]; dbCiv = async () => ({});
  function gameIcons() { return ''; } const legend = '<div>legend</div>'; function vils() { return '<div>vils</div>'; }`);
let n = 0;
for (const c of civs.filter(c => c.fiche)) {
  for (const b of fiches[c.slug].bo) {
    sandbox.c = c; sandbox.b = b;
    const url = exec('buildUrl(c.slug,b.id)');
    assert.equal(url, `#/bo/${c.slug}/build/${b.id}`);
    const exact = await exec("viewBO(c.slug,'build',b.id)");
    assert(exact.includes(`id="bo-${b.id}"`), url);
    assert.equal((exact.match(/<details class="boacc"/g) || []).length, 1, url);
    assert(exact.includes(url + '/entrainement'), url);
    const training = await exec("viewBO(c.slug,'build',b.id,'entrainement')");
    assert(training.includes('data-bo-train'), url);
    assert(training.includes('data-bo-progress'), url);
    assert(training.includes(`href="${url}"`), url);
    const old = await exec('viewBO(c.slug)');
    assert.equal((old.match(/<details class="boacc"/g) || []).length, fiches[c.slug].bo.length);
    assert.equal(exec("hitUrl({k:'bo',c:[c.slug],sc:'bo-'+b.id,u:'#/bo/'+c.slug})"), url);
    nodes.clear();
    activeRoot = { dataset: { boCiv: c.slug, boId: b.id }, querySelector(k) { if (!nodes.has(k)) nodes.set(k, stub()); return nodes.get(k); } };
    exec('mountBuildTraining()');
    assert.equal(nodes.get('[data-bo-count]').textContent, `Étape 1 sur ${b.etapes.length}`);
    for (let i=0;i<b.etapes.length;i++) {
      const expected = exec(`esc(b.etapes[${i}].txt)`);
      assert(nodes.get('[data-bo-step]').innerHTML.includes(expected), url+' step '+i);
      exec("buildTrainingAction('next')");
    }
    assert.equal(nodes.get('[data-bo-count]').textContent, 'Build terminé');
    exec("buildTrainingAction('next')");
    assert.equal(nodes.get('[data-bo-count]').textContent,`Étape 1 sur ${b.etapes.length}`);
    exec("buildTrainingAction('timer')");
    now+=3700;
    exec("buildTrainingAction('timer')");
    assert.equal(nodes.get('[data-bo-clock]').textContent,'00:03');
    exec("buildTrainingAction('reset')");
    assert.equal(nodes.get('[data-bo-clock]').textContent,'00:00');
    exec("buildTrainingAction('timer'); clearBuildTraining()");
    assert.equal(intervals.size,0);
    n++;
  }
}
sandbox.c = civs[0];
assert((await exec("viewBO(c.slug,'build','inconnu')")).includes('Build introuvable'));
console.log(`OK : ${n} builds réels, liens directs, anciens catalogues, toutes les étapes, fin/reprise, chronomètre et nettoyage des timers.`);
