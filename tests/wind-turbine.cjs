const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { G.S.coins = 500; G.S.home.lvl = 3; for (const id of ['solar','solar','wind','batt','toilet']) G.buyUtil(id); G.S.wind = 2; G.S.home.charge = 9; G.hooks.world(); G.P.x = G.HOME.x + 3; G.P.y = G.HOME.y + 1; G.S.min = 1150; });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: process.argv[2] + '/k7-turbine.png' });
  console.log(await p.evaluate(() => { const g = G.S.o[G.I(G.HOME.x, G.HOME.y + 1)]; return JSON.stringify(G.actionAt(G.HOME.x + 2, G.HOME.y - 1)); }));
  await b.close();
})();
