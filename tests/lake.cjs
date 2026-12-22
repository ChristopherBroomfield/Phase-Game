const { chromium } = require('playwright');
const out = process.argv[2], vw = +(process.argv[3] || 900), vh = +(process.argv[4] || 640), tag = process.argv[5] || '', drawn = process.argv[6] == 'drawn';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  if (drawn) await p.addInitScript(() => localStorage.setItem('cosy-art', 'drawn'));
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2500);
  await p.mouse.click(vw/2, vh/2); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  const L = await p.evaluate(() => { G.S.min = 600; G.S.rod = 1; G.add('crabpot', 2); G.add('lobsterpot', 1); const l = G.S.lake; G.P.x = l.jx - 2; G.P.y = l.jy + 1; G.S.dog.x = l.jx - 3; G.S.dog.y = l.jy + 1;
    return { lake: l, W: G.W, H: G.H, bottle: G.S.o.findIndex(o => o && o.k == 'bottle') }; });
  console.log(JSON.stringify(L));
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${out}/l1-shore${tag}.png` });
  await p.evaluate(l => G.tapWorld((l.jx + 3) * 32 + 16, l.jy * 32 + 16), L.lake);
  await p.waitForFunction(() => G.S.rowing, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/l2-boarded${tag}.png` });
  await p.evaluate(l => G.tapWorld((l.jx + 6) * 32 + 16, (l.jy - 3) * 32 + 16), L.lake);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/l3-rowing${tag}.png` });
  await p.waitForFunction(() => !G.rt.path.length, null, { timeout: 30000 });
  console.log('rowed to', await p.evaluate(() => [G.P.x, G.P.y]));
  await p.click('#t-pot'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/l4-pots${tag}.png` });
  await p.click('[data-a="pot"][data-v="crabpot"]'); await p.waitForTimeout(300);
  await p.evaluate(() => G.castPot('lobsterpot'));
  const pots = await p.evaluate(() => G.S.o.map((o, i) => o && o.k == 'pot' ? i : -1).filter(i => i >= 0));
  console.log('pots', JSON.stringify(pots));
  // fish from the boat
  await p.evaluate(() => { G.S.fish = true; const x = Math.round(G.P.x), y = Math.round(G.P.y);
    const s = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => G.rowable(a, b)); G.tapWorld(s[0] * 32 + 16, s[1] * 32 + 16); });
  const caught = [];
  for (let k = 0; k < 4; k++) {
    await p.waitForFunction(() => G.rt.fishing && G.rt.fishing.ph == 1, null, { timeout: 30000 });
    if (k == 0) await p.screenshot({ path: `${out}/l5-bite${tag}.png` });
    caught.push(await p.evaluate(() => new Promise(res => { const k0 = G.rt.fishing && G.rt.fishing.k; const step = () => { const f = G.rt.fishing; if (!f) { res(k0); return; } const r = f.reel; if (r && Math.abs(r.pos - r.c) <= r.w / 2) G.fishTap(); requestAnimationFrame(step); }; step(); })));
    await p.waitForTimeout(400);
    await p.evaluate(() => { const x = Math.round(G.P.x), y = Math.round(G.P.y); const s = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => G.rowable(a, b)); G.tapWorld(s[0] * 32 + 16, s[1] * 32 + 16); });
  }
  await p.evaluate(() => { G.rt.fishing = null; G.S.fish = false; });
  console.log('sea catch', caught.join(','));
  // two days on: haul
  await p.evaluate(() => { G.S.day += 2; G.hooks.world(); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/l6-ready${tag}.png` });
  for (const i of pots) { await p.evaluate(i => G.tapWorld((i % G.W) * 32 + 16, Math.floor(i / G.W) * 32 + 16), i); await p.waitForTimeout(2500); }
  await p.waitForFunction(() => !G.S.o.some(o => o && o.k == 'pot'), null, { timeout: 30000 }).catch(() => console.log('pots still out'));
  console.log('after haul', JSON.stringify(await p.evaluate(() => ({ crab: G.cnt('crab'), lobster: G.cnt('lobster'), seaweed: G.cnt('seaweed'), crabpot: G.cnt('crabpot'), lobsterpot: G.cnt('lobsterpot') }))));
  // row back and land on the jetty
  await p.evaluate(l => G.tapWorld((l.jx + 1) * 32 + 16, l.jy * 32 + 16), L.lake);
  await p.waitForFunction(() => !G.S.rowing, null, { timeout: 40000 });
  await p.waitForTimeout(800);
  console.log('landed', JSON.stringify(await p.evaluate(() => ({ P: [G.P.x, G.P.y], boat: G.S.o.findIndex(o => o && o.k == 'boat') }))));
  await p.screenshot({ path: `${out}/l7-landed${tag}.png` });
  // the bottle
  const bi = await p.evaluate(() => G.S.o.findIndex(o => o && o.k == 'bottle'));
  await p.evaluate(i => G.tapWorld((i % G.W) * 32 + 16, Math.floor(i / G.W) * 32 + 16), bi);
  await p.waitForFunction(() => !document.getElementById('modal').hidden, null, { timeout: 30000 });
  await p.screenshot({ path: `${out}/l8-bottle${tag}.png` });
  await p.click('[data-a="throwb"]'); await p.waitForTimeout(400);
  console.log('bottles', await p.evaluate(() => G.S.bottles));
  // winter: the lake stays open
  await p.evaluate(() => { G.S.day = 16; G.hooks.world(); });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/l9-winter${tag}.png` });
  // an old save without the lake gets one, with neighbour plots moved along
  const mig = await p.evaluate(() => {
    const S = JSON.parse(JSON.stringify(G.S)), oW = S.W - 12, x0 = S.lake.x0, H = S.H;
    const g = [], o = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < oW; x++) { g.push(S.g[y * S.W + x]); o.push(S.o[y * S.W + x]); }
    for (const n of S.npcs) n.plots = n.plots.map(i => (i % S.W) + Math.floor(i / S.W) * oW);
    const before = S.npcs[0].plots.slice(0, 3).map(i => [i % oW, Math.floor(i / oW)]);
    S.g = g; S.o = o; S.W = oW; delete S.lake; delete S.rowing;
    localStorage.setItem('cosy-smallholding-phaser-v1', JSON.stringify(S));
    G.load();
    const after = G.S.npcs[0].plots.slice(0, 3).map(i => [i % G.W, Math.floor(i / G.W)]);
    return { oW, W: G.W, lake: G.S.lake, before, after, plotOk: G.S.npcs[0].plots.every(i => G.S.g[i] == 3) };
  });
  console.log('migrate', JSON.stringify(mig));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
