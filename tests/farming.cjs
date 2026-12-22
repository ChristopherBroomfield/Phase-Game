const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/'));
  await p.evaluate(() => localStorage.clear());
  await p.reload(); await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300); await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(500);
  // Gameplay: till 3 tiles, plant, water via the real tap flow
  const tile = async (tx, ty) => { const s = await p.evaluate(([tx,ty]) => { const c = game.scene.getScene('World').cameras.main; const k = 1; const wx=(tx*32+16)*2, wy=(ty*32+16)*2; const sx=(wx - c.worldView.x)*c.zoom, sy=(wy - c.worldView.y)*c.zoom; return [sx, sy]; }, [tx,ty]); await p.mouse.click(s[0], s[1]); };
  const H = await p.evaluate(() => [G.HOME.x, G.HOME.y]);
  await p.click('#t-hoe');
  for (let k=0;k<3;k++) await tile(H[0]+1+k, H[1]+4);
  await p.waitForTimeout(3500);
  await p.click('#t-hoe');
  for (let k=0;k<3;k++) await tile(H[0]+1+k, H[1]+4);
  await p.waitForTimeout(2500);
  const st = await p.evaluate(([hx,hy]) => [0,1,2].map(k => { const o = G.S.o[G.I(hx+1+k, hy+4)]; return [G.S.g[G.I(hx+1+k,hy+4)], o && o.k, o && o.t, o && o.w]; }), H);
  console.log('tilled/planted', JSON.stringify(st));
  await p.screenshot({ path: out + '/c3-planted.png' });
  // Dusk
  await p.evaluate(() => { G.S.min = 18.6*60; });
  await p.waitForTimeout(800); await p.screenshot({ path: out + '/c4-dusk.png' });
  // Night
  await p.evaluate(() => { G.S.min = 22*60; });
  await p.waitForTimeout(800); await p.screenshot({ path: out + '/c5-night.png' });
  // Rain, day
  await p.evaluate(() => { G.S.min = 11*60; G.S.rain = true; });
  await p.waitForTimeout(1500); await p.screenshot({ path: out + '/c6-rain.png' });
  // Autumn
  await p.evaluate(() => { G.S.rain = false; G.S.day = 11; });
  await p.waitForTimeout(2500); await p.screenshot({ path: out + '/c7-autumn.png' });
  // Winter snow
  await p.evaluate(() => { G.S.rain = true; G.S.day = 16; });
  await p.waitForTimeout(2500); await p.screenshot({ path: out + '/c8-winter.png' });
  // Cottage + summer night with chimney smoke & fireflies near pond
  await p.evaluate(() => { G.S.rain = false; G.S.day = 6; G.S.home.lvl = 4; G.S.min = 21.5*60; G.hooks.world(); });
  await p.waitForTimeout(3000); await p.screenshot({ path: out + '/c9-cottage-night.png' });
  const fps = await p.evaluate(() => Math.round(game.loop.actualFps));
  console.log('fps', fps);
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
