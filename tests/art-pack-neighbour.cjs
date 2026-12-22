const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2500);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="sw"][data-v="p|shirt|#a8443a"]'); await p.waitForTimeout(100);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { const n = G.S.npcs[0], d = G.ND[n.id]; for (const m of G.S.npcs) G.rt.R[m.id].wait = 9999; G.P.x = d.hx + 2; G.P.y = d.hy + 3; n.x = d.hx + 3; n.y = d.hy + 3; G.S.min = 900; });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: process.argv[2] + '/pk5-neighbour.png' });
  await b.close();
})();
