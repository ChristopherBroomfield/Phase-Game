// HTML interface layered over the Phaser canvas: HUD, tool bar, toasts, menus and start screens.
// Ported from the original game, which was already built for touch screens.
import { IT, SEAS, HOUSES, GOODS, SEEDS, RECIPES } from './data';
import {
  S, P, rt, hooks, ui, cnt, add, clamp, season, D, PROJECTS, afford, build, cook, hintText, sleep,
  newGame, defCfg, save, load
} from './game';

const $ = (id: string) => document.getElementById(id)!;
export const uiState = { modalOpen: false, screenOpen: false, stage: '', hasSave: false };

/* ---------- toasts & modal ---------- */
export function toast(msg: string) {
  const t = $('toasts');
  while (t.children.length > 2) t.firstChild!.remove();
  const d = document.createElement('div');
  d.className = 'toast'; d.textContent = msg; t.appendChild(d);
  setTimeout(() => d.remove(), 3600);
}
function open(html: string) {
  $('sheet').innerHTML = html; $('sheet').scrollTop = 0; $('modal').hidden = false; uiState.modalOpen = true;
  for (const k in rt.keys) rt.keys[k] = false;
}
function close() { $('modal').hidden = true; uiState.modalOpen = false; hud(); }

const acts: Record<string, (v: string) => void> = {};
acts.close = close;
const B = (a: string, label: string, v = '', dis = false, cls = '') => '<button class="b ' + cls + '" data-a="' + a + '" data-v="' + v + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
const li = (ic: string, tx: string, sub: string, btn = '') => '<div class="li"><span class="ic">' + ic + '</span><span class="tx">' + tx + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + btn + '</div>';
const costH = (c: Record<string, number>) => '<span class="cost">' + Object.entries(c).map(([k, v]) => '<span class="' + (cnt(k) < v ? 'no' : '') + '">' + IT[k].i + v + '</span>').join('') + '</span>';

/* ---------- home ---------- */
function openHome() {
  const h = S.home, hr = S.min / 60;
  let s = '<h2>🏠 ' + HOUSES[h.lvl] + '</h2><p class="sub">' + ['The wind gets in and so does the rain, but it is yours.', 'Dry at last. Still chilly in winter.', 'Warm logs and a stove to cook on.', 'Everything a smallholder could want.'][h.lvl - 1] + '</p><div class="row">' +
    (hr >= 17 ? B('sleep', '😴 Sleep till morning') : B('nap', '😌 Nap for 2 hours')) + B('close', 'Back outside', '', false, 'alt') + '</div>';
  if (hr < 17) s += '<p class="sub">You can turn in for the night after 17:00.</p>';
  s += '<h3>Stove</h3>';
  if (h.lvl >= 3) s += RECIPES.map(r => li(IT[r.id].i, IT[r.id].n + ' <small>restores ' + IT[r.id].food + ' food</small>', costH(r.c) + (r.w ? '<span class="' + (S.can < 1 ? 'no' : '') + '">💧1</span>' : ''), B('cook', 'Cook', r.id, !afford(r.c) || S.can < r.w))).join('');
  else s += '<p class="sub">No stove yet. Build the log cabin to cook bread and stew.</p>';
  for (const grp of ['Home', 'Water', 'Farm', 'Animals']) {
    const L = PROJECTS.filter(p => p.g == grp && p.ok(h));
    if (L.length) s += '<h3>Build · ' + grp + '</h3>' + L.map(p => li(p.i, p.n, p.d + '<br>' + costH(p.c), B('build', 'Build', p.id, !afford(p.c)))).join('');
  }
  open(s);
}
acts.sleep = () => { close(); sleep(false); };
acts.nap = () => { S.min += 120; P.en = clamp(P.en + 25); P.food = clamp(P.food - 3); P.drink = clamp(P.drink - 4); hooks.dayFade(); close(); toast('A short nap. You feel a bit fresher.'); };
acts.cook = id => { if (cook(id)) { toast('Cooked ' + IT[id].n.toLowerCase() + ' ' + IT[id].i); openHome(); } };
acts.build = id => {
  const p = PROJECTS.find(p => p.id == id)!;
  if (!afford(p.c)) return;
  if (build(id)) {
    open('<h2>🏡 Cosy at last</h2><p>Smoke curls from the chimney, the larder is stocked and the neighbours wave as they pass. It took ' + S.day + ' days, and the leaky shack is a memory.</p><p class="sub">The smallholding is yours to keep tending for as long as you like.</p><div class="row">' + B('close', 'Carry on') + '</div>');
    return;
  }
  if (id == 'scare' || id == 'hive' || id == 'coop' || id == 'kennel' || id == 'barrel' || id == 'well') toast('Built: ' + p.n + ' ' + p.i + ' — look outside your door');
  else toast('Built: ' + p.n + ' ' + p.i);
  openHome();
};

