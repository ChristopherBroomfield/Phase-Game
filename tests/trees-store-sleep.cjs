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
  await p.click('[data-a="pick"][data-v="1"]'); await p.waitForTimeout(300); await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  const toScreen = (tx,ty) => p.evaluate(([tx,ty]) => { const c = game.scene.getScene('World').cameras.main; const wx=(tx*32+16)*2, wy=(ty*32+16)*2; return [(wx - c.worldView.x)*c.zoom, (wy - c.worldView.y)*c.zoom]; }, [tx,ty]);
  const tap = async (tx,ty) => { const s = await toScreen(tx,ty); await p.mouse.click(s[0], s[1]); };
  // Find nearest mature tree to home and chop it via taps
  const tree = await p.evaluate(() => { let best=null, bd=1e9; for (let i=0;i<G.S.o.length;i++){ const o=G.S.o[i]; if(o&&o.k=='tree'&&o.g>=3){ const x=i%G.W,y=(i/G.W)|0, d=Math.hypot(x-G.P.x,y-G.P.y); if(d<bd&&d<9){bd=d;best=[x,y]} } } return best; });
  console.log('tree', JSON.stringify(tree));
  if (tree) { await tap(tree[0], tree[1]); for (let k=0;k<30;k++){ await p.waitForTimeout(300); const w = await p.evaluate(() => G.cnt('wood')); if (k==6) await p.screenshot({ path: out + '/d1-chop.png' }); if (w>=5) break; } }
  console.log('wood', await p.evaluate(() => G.cnt('wood')));
  // Walk to the pond via a tap near the store and view it
  const pond = await p.evaluate(() => [G.POND.x, G.POND.y]);
  await p.evaluate(([x,y]) => { G.P.x = x+1; G.P.y = y-4; }, pond);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + '/d2-pond-store.png' });
  // Open store by tapping it
  await p.evaluate(([x,y]) => { G.P.x = x+3; G.P.y = y-3; }, pond);
  await p.waitForTimeout(300);
  await tap(pond[0]+2, pond[1]-5); await p.waitForTimeout(1200);
  const storeOpen = await p.evaluate(() => !document.getElementById('modal').hidden && document.getElementById('sheet').textContent.includes('General store'));
  console.log('store open', storeOpen);
  await p.screenshot({ path: out + '/d3-store.png' });
  await p.click('[data-a="close"]');
  // Go home, build barrel (give wood), sleep through to next day
  await p.evaluate(() => { G.add('wood', 20); G.add('stone', 10); G.P.x = G.HOME.x; G.P.y = G.HOME.y + 2; G.S.min = 18*60; });
  await p.waitForTimeout(300);
  const hm = await p.evaluate(() => [G.HOME.x, G.HOME.y]);
  await tap(hm[0], hm[1]+1); await p.waitForTimeout(800);
  await p.click('[data-a="build"][data-v="barrel"]'); await p.waitForTimeout(300);
  await p.click('[data-a="build"][data-v="l2"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/d4-home-menu.png' });
  await p.click('[data-a="sleep"]'); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/d5-sleep-fade.png' });
  await p.waitForTimeout(1500);
  const after = await p.evaluate(() => ({ day: G.S.day, lvl: G.S.home.lvl, barrel: G.S.home.barrel, min: G.S.min|0 }));
  console.log('after sleep', JSON.stringify(after));
  await p.screenshot({ path: out + '/d6-morning.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
