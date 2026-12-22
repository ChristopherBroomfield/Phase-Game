const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 640 } });
  const log = [];
  p.on('response', r => { if (r.url().includes('assets/')) log.push(r.status() + ' ' + r.url()); });
  p.on('requestfailed', r => log.push('FAIL ' + r.url() + ' ' + r.failure().errorText));
  p.on('pageerror', e => log.push('pageerror: ' + e.message));
  await p.goto('https://christopherbroomfield.github.io/Phase-Game/', { waitUntil: 'networkidle' }); await p.waitForTimeout(3000);
  await p.mouse.click(450, 320); await p.waitForTimeout(500);
  await p.screenshot({ path: (process.argv[2] || '.') + '/live-now.png' });
  console.log(log.join('\n'));
  await b.close();
})();
