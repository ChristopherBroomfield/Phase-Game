const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto((process.env.GAME_URL || 'http://localhost:4173/'));
  await p.waitForTimeout(1500);
  // Walk to the nearest gem by teleporting next to it, then step onto it
  const info = await p.evaluate(() => {
    const sc = window.game.scene.getScene('Game');
    const gems = sc.children.list.filter(o => o.texture && o.texture.key === 'gem');
    const g = gems.sort((a,b)=>Math.hypot(a.x-208,a.y-656)-Math.hypot(b.x-208,b.y-656))[0];
    sc.player.setPosition(g.x - 60, g.y + 4);
    return { gems: gems.length, gx: g.x, gy: g.y };
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: out + '/near-gem.png' });
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight');
  await p.waitForTimeout(100);
  await p.screenshot({ path: out + '/collect.png' });
  const score = await p.evaluate(() => window.game.registry.get('score'));
  await p.evaluate(() => { const c = window.game.scene.getScene('Game').cameras.main; c.stopFollow(); c.setZoom(0.55); c.centerOn(960, 640); });
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/overview.png' });
  console.log(JSON.stringify({ ...info, score }), errs.join('\n') || 'no errors');
  await b.close();
})();