/* ---------- general store (power & sanitation arrive in a later stage) ---------- */
function openStore() {
  let s = '<h2>🏪 General store</h2><p class="sub">You have 🪙' + S.coins + '</p>';
  s += '<h3>Goods</h3>' + GOODS.map(([k, p]) => li(IT[k].i, IT[k].n, 'you have ' + cnt(k), B('gbuy', 'Buy 🪙' + p, k, S.coins < p))).join('');
  s += '<h3>Sell</h3>';
  let any = false;
  for (const k in S.inv) { if (S.inv[k] < 1) continue; any = true; s += li(IT[k].i, IT[k].n, 'you have ' + S.inv[k], B('gsell', 'Sell 🪙' + Math.max(1, Math.floor((IT[k].v || 0) * 0.5)), k)); }
  if (!any) s += '<p class="sub">Nothing to sell just now.</p>';
  s += '<div class="row">' + B('close', 'Leave', '', false, 'alt') + '</div>';
  const top = $('sheet').scrollTop, was = uiState.modalOpen;
  open(s);
  if (was) $('sheet').scrollTop = top;
}
acts.gbuy = k => { const p = GOODS.find(g => g[0] == k)![1]; if (S.coins < p) return; S.coins -= p; add(k, 1); openStore(); };
acts.gsell = k => { if (cnt(k) < 1) return; add(k, -1); S.coins += Math.max(1, Math.floor((IT[k].v || 0) * 0.5)); openStore(); };

/* ---------- eat, bag, help ---------- */
function openEat() {
  let s = '<h2>🍽️ Eat</h2>', any = false;
  for (const k in S.inv) {
    const it = IT[k];
    if (!it.food || S.inv[k] < 1) continue;
    any = true;
    s += li(it.i, it.n + ' ×' + S.inv[k], '+' + it.food + ' food' + (it.drink ? ' · +' + it.drink + ' water' : ''), B('eat', 'Eat', k));
  }
  if (!any) s += '<p>Nothing to eat. Pick berries from bushes, harvest crops, or buy bread at the store.</p>';
  open(s + '<div class="row">' + B('close', 'Done', '', false, 'alt') + '</div>');
}
acts.eat = k => { if (cnt(k) < 1) return; const it = IT[k]; add(k, -1); P.food = clamp(P.food + (it.food || 0)); if (it.drink) P.drink = clamp(P.drink + it.drink); hud(); openEat(); };
function openBag() {
  let s = '<h2>🎒 ' + S.look.name + "'s bag</h2><p class=\"sub\">" + D().n + ' · Day ' + S.day + ' · ' + HOUSES[S.home.lvl] + ' · 🪙' + S.coins + '</p><div class="grid">';
  let any = false;
  for (const k in S.inv) { if (S.inv[k] < 1) continue; any = true; s += '<div class="cell">' + IT[k].i + ' <b>' + S.inv[k] + '</b><br>' + IT[k].n + '</div>'; }
  s += '</div>';
  if (!any) s += '<p class="sub">Empty.</p>';
  open(s + '<div class="row">' + B('howto', '❓ How to play', '', false, 'alt') + B('reset', 'New game', '', false, 'warn') + B('close', 'Close', '', false, 'alt') + '</div>');
}
acts.howto = () => {
  S.seenHelp = true;
  open('<h2>🌱 Cosy Smallholding</h2><p>A leaky shack, a fenced patch of land and a handful of seeds. Keep yourself fed and watered, and turn the shack into a home.</p><ul class="tips">' +
    '<li><b>Tap</b> anywhere to walk. Tap things to use them. Tap several crops and you work through them in turn.</li>' +
    '<li><b>⛏️ Till</b> on, then tap grass inside your fence. Tap tilled soil to plant the seed shown on the 🌱 button.</li>' +
    '<li>Crops grow one stage for each day they are <b>watered</b>. Fill your bucket at the pond; rain waters for you.</li>' +
    '<li>Tap trees for wood, grey rocks for stone and bushes for berries. Work uses ⚡ energy; sleep in your shack to restore it.</li>' +
    '<li>Tap your <b>shack</b> to sleep, build and upgrade.</li>' +
    '<li>Tap your <b>dog</b> for a pat. It follows you everywhere and sometimes digs things up overnight.</li>' +
    '<li>The <b>general store</b> by the big pond sells seeds and supplies, and buys anything, cheaply.</li>' +
    '<li>Winter comes every 20 days. Nothing grows, and cold nights cost firewood.</li></ul>' +
    '<p class="sub">Keyboard: arrows or WASD to move, Space to use what you face.</p>' +
    '<p class="sub">Coming in later updates: neighbours to trade with, animals, fishing, and solar and wind power.</p><div class="row">' + B('close', 'Start farming') + '</div>');
};
acts.reset = () => { close(); acts.diff(''); };

/* ---------- tool bar ---------- */
function wireBar() {
  $('t-hoe').onclick = () => { S.hoe = !S.hoe; hud(); if (S.hoe) toast('Till on: tap grass inside your fence.'); };
  $('t-seed').onclick = () => { const i = SEEDS.indexOf(S.seed); for (let k = 1; k <= 3; k++) { const s = SEEDS[(i + k) % 3]; if (cnt(s) > 0 || k == 3) { S.seed = s; break; } } hud(); };
  $('t-eat').onclick = () => openEat();
  $('t-drink').onclick = () => {
    if (S.can < 1) { toast('Your bucket is empty. Fill it at the pond.'); return; }
    if (P.drink >= 98) { toast("You're not thirsty."); return; }
    S.can--; P.drink = clamp(P.drink + 25); hooks.float('💧', P.x, P.y); hud();
  };
  $('t-bag').onclick = () => openBag();
}

