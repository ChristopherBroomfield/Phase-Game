const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 } });
  await p.goto((process.env.GAME_URL || 'http://localhost:4173/')); await p.waitForTimeout(2500);
  await p.mouse.click(450, 320); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(800);
  await p.screenshot({ path: (process.argv[2] || '.') + '/prev-now.png' });
  console.log('art setting:', await p.evaluate(() => localStorage.getItem('cosy-art')));
  await b.close();
})();
