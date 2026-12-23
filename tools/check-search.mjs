import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const data = JSON.parse(read('data/index.json'));
const civs = JSON.parse(read('data/civs.json')).civs;
const sandbox = vm.createContext({console, data, civs, document:{addEventListener(){}}, location:{hash:'#/'}, fetch:async()=>({ok:true,json:async()=>data})});
const run = code => vm.runInContext(code,sandbox);
for (const p of ['js/core.js','js/nav.js','js/entrainement.js','js/vues.js','js/aom.js','js/aoe1.js','js/aoe2.js','js/aoe3.js','js/jeux.js']) run(read(p));
run("D.civs=civs; D.bySlug=Object.fromEntries(civs.map(c=>[c.slug,c])); function favs(){return [];} function tile(h,i,t,d){return h;} function eUrl(t,id,c){return '#/e/'+t+'/'+id+'/'+c;}");
for (const [q, expected] of [['lancier','Lancier'],['lansier','Lancier'],['lancire','Lancier'],['francais','Français'],['saint empire','Saint-Empire romain germanique']]) {
  const hits = await run('runQuery('+JSON.stringify(q)+')');
  assert.equal(hits[0]?.n,expected, q);
}
assert.equal((await run("runQuery('zzzzzzzzzz')")).length,0);
assert.equal((await run("runQuery('---')")).length,0);
assert.equal(run("navKey('contres','francais')"),'counter');
assert.equal(run("navKey('comparer','civs')"),'cmpc');
assert((await run("viewRecherche('lancier')")).includes('search-kind-unite'));
assert(run('viewHome()').includes('Choisir ma civilisation'));
run("store.get=(k,d)=> k==='lastBuild'?{civ:'francais',id:'deux-forums',name:'Deux forums',training:true}:d;");
assert(run('viewHome()').includes('#/bo/francais/build/deux-forums/entrainement'));
console.log('OK : recherche sur '+data.e.length+' entrées, fautes, accents, catégories, navigation et dernier build.');
