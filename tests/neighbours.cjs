const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/'));
  await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="1"]'); await p.waitForTimeout(300); await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(300);
  // Teleport next to the first neighbour's home and watch them work
  const nb = await p.evaluate(() => { const n = G.S.npcs[0], d = G.ND[n.id]; G.P.x = d.hx + 3; G.P.y = d.hy + 2; if (G.S.dog) { G.S.dog.x = d.hx+4; G.S.dog.y = d.hy+2; } return { id: n.id, name: d.name, role: d.role }; });
  console.log('neighbour', JSON.stringify(nb));
  await p.waitForTimeout(6000);
  const st = await p.evaluate((id) => { const n = G.S.npcs.find(n=>n.id==id), r = G.rt.R[id]; return { x: n.x, y: n.y, task: r.task && r.task.type, moving: r.moving, bub: r.bub && r.bub.t }; }, nb.id);
  console.log('npc state', JSON.stringify(st));
  await p.screenshot({ path: out + '/n1-working.png' });
  // Tap the neighbour
  const s = await p.evaluate((id) => { const n = G.S.npcs.find(n=>n.id==id); const R = G.rt.R[id]; R.wait = 99; R.path = []; R.task = null; R.work = 0; n.x = Math.round(G.P.x) + 2; n.y = Math.round(G.P.y); const c = game.scene.getScene('World').cameras.main; const wx=(n.x*32+16)*2, wy=(n.y*32+8)*2; return [(wx - c.worldView.x)*c.zoom, (wy - c.worldView.y)*c.zoom]; }, nb.id);
  await p.mouse.click(s[0], s[1]);
  await p.waitForTimeout(2500);
  const talk = await p.evaluate(() => !document.getElementById('modal').hidden && document.querySelector('#sheet .say') && document.getElementById('sheet').innerText.slice(0, 160));
  console.log('talk:', JSON.stringify(talk));
  await p.screenshot({ path: out + '/n2-talk.png' });
  // Trade: buy first affordable item
  await p.click('[data-a="trade"]'); await p.waitForTimeout(300);
  const c0 = await p.evaluate(() => G.S.coins);
  const buy = await p.$('[data-a="buy"]:not([disabled])');
  if (buy) { await buy.click(); await p.waitForTimeout(200); }
  console.log('coins', c0, '->', await p.evaluate(() => G.S.coins));
  await p.screenshot({ path: out + '/n3-trade.png' });
  await p.click('[data-a="talk"]'); await p.waitForTimeout(200);
  await p.click('[data-a="gift"]'); await p.waitForTimeout(200);
  await p.click('[data-a="give"]'); await p.waitForTimeout(200);
  console.log('friendship', await p.evaluate((id) => G.S.npcs.find(n=>n.id==id).f, nb.id));
  await p.click('[data-a="close"]'); await p.waitForTimeout(200);
  // Night: neighbours walk home and go in
  await p.evaluate(() => { G.S.min = 21.2*60; for (const id in G.rt.R) G.rt.R[id].wait = 0; });
  await p.waitForTimeout(12000);
  console.log('indoors at night', await p.evaluate(() => G.S.npcs.map(n => n.in)));
  // Stage 1 save migration
  await p.evaluate(() => { const s = JSON.parse(JSON.stringify(G.S)); s.v = 1; s.npcs.forEach(n => n.in = true); localStorage.setItem('cosy-smallholding-phaser-v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(2000);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="cont"]'); await p.waitForTimeout(500);
  console.log('after migration', await p.evaluate(() => ({ v: G.S.v, inside: G.S.npcs.map(n => n.in) })));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
