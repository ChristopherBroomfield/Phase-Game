const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  await p.goto((process.env.GAME_URL || 'http://localhost:4173/'));
  await p.waitForTimeout(2000);
  const s = () => p.evaluate(() => { const g = window.game, sc = g.scene.getScene('Game'); return { delta: g.loop.delta, raw: g.loop.rawDelta, frame: g.loop.frame, now: Math.round(g.loop.now), fps: Math.round(g.loop.actualFps), x: Math.round(sc.player.x), y: Math.round(sc.player.y), fade: sc.cameras.main.fadeEffect.isRunning, alpha: sc.cameras.main.fadeEffect.alpha }; });
  console.log('before', await s());
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(2000);
  console.log('during', await s());
  await p.keyboard.up('ArrowRight');
  await b.close();
})();
