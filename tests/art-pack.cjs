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
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/pk0-creator.png' });
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  console.log('pack', await p.evaluate(() => !!game.textures.exists('tinyfarm')));
  await p.evaluate(() => {
    G.S.coins = 900; G.add('wood', 200); G.add('stone', 100);
    for (const n of G.S.npcs) G.rt.R[n.id].wait = 9999;
    for (const id of ['pen', 'byre', 'barrel', 'l2']) G.build(id);
    const l = G.land(); let k = 0;
    for (let y = l.y0; y <= l.y0 + 2; y++) for (let x = l.x0 + 1; x <= l.x0 + 6; x++) {
      const t = ['potato', 'carrot', 'wheat'][(y - l.y0)]; G.S.g[G.I(x, y)] = 3;
      G.S.o[G.I(x, y)] = { k: 'crop', t, s: [0, 1, 2, 9, 9, 1][x - l.x0 - 1], w: (k++ % 2), d: 0, own: 'p' };
    }
    G.hooks.world();
    G.P.x = G.HOME.x + 5; G.P.y = G.HOME.y + 2;
  });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/pk1-farm.png' });
  await p.evaluate(() => { G.P.x = G.POND.x; G.P.y = G.POND.y - 4; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + '/pk2-pond.png' });
  await p.evaluate(() => { G.S.day = 16; G.P.x = G.HOME.x + 5; G.P.y = G.HOME.y + 2; });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/pk3-winter.png' });
  await p.evaluate(() => { G.S.day = 11; });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/pk4-autumn.png' });
  // switch to drawn and back
  await p.click('#t-bag'); await p.waitForTimeout(250);
  await p.click('[data-a="artsw"]'); await p.waitForTimeout(3000);
  console.log('after switch pack?', await p.evaluate(() => !!game.textures.exists('tinyfarm')), await p.evaluate(() => localStorage.getItem('cosy-art')));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
