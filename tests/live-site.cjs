const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('requestfailed', r => errs.push('failed: ' + r.url()));
  const res = await p.goto('https://christopherbroomfield.github.io/Phase-Game/');
  await p.waitForTimeout(3000);
  await p.screenshot({ path: (process.argv[2] || '.') + '/live.png' });
  const canvas = await p.$('canvas');
  console.log('status', res.status(), 'canvas', !!canvas, errs.join('; ') || 'no errors');
  await b.close();
})();
