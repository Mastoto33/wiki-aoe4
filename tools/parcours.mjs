// Parcours utilisateur : ce que l'on garde en changeant de page (étape, chronomètre, filtres, défilement),
// les liens directs, l'inversion d'un duel, la rubrique active du menu, sur ordinateur, tablette et mobile.
// Usage : python3 -m http.server 8000 (à la racine), puis node tools/parcours.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.error('Playwright introuvable : npm i -g playwright (puis npx playwright install chromium)'); process.exit(2); }

const BASE = process.env.BASE || 'http://localhost:8000/';
const FORMATS = [
  ['ordinateur clair', { viewport: { width: 1440, height: 900 } }, 'light'],
  ['tablette sombre', { viewport: { width: 820, height: 1180 }, hasTouch: true }, 'dark'],
  ['tablette couchée', { viewport: { width: 1180, height: 820 }, hasTouch: true }, 'light'],
  ['mobile sombre', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, 'dark'],
];
/* une page de chaque sorte, pour les deux thèmes et les tablettes (smoke.mjs ouvre toutes les autres) */
const PAGES = ['', 'jeux', 'civs', 'civ/japonais', 'civ/japonais/bo', 'civ/japonais/matchups', 'bo/delhi/build/elephants', 'bo/horde-or/build/cavalerie-precoce', 'matchups/japonais/francais', 'contres/francais/anglais/2', 'comparer/civs/japonais/francais', 'savoir/glossaire', 'guide', 'profil', 'db/francais',
  'aom', 'aom/dieu/zeus', 'aom/comparer', 'aoe1', 'aoe1/civ/grecs', 'aoe1/comparer/civs/grecs/romains', 'aoe2', 'aoe2/civs/europe', 'aoe2/civ/francs', 'aoe2/comparer/civs/francs/goths', 'aoe3', 'aoe3/civs', 'aoe3/civ/francais/metropole', 'aoe3/comparer/civs/francais/ottomans'];

