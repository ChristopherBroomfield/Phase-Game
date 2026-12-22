const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2500);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (const n of G.S.npcs) G.rt.R[n.id].wait = 9999; G.P.x = G.HOME.x + 3; G.P.y = G.HOME.y + 2; G.S.min = 700; });
  for (const lvl of [1, 2, 3, 4]) {
    await p.evaluate(l => { G.S.home.lvl = l; G.hooks.world(); }, lvl);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${out}/ph-l${lvl}.png`, clip: { x: 150, y: 150, width: 500, height: 380 } });
  }
  await p.evaluate(() => { G.S.min = 1290; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/ph-night.png` });
  await p.evaluate(() => { G.S.min = 700; G.S.dog.coat = '#2e2a28'; G.S.dog.patch = '#f3ede2'; G.S.dog.ears = 1; G.hooks.world(); const d = Object.values(G.ND)[0]; G.P.x = d.hx + 2; G.P.y = d.hy + 3; G.S.dog.x = d.hx + 3; G.S.dog.y = d.hy + 3; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/ph-neighbour.png` });
  await p.evaluate(() => { G.P.x = G.POND.x + 2; G.P.y = G.POND.y - 3; });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/ph-store.png` });
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
