const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300); await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  const scr = (x, y) => p.evaluate(([x,y]) => { const c = game.scene.getScene('World').cameras.main; return [((x*32+16)*2 - c.worldView.x)*c.zoom, ((y*32+16)*2 - c.worldView.y)*c.zoom]; }, [x,y]);
  const tapAt = async (x, y) => { const s = await scr(x, y); await p.mouse.click(s[0], s[1]); };
  await p.evaluate(() => { G.add('wood', 80); G.add('stone', 30); G.S.coins = 300; G.add('wheat', 10); G.add('potato', 5); for (const n of G.S.npcs) G.rt.R[n.id].wait = 9999; });
  const H = await p.evaluate(() => [G.HOME.x, G.HOME.y]);
  await tapAt(H[0], H[1]+1); await p.waitForTimeout(1200);
  for (const id of ['pen', 'byre', 'stable', 'rod']) { await p.click(`[data-a="build"][data-v="${id}"]`); await p.waitForTimeout(250); }
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  console.log('animals', await p.evaluate(() => G.S.animals.map(a => a.k).join(',')), 'rod', await p.evaluate(() => G.S.rod));
  // Walk over to the paddocks and look
  await p.evaluate(([hx,hy]) => { G.P.x = hx + 11; G.P.y = hy + 2; }, H);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + '/a1-paddocks.png' });
  // Feed the first sheep (tap), then shear the second (wool starts at 3)
  for (const i of [0, 1, 2, 3]) {
    const a = await p.evaluate((i) => { const a = G.S.animals[i]; G.rt.AR[i] = { wait: 999, tx: a.x, ty: a.y, moving: false }; return [a.x, a.y - 0.4]; }, i);
    await tapAt(a[0], a[1]); await p.waitForTimeout(2500);
  }
  console.log('after taps', await p.evaluate(() => JSON.stringify({ wool: G.cnt('wool'), fed: G.S.animals.map(a => a.k + ':' + a.fed + '/' + a.wool) })));
  await p.screenshot({ path: out + '/a2-feeding.png' });
  // Ride the horse: it is fed now (index 3), tap again
  const h = await p.evaluate(() => { const i = G.S.animals.findIndex(a => a.k == 'horse'); const a = G.S.animals[i]; G.rt.AR[i] = { wait: 999, tx: a.x, ty: a.y, moving: false }; return [a.x, a.y - 0.4, a.fed]; });
  if (!h[2]) { await tapAt(h[0], h[1]); await p.waitForTimeout(2500); }
  await tapAt(h[0], h[1]); await p.waitForTimeout(2500);
  console.log('riding', await p.evaluate(() => G.S.ride));
  await tapAt(...(await p.evaluate(() => [G.P.x + 3, G.P.y + 2])).map(Math.round)); await p.waitForTimeout(700);
  await p.screenshot({ path: out + '/a3-riding.png' });
  await p.evaluate(() => G.dismount());
  // Fishing at the big pond
  await p.evaluate(() => { G.P.x = G.POND.x; G.P.y = G.POND.y - 4; while (G.S.g[G.I(G.P.x, G.P.y + 1)] != 2) G.P.y++; G.S.fish = true; });
  await p.waitForTimeout(600);
  await tapAt(...(await p.evaluate(() => [G.P.x, G.P.y + 1]))); await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/a4-cast.png' });
  for (let k = 0; k < 60; k++) { const ph = await p.evaluate(() => G.rt.fishing && G.rt.fishing.ph); if (ph) break; await p.waitForTimeout(150); }
  await p.screenshot({ path: out + '/a5-bite.png' });
  // reel it in: strike whenever the marker is on the target
  await p.evaluate(() => new Promise(res => { const k0 = G.rt.fishing && G.rt.fishing.k; const step = () => { const f = G.rt.fishing; if (!f) { res(k0); return; } const r = f.reel; if (r && Math.abs(r.pos - r.c) <= r.w / 2) G.fishTap(); requestAnimationFrame(step); }; step(); })); await p.waitForTimeout(500);
  console.log('caught', await p.evaluate(() => JSON.stringify(G.S.caught)));
  // Next day: milk & manure from the fed cow
  await p.evaluate(() => { G.sleep(false); });
  await p.waitForTimeout(800);
  console.log('cow next day', await p.evaluate(() => JSON.stringify(G.S.animals.filter(a => a.k == 'cow'))));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
