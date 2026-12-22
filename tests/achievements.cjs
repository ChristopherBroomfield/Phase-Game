// Stage 9: trophies. Old saves unlock what they already have; new ones toast; the Bag tab shows progress and hides secrets.
// Usage: node tests/achievements.cjs <out dir> [width] [height] [tag]
const { chromium } = require('playwright');
const out = process.argv[2] || '.', vw = +(process.argv[3] || 390), vh = +(process.argv[4] || 844), tag = process.argv[5] || '';
const URL = process.env.GAME_URL || 'http://localhost:5173/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const toasts = () => p.evaluate(() => document.getElementById('toasts').innerText);
  let ok = true;
  const check = (name, pass, info = '') => { console.log((pass ? 'PASS ' : 'FAIL ') + name, info); if (!pass) ok = false; };

  await p.goto(URL); await p.waitForTimeout(2500);
  await p.mouse.click(vw / 2, vh / 2); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(500);

  // a new game starts with no trophies and no toast
  await p.waitForFunction(() => G.S.ach, null, { timeout: 30000 });
  check('new game has no trophies', await p.evaluate(() => Object.keys(G.S.ach).length) == 0);

  // make it look like an old save that already has some
  await p.evaluate(() => {
    const S = G.S;
    delete S.ach; delete S.stats;
    S.caught.fish = 3; S.caught.goldcarp = 1; S.caught.lobster = 1;
    S.bottles = 10; S.home.lvl = 2; S.home.solar = 1; S.home.wind = 1;
  });
  await p.waitForFunction(() => G.S.ach, null, { timeout: 30000 });
  const back = await p.evaluate(() => Object.keys(G.S.ach).sort());
  const want = ['bottles', 'dry', 'fish1', 'gold', 'grid', 'lobster'];
  check('old save unlocks what it has', JSON.stringify(back) == JSON.stringify(want), JSON.stringify(back));
  check('one quiet toast for the backlog', /already earned 6 trophies/.test(await toasts()));

  // a new trophy toasts: cook a jar of honey (counted), then the first harvest
  await p.evaluate(() => { G.add('honey', 2); G.add('jar', 1); G.cook('honeyjar'); G.stat('harv'); G.stats().kinds.potato = 1; });
  await p.waitForFunction(() => G.S.ach.harv1, null, { timeout: 30000 });
  check('first harvest toast', /Trophy: First harvest/.test(await toasts()));
  check('recipe counted', await p.evaluate(() => !!G.S.stats.cooked.honeyjar));
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/a1-unlock${tag}.png` });

  // the trophy page
  await p.click('#t-bag'); await p.waitForTimeout(300);
  await p.click('[data-a="bagtab"][data-v="tro"]'); await p.waitForTimeout(300);
  const page = await p.evaluate(() => document.getElementById('sheet').innerText);
  check('total shown', page.includes('7 / 21'));
  check('green fingers progress', page.includes('1 / 100'));
  check('full larder progress', page.includes('1 / 3'));
  check('three secrets still hidden', (page.match(/\?\?\?/g) || []).length == 3);
  check('earned secret shown', page.includes('Fine dining'));
  await p.screenshot({ path: `${out}/a2-trophies${tag}.png` });
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);

  // trophies survive a reload without another backlog toast
  await p.evaluate(() => G.save());
  await p.reload(); await p.waitForTimeout(2500);
  await p.mouse.click(vw / 2, vh / 2); await p.waitForTimeout(300);
  await p.click('[data-a="cont"]'); await p.waitForTimeout(1500);
  check('kept after reload', await p.evaluate(() => Object.keys(G.S.ach).length) == 7);
  check('no backlog toast after reload', !/already earned/.test(await toasts()));

  check('no errors', !errs.length, errs.join('\n'));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  console.log(ok ? 'ALL PASS' : 'SOME FAILED');
  await b.close();
  process.exit(ok ? 0 : 1);
})();
