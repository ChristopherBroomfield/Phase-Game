const { chromium, devices } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/'));
  await p.waitForTimeout(2500);
  await p.tap('#screen'); await p.waitForTimeout(300);
  await p.tap('[data-a="pick"][data-v="1"]'); await p.waitForTimeout(300); await p.tap('[data-a="go"]'); await p.waitForTimeout(500);
  await p.tap('[data-a="close"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { G.S.min = 19*60; });
  // tap-to-walk on a grass tile to the right
  const s = await p.evaluate(() => { const c = game.scene.getScene('World').cameras.main; const tx=G.P.x+2, ty=G.P.y+3; const wx=(tx*32+16)*2, wy=(ty*32+16)*2; return [(wx - c.worldView.x)*c.zoom*game.scale.zoom, (wy - c.worldView.y)*c.zoom*game.scale.zoom, tx, ty]; });
  await p.touchscreen.tap(s[0], s[1]);
  await p.waitForTimeout(1800);
  const pos = await p.evaluate(() => [G.P.x, G.P.y]);
  console.log('target', s[2], s[3], 'now at', JSON.stringify(pos), 'canvas', await p.evaluate(() => [game.canvas.width, game.canvas.height, game.canvas.style.width]));
  await p.screenshot({ path: out + '/f1-iphone.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
