const { chromium } = require('playwright');
const out = process.argv[2], vw = +(process.argv[3] || 900), vh = +(process.argv[4] || 640), tag = process.argv[5] || '';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type()==='error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.GAME_URL || 'http://localhost:5173/')); await p.waitForTimeout(2500);
  await p.mouse.click(vw/2, vh/2); await p.waitForTimeout(300);
  await p.click('[data-a="pick"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-a="go"]'); await p.waitForTimeout(500);
  await p.click('[data-a="close"]'); await p.waitForTimeout(500);
  const st = () => p.evaluate(() => ({ min: +G.S.min.toFixed(2), food: +G.P.food.toFixed(3), now: +G.rt.now.toFixed(2), paused: !document.getElementById('paused').hidden }));
  // button
  await p.click('#pause'); const a = await st(); await p.waitForTimeout(2500); const b2 = await st();
  console.log('button pause', JSON.stringify(a), JSON.stringify(b2), a.min == b2.min && a.food == b2.food && a.now == b2.now ? 'FROZEN' : 'MOVED');
  await p.screenshot({ path: `${out}/p1-paused${tag}.png` });
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
  console.log('arrow while paused moved?', JSON.stringify(await p.evaluate(() => [G.P.x, G.P.y])));
  await p.mouse.click(vw/2, vh/2); await p.waitForTimeout(1500); const c = await st();
  console.log('tap resume', JSON.stringify(c), c.min > b2.min ? 'RUNNING' : 'STUCK');
  // P key
  await p.keyboard.press('p'); const d = await st(); await p.waitForTimeout(1500); const e = await st();
  console.log('P pause', d.paused, d.min == e.min ? 'FROZEN' : 'MOVED');
  await p.keyboard.press('p'); await p.waitForTimeout(1000); const f = await st();
  console.log('P resume', !f.paused, f.min > e.min ? 'RUNNING' : 'STUCK');
  // switching tab
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(300);
  console.log('hidden -> paused', (await st()).paused);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log('esc resumes', !(await st()).paused);
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
