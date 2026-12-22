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
  await p.evaluate(() => { G.S.min = 600; G.S.coins = 200; G.add('bread', 3); G.add('honey', 4); G.add('ticket', 1); G.P.x = G.S.st.x; G.P.y = G.H - 3; });
  const farmWH = await p.evaluate(() => [G.W, G.H]);
  await p.evaluate(() => G.board());
  // wait for the train to arrive rather than a fixed time: headless runs can be slow
  await p.waitForFunction(() => G.S.city && G.W == 22, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/c1-arrive${tag}.png` });
  console.log('arrived', JSON.stringify(await p.evaluate(() => ({ city: G.S.city, W: G.W, H: G.H, P: [G.P.x, G.P.y], min: G.S.min }))));
  // saving in the city keeps the farm map
  const sv = await p.evaluate(() => { G.save(); const s = JSON.parse(localStorage.getItem('cosy-smallholding-phaser-v1')); return [s.W, s.H, s.g.length, s.city]; });
  console.log('save', JSON.stringify(sv), 'farm', JSON.stringify(farmWH));
  // walk to the vendor
  await p.evaluate(() => G.tapWorld(6 * 32 + 16, 10 * 32 + 10));
  await p.waitForTimeout(4500);
  await p.screenshot({ path: `${out}/c2-vendor${tag}.png` });
  console.log('market open', await p.evaluate(() => !document.getElementById('modal').hidden));
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/c3-green${tag}.png` });
  // walk to the café and sit down
  await p.evaluate(() => G.tapWorld(13 * 32 + 16, 5 * 32 + 16));
  await p.waitForTimeout(6000);
  console.log('sat', JSON.stringify(await p.evaluate(() => ({ sit: G.rt.sit, P: [G.P.x, G.P.y] }))));
  await p.click('#c-coffee'); await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/c4-seated${tag}.png` });
  await p.click('#c-phone'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/c5-phone${tag}.png` });
  const who = await p.evaluate(() => G.S.npcs[0].id);
  await p.click(`[data-a="ring"][data-v="${who}"]`); await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/c6-called${tag}.png` });
  await p.waitForTimeout(8000);
  await p.screenshot({ path: `${out}/c7-walking${tag}.png` });
  await p.waitForFunction(() => G.rt.guest && G.rt.guest.st == 'sit', null, { timeout: 90000 });
  await p.waitForTimeout(500);
  console.log('guest', JSON.stringify(await p.evaluate(() => G.rt.guest && { st: G.rt.guest.st, x: G.rt.guest.x, y: G.rt.guest.y })));
  const f0 = await p.evaluate(w => G.S.npcs.find(n => n.id == w).f, who);
  await p.click('#c-coffee'); await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/c8-together${tag}.png` });
  console.log('friendship', f0, '->', await p.evaluate(w => G.S.npcs.find(n => n.id == w).f, who), 'coins', await p.evaluate(() => G.S.coins));
  await p.click('#c-stand'); await p.waitForTimeout(3000);
  await p.screenshot({ path: `${out}/c9-leaving${tag}.png` });
  await p.waitForTimeout(5000);
  console.log('guest after', JSON.stringify(await p.evaluate(() => G.rt.guest && G.rt.guest.st)));
  // dusk in the city
  await p.evaluate(() => { G.S.min = 20.5 * 60; });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/c10-dusk${tag}.png` });
  // walk to the station and go home
  await p.evaluate(() => G.tapWorld(1 * 32 + 16, 3 * 32 + 16));
  await p.waitForFunction(() => document.getElementById('sheet').innerText.includes('Train home'), null, { timeout: 60000 });
  console.log('train sheet', await p.evaluate(() => document.getElementById('sheet').innerText.slice(0, 40)));
  await p.click('[data-a="gohome"]'); await p.waitForTimeout(8000);
  await p.screenshot({ path: `${out}/c11-home${tag}.png` });
  console.log('home', JSON.stringify(await p.evaluate(() => ({ city: G.S.city, W: G.W, H: G.H, P: [G.P.x, G.P.y], min: G.S.min, store: G.S.o.some(o => o && o.k == 'store') }))));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
