const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="1"]'); await p.waitForTimeout(300); await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { const [a, b2] = G.S.npcs; for (const [n, dx, bub] of [[a, 2, '🪓'], [b2, -2, null]]) { const R = G.rt.R[n.id]; R.wait = 999; R.path = []; R.task = null; n.x = G.P.x + dx; n.y = G.P.y; R.bub = bub ? { t: bub, ttl: 999 } : null; } b2.req = { it: 'carrot', q: 2, d: 1 }; G.rt.DR.bub = { t: '🐾', ttl: 999 }; });
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/n4-bubbles.png', clip: { x: 250, y: 180, width: 400, height: 200 } });
  await b.close();
})();