const fails = [], ko = m => fails.push(m);
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
/* les formats sont indépendants : ils passent en même temps */
await Promise.all(FORMATS.map(async ([nom, opts, theme]) => {
  const ctx = await browser.newContext(opts);
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  await ctx.addInitScript(t => localStorage.setItem('codex.theme', JSON.stringify(t)), theme);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => ko(`${nom} ${page.url().slice(BASE.length)} : ${e.message}`));
  const aller = async r => { await page.goto(BASE + '#/' + r); await page.waitForFunction(() => document.querySelector('#view h1')); await page.waitForTimeout(150); };
  const hash = () => new URL(page.url()).hash;
  const etape = async (quoi, f) => { try { await f(); } catch (e) { ko(`${nom} ${quoi} : ${String(e.message).split('\n')[0]}`); } };

  for (const r of PAGES) await etape('#/' + r, async () => {
    await aller(r);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) ko(`${nom} #/${r} : débordement horizontal`);
    if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) ko(`${nom} #/${r} : thème non appliqué`);
  });

  await etape('inverser un duel', async () => {
    await aller('matchups/delhi/francais');
    const lireVerdict = () => page.locator('.vsban .verd').first().innerText();
    const avant = await lireVerdict();
    await page.locator('[data-swap]').first().click();
    await page.waitForURL(/#\/matchups\/francais\/delhi/);
    await page.waitForTimeout(200);
    const apres = await lireVerdict(), miroir = { Favorable: 'Difficile', Difficile: 'Favorable' };
    if ((miroir[avant] || avant) !== apres) ko(`${nom} duel inversé : ${avant} devient ${apres}`);
  });
  await etape('build conseillé depuis le verdict', async () => {
    await aller('matchups/delhi/francais');
    await page.locator('.vsban a[href*="/build/"]').first().click();
    await page.waitForSelector('details[open][id^="bo-"]');
  });
  for (const r of ['comparer/civs/japonais/francais', 'aom/comparer/hoplite/turma', 'aoe1/comparer/civs/grecs/romains', 'aoe2/comparer/civs/francs/goths', 'aoe3/comparer/civs/chinois/lakotas']) await etape('inverser ' + r, async () => {
    await aller(r);
    const p = r.split('/'), attendu = '#/' + [...p.slice(0, -2), p.at(-1), p.at(-2)].join('/');
    await page.locator('[data-swap]').first().click();
    await page.waitForTimeout(250);
    if (hash() !== attendu) ko(`${nom} inverser ${r} : ${hash()}`);
  });

  await etape('entraînement conservé', async () => {
    await aller('bo/francais/build/deux-forums/entrainement');
    await page.locator('[data-bo-action="next"]').click(); await page.locator('[data-bo-action="next"]').click();
    await page.locator('[data-bo-action="timer"]').click();
    await page.waitForTimeout(1300);
    await page.locator('.bo-train-modes a').first().click();
    await page.waitForSelector('#bo-deux-forums[open] .step.ici');
    if (await page.locator('#bo-deux-forums .step').nth(2).getAttribute('aria-current') !== 'step') ko(`${nom} tableau : l'étape 3 n'est pas repérée`);
    await page.waitForTimeout(1100);
    await page.locator('#bo-deux-forums a[href$="/entrainement"]').first().click();
    await page.waitForSelector('[data-bo-train]');
    if (!(await page.locator('[data-bo-count]').innerText()).startsWith('Étape 3 ')) ko(`${nom} entraînement : étape perdue au retour du tableau`);
    const s = (await page.locator('[data-bo-clock]').innerText()).split(':').reduce((a, x) => a * 60 + +x, 0);
    if (s < 2) ko(`${nom} entraînement : le chronomètre est reparti de zéro (${s} s)`);
  });

  await etape('glossaire : lien direct', async () => {
    await aller('savoir/glossaire');
    const slug = (await page.locator('[id^="mot-"]').nth(20).getAttribute('id')).slice(4);
    await aller('civs'); await aller('savoir/glossaire/' + slug);
    await page.waitForSelector(`#mot-${slug}.vise`);
    if (!(await page.locator('#mot-' + slug).evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }))) ko(`${nom} glossaire : « ${slug} » hors de l'écran`);
  });
  await etape('glossaire depuis la recherche', async () => {
    await aller('civs');
    const s = page.locator('[data-search] input:visible').first();
    await s.fill('fast castle'); await page.waitForSelector('.results .hit');
    const h = page.locator('.results a[href^="#/savoir/glossaire/"]').first();
    if (await h.count()) { await h.click(); await page.waitForSelector('.vise'); } else await s.press('Escape');
  });

  await etape('Retour garde filtre et défilement', async () => {
    await aller('db/francais');
    await page.locator('[data-dbage="2"]').click();
    await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(200);
    const y = await page.evaluate(() => scrollY);
    await page.locator('[data-dblist] [data-dbi]').nth(4).evaluate(a => a.click());
    await page.locator('[data-modal] a[href^="#/e/"]').first().click();
    await page.waitForURL(u => u.hash !== '#/db/francais');
    await page.waitForTimeout(250);
    await page.locator('[data-back]').first().click();
    await page.waitForURL(/#\/db\/francais/);
    await page.waitForTimeout(400);
    if (!(await page.locator('[data-dbage="2"]').getAttribute('class')).includes('on')) ko(`${nom} base de données : filtre d'âge perdu au Retour`);
    const y2 = await page.evaluate(() => scrollY);
    if (Math.abs(y2 - y) > 60) ko(`${nom} base de données : défilement perdu au Retour (${y} puis ${y2})`);
  });
  /* une liste filtrée de chaque autre jeu, puis une fiche, puis Retour */
  for (const [liste, lien] of [['aom/dieux/grecs', '#/aom/dieu/'], ['aoe1/contres/4/10', '#/aoe1/e/'], ['aoe2/civs/afrique', '#/aoe2/civ/'], ['aoe3/bo/ff', '#/aoe3/']]) await etape('Retour vers ' + liste, async () => {
    await aller(liste);
    await page.locator(`#view a[href^="${lien}"]`).last().evaluate(a => a.click());
    await page.waitForFunction(h => location.hash !== h, '#/' + liste);
    await page.waitForTimeout(250);
    await page.locator('[data-back]').first().click();
    await page.waitForTimeout(350);
    if (hash() !== '#/' + liste) ko(`${nom} Retour vers ${liste} : arrivé sur ${hash()}`);
  });

  /* une seule rubrique active, la bonne */
  if (opts.viewport.width > 1000) for (const [r, href] of [['bo/francais/build/deux-forums', '#/bo'], ['bo/japonais', '#/bo'], ['matchups/japonais/francais', '#/matchups'], ['comparer/civs/japonais/francais', '#/comparer/civs'], ['comparer', '#/comparer'], ['savoir/glossaire', '#/savoir/glossaire'], ['savoir', '#/savoir'], ['aom/dieu/zeus', '#/aom/dieux'], ['aoe2/civ/francs', '#/aoe2/civs'], ['aoe3/comparer/civs', '#/aoe3/comparer/civs']]) await etape('menu ' + r, async () => {
    await aller(r);
    const on = await page.locator('.side a[aria-current="page"], .side nav a.on').evaluateAll(l => [...new Set(l.map(a => a.getAttribute('href')))]);
    if (on.length !== 1 || on[0] !== href) ko(`${nom} menu sur #/${r} : ${on.join(', ') || 'aucune rubrique'} (attendu ${href})`);
  });
  await ctx.close();
}));
await browser.close();
console.log(fails.length ? `ÉCHEC (${fails.length}) :\n` + fails.join('\n') : `OK : parcours testés sur ${FORMATS.length} formats, thèmes clair et sombre`);
process.exit(fails.length ? 1 : 0);
