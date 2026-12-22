const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  p.on('requestfailed', r => errs.push('reqfail: ' + r.url()));
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2500);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  await p.evaluate(() => {
    for (const n of G.S.npcs) G.rt.R[n.id].wait = 9999;
    for (const k of ['wood','stone','coins']) G.add(k, 500);
    G.build('well'); G.build('hive'); G.S.home.honey = 1;
    for (const u of ['solar','solar','toilet','batt','wind']) G.buyUtil(u);
    G.P.x = G.HOME.x + 2; G.P.y = G.HOME.y + 1; G.S.min = 700; G.hooks.world();
  });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/pm-home.png` });
  for (const [d, nm] of [[1,'spring'],[8,'summer'],[13,'autumn'],[18,'winter']]) {
    await p.evaluate(d => { G.S.day = d; G.P.x = G.POND.x; G.P.y = G.POND.y + 1; G.hooks.world(); }, d);
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/pm-pond-${nm}.png` });
  }
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