/* ---------- HUD ---------- */
export function hud() {
  if (!S) return;
  ($('b-hp') as HTMLElement).style.width = P.hp + '%'; ($('b-food') as HTMLElement).style.width = P.food + '%';
  ($('b-drink') as HTMLElement).style.width = P.drink + '%'; ($('b-en') as HTMLElement).style.width = P.en + '%';
  const m = Math.floor(S.min), se = season();
  $('clock').textContent = SEAS[se] + ' · Day ' + S.day + ' · ' + String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor((m % 60) / 10) * 10).padStart(2, '0') + ' ' +
    (S.rain ? (se == 3 ? '❄️' : '🌧️') : m >= 1200 ? '🌙' : '☀️');
  $('purse').textContent = '🪙 ' + S.coins + '  🪵 ' + cnt('wood') + '  🪨 ' + cnt('stone');
  $('can-n').textContent = 'Drink ' + S.can + '/' + S.canMax;
  if (cnt(S.seed) < 1) { const alt = SEEDS.find(k => cnt(k) > 0); if (alt) S.seed = alt; }
  const t = IT[S.seed].seed!;
  $('seed-i').textContent = IT[t].i; $('seed-n').textContent = 'Seed ×' + cnt(S.seed);
  $('t-hoe').classList.toggle('on', S.hoe);
  $('hint').textContent = hintText();
}

/* ---------- start screens ---------- */
const esc = (t: string) => String(t).replace(/[&<>"']/g, '');
function scr(html: string) { $('screen').innerHTML = html; $('screen').hidden = false; uiState.screenOpen = true; }
function scrClose() { $('screen').hidden = true; uiState.screenOpen = false; uiState.stage = ''; hud(); }
function showTitle() {
  uiState.stage = 'title';
  scr('<div class="title" data-a="menu"><div class="logo">🌱</div><h1>Welcome to<b>Cosy Smallholding</b></h1><p class="blink">Press any key to continue</p><p class="sub2">or tap anywhere</p></div>');
}
acts.menu = () => {
  uiState.stage = 'menu';
  if (!uiState.hasSave) return acts.diff('');
  scr('<div class="card"><h2>🌱 Cosy Smallholding</h2><p class="sub">' + esc(S.look.name) + "'s smallholding · Day " + S.day + ' · ' + D().n + '</p>' +
    '<button class="opt" data-a="cont"><b>▶ Continue</b><small>Pick up where you left off</small></button>' +
    '<button class="opt" data-a="diff"><b>✨ New game</b><small>Choose a difficulty and start afresh</small></button></div>');
};
acts.cont = () => { rt.started = true; scrClose(); if (!S.seenHelp) acts.howto(''); };
acts.diff = () => {
  uiState.stage = 'diff';
  scr('<div class="card"><h2>How hard a life?</h2><p class="sub">You can start again at any time from your bag.</p>' +
    '<button class="opt" data-a="pick" data-v="0"><b>🌼 Easy</b><small>Slow hunger, more rain, extra supplies. Collapsing costs you nothing.</small></button>' +
    '<button class="opt" data-a="pick" data-v="1"><b>🌾 Medium</b><small>Balanced. A fair season needs steady work.</small></button>' +
    '<button class="opt" data-a="pick" data-v="2"><b>🪨 Hard</b><small>Fast hunger, little rain, crops wilt quickly, few supplies.</small></button>' +
    (rt.started || uiState.hasSave ? '<div class="row">' + B('dback', 'Back', '', false, 'alt') + '</div>' : '') + '</div>');
};
acts.dback = () => { rt.started ? scrClose() : acts.menu(''); };
acts.pick = v => {
  const C = defCfg(); C.diff = +v;
  newGame(C); rt.started = true; uiState.hasSave = true; save(); scrClose(); acts.howto('');
};

/* ---------- wiring ---------- */
export function initUI() {
  hooks.toast = toast;
  hooks.open = open;
  ui.openHome = openHome;
  ui.openStore = openStore;
  wireBar();
  $('modal').addEventListener('click', e => {
    const t = e.target as HTMLElement;
    if (t.id == 'modal') { close(); return; }
    const b = t.closest('[data-a]') as HTMLButtonElement | null;
    if (b && !b.disabled) acts[b.dataset.a!](b.dataset.v || '');
  });
  $('screen').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLButtonElement | null;
    if (b && !b.disabled) acts[b.dataset.a!](b.dataset.v || '');
  });
  addEventListener('keydown', e => {
    if (uiState.screenOpen) { if (uiState.stage == 'title') acts.menu(''); return; }
    if (uiState.modalOpen && e.key == 'Escape') close();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  setInterval(save, 15000);

  uiState.hasSave = load();
  if (!uiState.hasSave) newGame(defCfg());
  showTitle();
}
