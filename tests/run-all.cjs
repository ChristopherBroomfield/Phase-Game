// Runs the browser tests against a local dev server and reports each one.
// Usage: npm test                (all current tests)
//        npm test -- city lake   (only tests whose name contains a word)
// Screenshots and logs go to tests/output/<test>/ (not committed).
// Set GAME_URL to test a server you started yourself.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const root = path.join(dir, '..');
// Tests of the live site need the internet; run them on their own.
const skip = ['live-site.cjs', 'live-site-screenshot.cjs', 'run-all.cjs'];
const pick = process.argv.slice(2);
const tests = fs.readdirSync(dir)
  .filter(f => f.endsWith('.cjs') && !skip.includes(f))
  .filter(f => !pick.length || pick.some(w => f.includes(w)))
  .sort();

async function waitFor(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return true; } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

(async () => {
  let server;
  const url = process.env.GAME_URL || 'http://localhost:5173/';
  if (!process.env.GAME_URL) {
    server = spawn('npx', ['vite', '--port', '5173', '--strictPort'], { cwd: root, stdio: 'ignore' });
    if (!(await waitFor(url, 30000))) { console.error('Dev server did not start'); server.kill(); process.exit(1); }
  }
  const results = [];
  for (const t of tests) {
    const name = t.replace('.cjs', '');
    const out = path.join(dir, 'output', name);
    fs.mkdirSync(out, { recursive: true });
    process.stdout.write(`${name} ... `);
    const r = spawnSync('node', [path.join(dir, t), out], { cwd: root, encoding: 'utf8', timeout: 240000, env: { ...process.env, GAME_URL: url } });
    const log = (r.stdout || '') + (r.stderr || '');
    fs.writeFileSync(path.join(out, 'log.txt'), log);
    const bad = r.status !== 0 || /pageerror|Error:|STUCK|MOVED/.test(log) || /errors (?!none)\S/.test(log);
    results.push([name, !bad]);
    console.log(bad ? 'CHECK' : 'ok');
  }
  if (server) server.kill();
  const failed = results.filter(r => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} ok` + (failed.length ? `; check: ${failed.map(r => r[0]).join(', ')} (see tests/output/<name>/log.txt)` : ''));
  process.exit(failed.length ? 1 : 0);
})();
