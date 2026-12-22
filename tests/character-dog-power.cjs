const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  const log = (...a) => console.log(...a);
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(400);
  // You tab
  await p.fill('input[data-f="p|name"]', 'Rowan');
  await p.click('[data-a="sw"][data-v="p|skin|#a9744f"]'); await p.waitForTimeout(100);
  await p.click('[data-a="sw"][data-v="p|shirt|#a8443a"]'); await p.waitForTimeout(100);
  await p.click('[data-a="sw"][data-v="p|hat|#3f6b8f"]'); await p.waitForTimeout(200);
  log('name kept after swatch', await p.inputValue('input[data-f="p|name"]'));
  await p.screenshot({ path: out + '/k1-you.png' });
  // Dog tab
  await p.click('[data-a="tab"][data-v="dog"]'); await p.waitForTimeout(150);
  await p.fill('input[data-f="dog|name"]', 'Biscuit');
  await p.click('[data-a="sw"][data-v="dog|coat|#2e2a28"]'); await p.waitForTimeout(100);
  await p.click('[data-a="ears"][data-v="1"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: out + '/k2-dog.png' });
  // Neighbours tab
  await p.click('[data-a="tab"][data-v="nb"]'); await p.waitForTimeout(150);
  await p.$eval('input[data-f="n"]', el => { el.value = '4'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(200);
  await p.selectOption('select[data-f="0|role"]', 'fisher');
  await p.click('[data-a="dice"][data-v="1"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: out + '/k3-neighbours.png' });
  await p.click('[data-a="go"]'); await p.waitForTimeout(800);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  log('created', await p.evaluate(() => JSON.stringify({ look: G.S.look, dog: [G.S.dog.name, G.S.dog.coat, G.S.dog.ears], n: G.S.npcs.length, roles: Object.values(G.S.nd).map(d => d.role + ':' + d.name) })));
  // Store: buy everything
  await p.evaluate(() => { G.S.coins = 500; for (const n of G.S.npcs) G.rt.R[n.id].wait = 9999; G.ui.openStore(); });
  await p.waitForTimeout(300);
  for (const id of ['solar', 'solar', 'wind', 'batt', 'batt', 'toilet', 'filter']) { await p.click(`[data-a="sbuy"][data-v="${id}"]`); await p.waitForTimeout(200); }
  await p.screenshot({ path: out + '/k4-store.png' });
  log('after buy', await p.evaluate(() => JSON.stringify({ coins: G.S.coins, pw: G.S.pw, h: ['solar','wind','batt','toilet','filter','charge'].map(k => k + '=' + G.S.home[k]).join(' ') })));
  await p.click('[data-a="close"]'); await p.waitForTimeout(200);
  await p.evaluate(() => { G.P.x = G.HOME.x + 3; G.P.y = G.HOME.y + 2; G.S.wind = 2; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + '/k5-power.png' });
  // Several days
  for (let d = 0; d < 4; d++) {
    await p.evaluate(() => { G.S.min = 1100; G.sleep(false); });
    await p.waitForTimeout(300);
    log('day', await p.evaluate(() => JSON.stringify({ day: G.S.day, rain: G.S.rain, wind: G.S.wind, pw: G.S.pw, charge: G.S.home.charge, manure: G.cnt('manure'), clock: document.getElementById('clock').textContent })));
  }
  // Winter heater
  const w = await p.evaluate(() => { G.S.day = 15; G.S.home.lvl = 2; G.S.rain = false; const wood = G.cnt('wood'); G.sleep(false); return [G.S.day, wood, G.cnt('wood'), G.S.pw && G.S.pw.on]; });
  log('winter day/wood before/after/powered', w);
  // Filter drink
  await p.evaluate(() => { G.P.drink = 40; G.S.can = 5; });
  await p.click('#t-drink'); await p.waitForTimeout(200);
  log('drink after filtered sip', await p.evaluate(() => Math.round(G.P.drink)));
  // Info on panel
  await p.evaluate(() => { G.S.min = 600; });
  // Edit characters from the bag
  await p.click('#t-bag'); await p.waitForTimeout(250);
  await p.click('[data-a="cedit"]'); await p.waitForTimeout(250);
  await p.click('[data-a="sw"][data-v="p|shirt|#5c8a3c"]'); await p.waitForTimeout(150);
  await p.click('[data-a="tab"][data-v="nb"]'); await p.waitForTimeout(150);
  await p.fill('input[data-f="0|name"]', 'Skipper');
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  log('edited', await p.evaluate(() => JSON.stringify({ shirt: G.S.look.shirt, tex: game.scene.getScene('World').player.texture.key, n0: G.ND[G.S.npcs[0].id].name })));
  await p.evaluate(() => { const n = G.S.npcs[0]; G.P.x = n.x - 1; G.P.y = n.y; });
  await p.waitForTimeout(1000);
  await p.screenshot({ path: out + '/k6-edited.png' });
  log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
