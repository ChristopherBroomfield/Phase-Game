const { chromium } = require('playwright');
const out = process.argv[2], vw = +(process.argv[3] || 900), vh = +(process.argv[4] || 640), tag = process.argv[5] || '';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  await p.addInitScript(() => localStorage.setItem('cosy-art', 'drawn')); await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2500);
  await p.mouse.click(vw/2, vh/2); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  const st = await p.evaluate(() => { for (const n of G.S.npcs) G.G = 0; G.S.min = 600; G.S.coins = 200; G.add('bread', 3); G.add('honey', 4); G.add('cheese', 1);
    G.P.x = G.S.st.x + 2; G.P.y = G.S.st.y + 2; return { st: G.S.st, W: G.W, H: G.H }; });
  console.log(JSON.stringify(st));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/tr1-station${tag}.png` });
  // tap the conductor
  await p.evaluate(() => G.tapWorld((G.S.st.x + 2) * 32 + 16, (G.S.st.y + 1) * 32 + 10));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/tr2-conductor${tag}.png` });
  await p.click('[data-a="ticket"]'); await p.waitForTimeout(300);
  await p.click('[data-a="board"]'); await p.waitForTimeout(2300);
  await p.screenshot({ path: `${out}/tr3-arriving${tag}.png` });
  await p.waitForTimeout(6500);
  await p.screenshot({ path: `${out}/tr4-city${tag}.png` });
  console.log('time in city', await p.evaluate(() => G.S.min), 'city', await p.evaluate(() => G.S.city));
  // walk back to the platform for the train home (the market is covered by city.cjs)
  await p.evaluate(() => G.tapWorld(1 * 32 + 16, 3 * 32 + 16));
  await p.waitForFunction(() => document.getElementById('sheet').innerText.includes('Train home'), null, { timeout: 60000 });
  await p.click('[data-a="gohome"]'); await p.waitForTimeout(2400);
  await p.screenshot({ path: `${out}/tr7-return${tag}.png` });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `${out}/tr8-home${tag}.png` });
  // pantry and stove
  await p.evaluate(() => { G.S.home.lvl = 3; G.add('berry', 8); G.add('egg', 3); G.add('wheat', 4); G.add('milk', 2); G.add('jar', 5); G.S.home.book = 1; G.ui.openHome(); });
  await p.waitForTimeout(400);
  await p.click('[data-a="cook"][data-v="honeyjar"]'); await p.waitForTimeout(200);
  await p.click('[data-a="cook"][data-v="cake"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/tr9-home-menu${tag}.png` });
  console.log(JSON.stringify(await p.evaluate(() => ({ min: G.S.min, city: G.S.city, P: [G.P.x, G.P.y], honeyjar: G.cnt('honeyjar'), cake: G.cnt('cake'), jar: G.cnt('jar') }))));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
