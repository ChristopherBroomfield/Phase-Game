// Stage 10: reeling. Hits reel a fish in, misses let it pull back, three misses lose it; rarer fish fight harder;
// difficulty changes the bar; pausing freezes it; Space strikes; landing a very rare fish cleanly earns Clean catch.
// Usage: node tests/reeling.cjs <out dir> [width] [height] [tag]
const { chromium } = require('playwright');
const out = process.argv[2] || '.', vw = +(process.argv[3] || 390), vh = +(process.argv[4] || 844), tag = process.argv[5] || '';
const URL = process.env.GAME_URL || 'http://localhost:5173/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  let ok = true;
  const check = (name, pass, info = '') => { console.log((pass ? 'PASS ' : 'FAIL ') + name, info); if (!pass) ok = false; };
  const toasts = () => p.evaluate(() => document.getElementById('toasts').innerText);

  await p.goto(URL); await p.waitForTimeout(2500);
  await p.mouse.click(vw / 2, vh / 2); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="1"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(500);
  await p.waitForFunction(() => G.S.ach, null, { timeout: 30000 });

  // stand by the pond with a rod and cast until a fish bites
  const cast = async () => {
    await p.evaluate(() => {
      G.rt.fishing = null; G.S.rod = 1; G.S.fish = true; G.P.en = 100;
      G.P.x = G.POND.x; G.P.y = G.POND.y - 4; while (G.S.g[G.I(G.P.x, G.P.y + 1)] != 2) G.P.y++;
      G.tapWorld(G.P.x * 32 + 16, (G.P.y + 1) * 32 + 16);
    });
    await p.waitForFunction(() => G.rt.fishing && G.rt.fishing.ph == 1, null, { timeout: 30000 });
  };
  // replace what's on the line with a known fish, using the game's own tier for it
  const setFish = (k, d) => p.evaluate(([k, d]) => {
    const f = G.rt.fishing, t = G.REEL_TIERS[G.reelTier(k)];
    f.k = k; f.reel = { pos: 0, dir: 1, speed: t.speed * [0.8, 1, 1.2][d], c: 0.5, w: t.w * [1.25, 1, 0.8][d], hits: 0, need: t.need, miss: 0, clean: true };
  }, [k, d]);
  const hit = () => p.evaluate(() => { const r = G.rt.fishing.reel; r.pos = r.c; G.fishTap(); });
  const miss = () => p.evaluate(() => { const r = G.rt.fishing.reel; r.pos = r.c > 0.5 ? 0 : 1; G.fishTap(); });
  const reel = () => p.evaluate(() => G.rt.fishing && G.rt.fishing.reel && { ...G.rt.fishing.reel });

  // tiers
  const tiers = await p.evaluate(() => ['boot', 'seaweed', 'fish', 'mackerel', 'trout', 'prawn', 'pike', 'squid', 'goldcarp', 'octopus'].map(k => G.reelTier(k) + ':' + G.REEL_TIERS[G.reelTier(k)].need));
  check('hits needed by tier', tiers.join(',') == 'junk:1,junk:1,common:2,common:2,uncommon:3,uncommon:3,rare:4,rare:4,veryrare:5,veryrare:5', tiers.join(','));

  // a real bite shows the bar, and the marker sweeps
  await cast();
  await p.waitForTimeout(400);
  const shown = await p.evaluate(() => !document.getElementById('reel').hidden);
  check('bar shows on a bite', shown);
  const a = (await reel()).pos; await p.waitForTimeout(500); const b2 = (await reel()).pos;
  check('marker sweeps', a != b2, a + ' -> ' + b2);
  const w = await p.evaluate(() => { const f = G.rt.fishing; return [f.reel.w, G.REEL_TIERS[G.reelTier(f.k)].w]; });
  check('medium uses the tier width', Math.abs(w[0] - w[1]) < 1e-9, JSON.stringify(w));
  await p.screenshot({ path: `${out}/r1-reeling${tag}.png` });

  // pausing freezes the bar
  await p.click('#pause'); const p1 = (await reel()).pos; await p.waitForTimeout(1200); const p2 = (await reel()).pos;
  check('pause freezes the marker', p1 == p2, p1 + ' / ' + p2);
  await p.keyboard.press('p'); await p.waitForTimeout(300);

  // Space strikes
  await setFish('trout', 1);
  await p.evaluate(() => { const r = G.rt.fishing.reel; r.speed = 0; r.pos = r.c; });
  await p.keyboard.press(' '); await p.waitForTimeout(200);
  check('Space strikes', (await reel()).hits == 1);

  // a miss pulls back; three misses lose it
  await setFish('pike', 1);
  await hit(); await hit();
  await miss();
  let r = await reel();
  check('a miss pulls back one step', r.hits == 1 && r.miss == 1, JSON.stringify([r.hits, r.miss]));
  await miss(); await miss();
  check('three misses lose it', await p.evaluate(() => G.rt.fishing == null));
  check('big fish getaway message', /Something big got away/.test(await toasts()));

  // junk: one hit
  await cast(); await setFish('boot', 1); await hit();
  check('boot needs one hit', await p.evaluate(() => G.rt.fishing == null));

  // a golden carp with a miss lands but isn't clean
  await cast(); await setFish('goldcarp', 1);
  await miss(); for (let k = 0; k < 6 && (await reel()); k++) await hit();
  check('carp landed after a miss', await p.evaluate(() => G.S.caught.goldcarp == 1));
  check('not clean after a miss', await p.evaluate(() => !(G.S.stats && G.S.stats.clean)));

  // a clean octopus earns the trophy
  await cast(); await setFish('octopus', 1);
  for (let k = 0; k < 5; k++) await hit();
  check('octopus landed in 5 clean hits', await p.evaluate(() => G.S.caught.octopus == 1 && G.rt.fishing == null));
  await p.waitForFunction(() => G.S.ach.clean, null, { timeout: 30000 });
  check('Clean catch toast', /Trophy: Clean catch/.test(await toasts()));
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/r2-clean${tag}.png` });
  await p.click('#t-bag'); await p.waitForTimeout(300);
  await p.click('[data-a="bagtab"][data-v="tro"]'); await p.waitForTimeout(300);
  check('trophy page counts 21', (await p.evaluate(() => document.getElementById('sheet').innerText)).includes('/ 21'));
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);

  // difficulty changes width and speed, not hits
  for (const [d, wf, sf] of [[0, 1.25, 0.8], [2, 0.8, 1.2]]) {
    await p.evaluate(d => { G.S.diff = d; }, d);
    await cast();
    const v = await p.evaluate(() => { const f = G.rt.fishing, t = G.REEL_TIERS[G.reelTier(f.k)]; return [f.reel.w / t.w, f.reel.speed / t.speed, f.reel.need == t.need]; });
    check(['Easy', '', 'Hard'][d] + ' bar', Math.abs(v[0] - wf) < 1e-9 && Math.abs(v[1] - sf) < 1e-9 && v[2], JSON.stringify(v));
  }
  await p.evaluate(() => { G.S.diff = 1; G.rt.fishing = null; });
  await p.waitForTimeout(300);
  check('bar hides when done', await p.evaluate(() => document.getElementById('reel').hidden));

  check('no errors', !errs.length, errs.join('\n'));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  console.log(ok ? 'ALL PASS' : 'SOME FAILED');
  await b.close();
  process.exit(ok ? 0 : 1);
})();
