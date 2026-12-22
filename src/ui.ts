// HTML interface layered over the Phaser canvas: HUD, tool bar, toasts, menus and start screens.
// Ported from the original game, which was already built for touch screens.
import { IT, SEAS, HOUSES, GOODS, SEEDS, RECIPES, UTIL, SKIN, COL, HATC, COAT, NAMES, ROLES, RK, TICKET, TRAINS, MARKET_BUYS, MARKET_SELLS, COOKBOOK, COFFEE, LAST_TRAIN } from './data';
import { charTexture, dogTexture, framePreview, CHAR_ORIGIN, usingPack, packFailed, ART_KEY } from './art/art';
import {
  S, P, rt, hooks, ui, cnt, add, clamp, season, D, PROJECTS, afford, build, cook, hintText, sleep,
  newGame, defCfg, save, load, ND, npc, sellP, buyP, reward, sayLine, Npc, FISH,
  powerMsg, buyUtil, applyLooks, Config, trainsRunning, buyTicket, board, goHome, mktPrice, mktSell, mktBuy,
  orderCoffee, callFriend, stand, SEAFISH, castPot, throwBottle, NOTES, stat
} from './game';
import { ACH, earned } from './achieve';

const $ = (id: string) => document.getElementById(id)!;
export const uiState = { modalOpen: false, screenOpen: false, stage: '', hasSave: false, cine: false, paused: false };
/** Pause: the clock, needs and every animation stop until you carry on. */
export function setPaused(on: boolean) {
  if (on == uiState.paused || (on && (uiState.screenOpen || !rt.started))) return;
  uiState.paused = on;
  ($('paused') as HTMLElement).hidden = !on;
  for (const k in rt.keys) rt.keys[k] = false;
  hooks.pause(on);
  if (on) save();
}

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
  const dish = (r: (typeof RECIPES)[number], verb: string) => li(IT[r.id].i, IT[r.id].n + ' <small>restores ' + IT[r.id].food + ' food</small>', costH(r.c) + (r.w ? '<span class="' + (S.can < 1 ? 'no' : '') + '">💧1</span>' : ''), B('cook', verb, r.id, !afford(r.c) || S.can < r.w));
  s += '<h3>Pantry</h3>' + RECIPES.filter(r => r.pan).map(r => dish(r, 'Make')).join('');
  if (!cnt('jar')) s += '<p class="sub">Empty jars come from the farmers\' market in the city. Take the train from the station.</p>';
  s += '<h3>Stove</h3>';
  if (h.lvl >= 3) {
    s += RECIPES.filter(r => !r.pan && (!r.book || h.book)).map(r => dish(r, 'Cook')).join('');
    if (!h.book) s += '<p class="sub">The farmers\' market in the city sells a cookbook with pies, cakes, jams and more.</p>';
  } else s += '<p class="sub">No stove yet. Build the log cabin to cook bread and stew' + (h.book ? ', and the recipes in your cookbook' : '') + '.</p>';
  for (const grp of ['Home', 'Water', 'Farm', 'Animals']) {
    const L = PROJECTS.filter(p => p.g == grp && p.ok(h));
    if (L.length) s += '<h3>Build · ' + grp + '</h3>' + L.map(p => li(p.i, p.n, p.d + '<br>' + costH(p.c), B('build', 'Build', p.id, !afford(p.c)))).join('');
  }
  open(s);
}
acts.sleep = () => { close(); sleep(false); };
acts.nap = () => { S.min += 120; P.en = clamp(P.en + 25); P.food = clamp(P.food - 3); P.drink = clamp(P.drink - 4); hooks.dayFade(); close(); toast('A short nap. You feel a bit fresher.'); };
acts.cook = id => { if (cook(id)) { toast((RECIPES.find(r => r.id == id)!.pan ? 'Made ' : 'Cooked ') + IT[id].n.toLowerCase() + ' ' + IT[id].i); openHome(); } };
acts.build = id => {
  const p = PROJECTS.find(p => p.id == id)!;
  if (!afford(p.c)) return;
  if (build(id)) {
    open('<h2>🏡 Cosy at last</h2><p>Smoke curls from the chimney, the larder is stocked and the neighbours wave as they pass. It took ' + S.day + ' days, and the leaky shack is a memory.</p><p class="sub">The smallholding is yours to keep tending for as long as you like.</p><div class="row">' + B('close', 'Carry on') + '</div>');
    return;
  }
  if (id == 'stable') toast('Feed your horse, then tap it to ride. Tap a growing crop to spread manure.');
  else if (id == 'rod') toast('Tap 🎣 Fish, then tap the pond to cast. When a fish bites, tap as the marker crosses the green.');
  else if (id == 'pen' || id == 'byre') toast('Built: ' + p.n + ' ' + p.i + ' — the paddock is beside your house');
  else if (id == 'scare' || id == 'hive' || id == 'coop' || id == 'kennel' || id == 'barrel' || id == 'well') toast('Built: ' + p.n + ' ' + p.i + ' — look outside your door');
  else toast('Built: ' + p.n + ' ' + p.i);
  openHome();
};

/* ---------- general store ---------- */
function openStore() {
  const h = S.home;
  let s = '<h2>🏪 General store</h2><p class="sub">You have 🪙' + S.coins + '</p><h3>Power &amp; sanitation</h3>';
  const U = UTIL.filter(u => (h[u.id] || 0) < u.max);
  s += U.map(u => li(u.i, u.n + (h[u.id] ? ' <small>a second one</small>' : ''), u.d, B('sbuy', 'Buy 🪙' + u.p, u.id, S.coins < u.p))).join('') || '<p class="sub">You have bought the lot.</p>';
  s += '<p class="sub">' + powerMsg() + '</p><p class="sub">A powered home needs no firewood on winter nights, keeps food fresh for longer, and pumps your bucket full each morning if you have a well.</p>';
  s += '<h3>Goods</h3>' + GOODS.map(([k, p]) => li(IT[k].i, IT[k].n, 'you have ' + cnt(k), B('gbuy', 'Buy 🪙' + p, k, S.coins < p))).join('');
  s += '<h3>Sell</h3>';
  let any = false;
  for (const k in S.inv) { if (S.inv[k] < 1 || !IT[k].v) continue; any = true; s += li(IT[k].i, IT[k].n, 'you have ' + S.inv[k], B('gsell', 'Sell 🪙' + Math.max(1, Math.floor((IT[k].v || 0) * 0.5)), k)); }
  if (!any) s += '<p class="sub">Nothing to sell just now.</p>';
  s += '<div class="row">' + B('close', 'Leave', '', false, 'alt') + '</div>';
  const top = $('sheet').scrollTop, was = uiState.modalOpen;
  open(s);
  if (was) $('sheet').scrollTop = top;
}
acts.sbuy = id => {
  const u = UTIL.find(u => u.id == id)!;
  if (!buyUtil(id)) return;
  toast(u.n + ' delivered and set up by your house ' + u.i);
  openStore();
};
acts.gbuy = k => { const p = GOODS.find(g => g[0] == k)![1]; if (S.coins < p) return; S.coins -= p; add(k, 1); openStore(); };
acts.gsell = k => { if (cnt(k) < 1) return; add(k, -1); S.coins += Math.max(1, Math.floor((IT[k].v || 0) * 0.5)); openStore(); };

/* ---------- the station and the city ---------- */
const hh = (h: number) => String(h).padStart(2, '0') + ':00';
function openStation(line?: string) {
  const run = trainsRunning(), tk = cnt('ticket');
  let s = '<h2>🚉 Station<small>Conductor</small></h2><p class="say">“' + (line || (run
    ? 'Trains to the city every hour until ' + hh(TRAINS[1]) + '. A return is 🪙' + TICKET + ', and the ride takes an hour each way.'
    : 'That was the last train, I\'m afraid. First one out is at ' + hh(TRAINS[0]) + '.')) + '”</p>';
  s += li('🎫', 'Return ticket to the city', 'you have ' + tk, B('ticket', 'Buy 🪙' + TICKET, '', S.coins < TICKET));
  s += '<p class="sub">The farmers\' market pays well for bread, cheese, jars of honey and the like. It sells empty jars and a cookbook too. There is a café, and the last train home leaves the city at ' + hh(LAST_TRAIN) + '.</p>';
  s += '<div class="row">' + B('board', '🚂 Board the train', '', !tk || !run) + B('close', 'Leave', '', false, 'alt') + '</div>';
  open(s);
}
acts.ticket = () => { if (buyTicket()) openStation('There you go. Hold on to the return half.'); };
acts.board = () => { if (board()) close(); };

/** Farmers' market: sells finished food only, buys jars and the cookbook. */
export function openMarket() {
  const h = S.home;
  let s = '<h2>🧺 Farmers\' market</h2><p class="sub">You have 🪙' + S.coins + '. City folk pay well for good food, but less for each one of the same thing today.</p><h3>Sell</h3>';
  const mine = MARKET_BUYS.filter(k => cnt(k) > 0);
  s += mine.map(k => li(IT[k].i, IT[k].n, 'you have ' + cnt(k), B('msell', 'Sell 🪙' + mktPrice(k), k))).join('') ||
    '<p class="sub">Nothing they want just now. They buy finished food: bread, stew, cheese, fish pie, jars of honey, and anything from the cookbook. Raw crops are better sold at home.</p>';
  s += '<h3>Buy</h3>' + MARKET_SELLS.map(([k, p]) => li(IT[k].i, IT[k].n, 'you have ' + cnt(k) + ' · for honey, jam and pickles', B('mbuy', 'Buy 🪙' + p, k + '|1', S.coins < p) + B('mbuy', '×5 🪙' + p * 5, k + '|5', S.coins < p * 5))).join('');
  s += h.book ? li('📖', 'Country cookbook', 'Yours already', B('book', 'Read', '', false, 'alt'))
    : li('📖', 'Country cookbook', 'Jam, pickles, berry pie, honey cake and cheese pasties. Cook them on your stove.', B('mbuy', 'Buy 🪙' + COOKBOOK, 'book|1', S.coins < COOKBOOK));
  s += '<div class="row">' + B('close', 'Back to the street', '', false, 'alt') + '</div>';
  const top = $('sheet').scrollTop, was = uiState.modalOpen;
  open(s);
  if (was) $('sheet').scrollTop = top;
}
acts.msell = k => { const p = mktSell(k); if (p) { hud(); openMarket(); } };
acts.mbuy = v => { const [k, n] = v.split('|'); if (mktBuy(k, +n)) { hud(); if (k == 'book') toast('A cookbook! Its recipes now show at your stove 📖'); openMarket(); } };
acts.book = () => {
  let s = '<h2>📖 Country cookbook</h2><p class="sub">' + (S.home.lvl >= 3 ? 'Cook these on your stove at home.' : 'You need a stove for these: build the log cabin first.') + ' The farmers\' market pays about the price shown.</p>';
  s += RECIPES.filter(r => r.book || r.pan).map(r => li(IT[r.id].i, IT[r.id].n + ' <small>~🪙' + Math.round((IT[r.id].v || 0) * 1.5) + (r.pan ? ' · pantry, no stove' : '') + '</small>', costH(r.c) + (r.w ? '<span>💧1</span>' : ''))).join('');
  open(s + '<div class="row">' + B('close', 'Close', '', false, 'alt') + '</div>');
};
export function askTrainHome() {
  open('<h2>🚂 Train home</h2><p>The next train back to the village leaves now. The ride takes an hour.</p><div class="row">' + B('gohome', 'Take the train home') + B('close', 'Stay a while', '', false, 'alt') + '</div>');
}
acts.gohome = () => { close(); goHome(); };
/** Called when switching to and from the city: swaps the tool bar for the city buttons. */
export function cityUI(on: boolean) {
  document.body.classList.toggle('city', on);
  ($('citybar') as HTMLElement).hidden = !on;
  hud();
  if (on) toast('Welcome to the city! The market is on the green, the café across the road.');
}

/* ---------- the café ---------- */
function openCafe() {
  let s = '<h2>☕ Café<small>Barista</small></h2><p class="say">“' + (rt.sit ? 'Coming right up.' : 'Grab a table on the terrace and I\'ll bring it out. Bring a friend if you like.') + '”</p>';
  s += li('☕', 'Coffee', 'quenches thirst, and the first two of the day perk you up', B('cbuy', 'Drink one here 🪙' + COFFEE, '', S.coins < COFFEE));
  s += '<p class="sub">Sit at a table and you can ring a friend from the farm on your phone to come and join you.</p><div class="row">' + B('close', 'Back to the street', '', false, 'alt') + '</div>';
  open(s);
}
acts.cbuy = () => {
  if (S.coins < COFFEE) return;
  S.coins -= COFFEE; P.drink = clamp(P.drink + 20); P.en = clamp(P.en + 8);
  close(); hooks.float('☕', P.x, P.y); toast('A quick coffee at the counter. Lovely.');
};
/** A little head-and-shoulders picture of a neighbour, as an image URL. */
function portrait(skin: string, shirt: string, hat: string) {
  const f = framePreview(charTexture(skin, shirt, hat), 'idle'), c = document.createElement('canvas');
  c.width = 36; c.height = 36;
  const g = c.getContext('2d')!, side = f.h * 0.6;
  g.imageSmoothingEnabled = !usingPack();
  g.drawImage(f.img, f.x + (f.w - side) / 2, f.y + f.h * 0.12, side, side, 0, 0, 36, 36);
  return c.toDataURL();
}
function openPhone() {
  let s = '<h2>📱 Phone</h2><p class="sub">Ring a friend from the farm to come into the city for a coffee. Coffee together once a day makes friends.</p>';
  for (const n of S.npcs) {
    const d = ND[n.id], met = S.met && S.met[n.id] == S.day;
    s += li('<img class="face" alt="" src="' + portrait(d.skin, d.shirt, d.hat) + '">', d.name + ' <small>' + d.role + '</small>', hearts(n.f, '14px') + (met ? ' · had coffee today' : ''),
      B('ring', '📞 Call', n.id, !!rt.guest));
  }
  if (rt.guest) s += '<p class="sub">You are meeting ' + ND[rt.guest.id].name + '. Stand up to say goodbye.</p>';
  open(s + '<div class="row">' + B('close', 'Put it away', '', false, 'alt') + '</div>');
}
acts.ring = id => { const r = callFriend(id); close(); toast('📱 ' + r); };

/* ---------- neighbours ---------- */
const hearts = (f: number, size = '') => { const h = Math.floor(f / 2); return '<span class="hearts"' + (size ? ' style="font-size:' + size + '"' : '') + '>' + '♥'.repeat(h) + '♡'.repeat(5 - h) + '</span>'; };
function openTalk(n: Npc, line?: string) {
  const d = ND[n.id];
  if (!n.talk) { n.talk = true; n.f = clamp(n.f + 1, 0, 10); }
  let s = '<h2>' + d.name + '<small>' + d.role + '</small></h2><div>' + hearts(n.f) + '</div><p class="say">“' + (line || sayLine(n)) + '”</p>';
  if (n.req) { const q = n.req; s += li(IT[q.it].i, 'Could you spare ' + q.q + ' ' + IT[q.it].n.toLowerCase() + '?', 'You have ' + cnt(q.it) + ' · pays 🪙' + reward(q), B('deliver', 'Hand over', n.id, cnt(q.it) < q.q)); }
  s += '<div class="row">' + B('trade', '🤝 Trade', n.id) + B('gift', '🎁 Gift', n.id, n.gift) + B('help', '🙏 Ask for help', n.id, false, 'alt') + B('close', '👋 Bye', '', false, 'alt') + '</div>';
  open(s);
}
acts.talk = id => openTalk(npc(id));
acts.deliver = id => {
  const n = npc(id), q = n.req;
  if (!q || cnt(q.it) < q.q) return;
  add(q.it, -q.q); S.coins += reward(q); n.f = clamp(n.f + 2, 0, 10); n.req = null; stat('reqs');
  openTalk(n, "You're a good neighbour. Here, something for your trouble.");
};
acts.help = id => {
  const n = npc(id);
  if (n.f < 2) return openTalk(n, 'We hardly know each other yet. Stop by and talk a bit more often.');
  if (S.day - n.help < 3) return openTalk(n, "I helped not long ago. I've my own mouths to feed, you know.");
  if (P.food >= 40 && P.drink >= 40 && P.hp >= 50) return openTalk(n, 'You look well enough to me! Come back if things get hard.');
  n.help = S.day; add('bread', 2); S.can = S.canMax; P.hp = clamp(P.hp + 20);
  openTalk(n, 'You look done in. Take these two loaves, and I have filled your bucket. No arguing.');
};
acts.trade = id => {
  const n = npc(id), d = ND[id];
  let s = '<h2>🤝 ' + d.name + '</h2><p class="sub">You have 🪙' + S.coins + ' · ' + d.name + ' has 🪙' + n.purse + '</p><h3>' + d.name + ' sells</h3>';
  for (const k in d.sells) { const q = n.stock[k] || 0, p = sellP(n, k); s += li(IT[k].i, IT[k].n, q + ' in stock', B('buy', 'Buy 🪙' + p, id + '|' + k, q < 1 || S.coins < p)); }
  s += '<h3>You sell</h3>';
  let any = false;
  for (const k in S.inv) {
    const q = S.inv[k];
    if (q < 1 || !IT[k].v) continue;
    any = true;
    const p = buyP(n, k);
    s += li(IT[k].i, IT[k].n + (d.wants.includes(k) ? '<span class="tag">wants</span>' : ''), 'you have ' + q, B('sell', 'Sell 🪙' + p, id + '|' + k, n.purse < p));
  }
  if (!any) s += '<p class="sub">Nothing to sell just now.</p>';
  s += '<div class="row">' + B('talk', 'Back', id, false, 'alt') + '</div>';
  const top = $('sheet').scrollTop;
  open(s);
  $('sheet').scrollTop = top;
};
function traded(n: Npc) { if (!n.tr) { n.tr = true; n.f = clamp(n.f + 1, 0, 10); } }
acts.buy = v => {
  const [id, k] = v.split('|'), n = npc(id), p = sellP(n, k);
  if (S.coins < p || (n.stock[k] || 0) < 1) return;
  S.coins -= p; n.purse += p; n.stock[k]--; add(k, 1); traded(n); acts.trade(id);
};
acts.sell = v => {
  const [id, k] = v.split('|'), n = npc(id), p = buyP(n, k), d = ND[id];
  if (cnt(k) < 1 || n.purse < p) return;
  S.coins += p; n.purse -= p; add(k, -1);
  if (d.sells[k]) n.stock[k] = Math.min(d.sells[k][1], (n.stock[k] || 0) + 1);
  traded(n); acts.trade(id);
};
acts.gift = id => {
  const d = ND[id];
  let s = '<h2>🎁 A gift for ' + d.name + '</h2><p class="sub">One gift a day. Things they want mean more.</p>', any = false;
  for (const k in S.inv) { if (S.inv[k] < 1) continue; any = true; s += li(IT[k].i, IT[k].n + (d.wants.includes(k) ? '<span class="tag">wants</span>' : ''), 'you have ' + S.inv[k], B('give', 'Give', id + '|' + k)); }
  if (!any) s += '<p class="sub">Your bag is empty.</p>';
  open(s + '<div class="row">' + B('talk', 'Back', id, false, 'alt') + '</div>');
};
acts.give = v => {
  const [id, k] = v.split('|'), n = npc(id), w = ND[id].wants.includes(k);
  if (cnt(k) < 1 || n.gift) return;
  add(k, -1); n.gift = true; n.f = clamp(n.f + (w ? 3 : 1), 0, 10);
  openTalk(n, w ? 'Oh, lovely. Just what I was after!' : "That's kind of you. Thank you.");
};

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
let bagTab = 'bag';
acts.bagtab = v => { bagTab = v; openBag(); };
function trophies() {
  const e = earned();
  let s = '<p class="sub">🏆 <b>' + e + ' / ' + ACH.length + '</b> trophies earned</p><div class="tros">';
  for (const a of ACH) {
    const got = !!(S.ach && S.ach[a.id]), [h, need] = a.p();
    if (a.secret && !got) { s += '<div class="tro off"><span class="ti">🔒</span><b>???</b><small>A secret. Keep exploring.</small></div>'; continue; }
    s += '<div class="tro' + (got ? '' : ' off') + '"><span class="ti">' + a.i + '</span><b>' + a.n + '</b><small>' + a.d + '</small>' +
      (got ? '<small class="when">Earned on day ' + S.ach![a.id] + '</small>' : need > 1 ? '<span class="bar"><i style="width:' + Math.round(100 * Math.min(h, need) / need) + '%"></i></span><small>' + Math.min(h, need) + ' / ' + need + '</small>' : '') + '</div>';
  }
  return s + '</div>';
}
function openBag() {
  const tabs = '<div class="tabs">' + [['bag', '🎒 Bag'], ['tro', '🏆 Trophies ' + earned() + '/' + ACH.length]].map(([k, l]) => '<button class="tab' + (bagTab == k ? ' on' : '') + '" data-a="bagtab" data-v="' + k + '">' + l + '</button>').join('') + '</div>';
  if (bagTab == 'tro') { open('<h2>🏆 Trophies</h2>' + tabs + trophies() + '<div class="row">' + B('close', 'Close', '', false, 'alt') + '</div>'); return; }
  let s = '<h2>🎒 ' + S.look.name + "'s bag</h2>" + tabs + '<p class="sub">' + D().n + ' · Day ' + S.day + ' · ' + HOUSES[S.home.lvl] + ' · 🪙' + S.coins + '</p><div class="grid">';
  let any = false;
  for (const k in S.inv) { if (S.inv[k] < 1) continue; any = true; s += '<div class="cell">' + IT[k].i + ' <b>' + S.inv[k] + '</b><br>' + IT[k].n + '</div>'; }
  s += '</div>';
  if (!any) s += '<p class="sub">Empty.</p>';
  if (S.rod) s += '<h3>Fish book</h3><div class="grid">' + [...FISH, ...SEAFISH, ['crab', 0, 'Pots'], ['lobster', 0, 'Pots']].filter(f => f[2]).map(([k, , r]) => '<div class="cell">' + (S.caught[k] ? IT[k].i + ' <b>' + S.caught[k] + '</b><br>' + IT[k].n : '❔<br>Not yet') + '<br><small class="sub">' + r + '</small></div>').join('') + '</div>';
  s += '<h3>Neighbours</h3>' + S.npcs.map(n => li('🧑‍🌾', ND[n.id].name + ' <small>' + ND[n.id].role + (n.req ? ' · has a request' : '') + '</small>', hearts(n.f, '13px'))).join('');
  if (S.home.book) s += '<div class="row">' + B('book', '📖 Cookbook', '', false, 'alt') + '</div>';
  open(s + '<div class="row">' + B('howto', '❓ How to play', '', false, 'alt') + B('cedit', '🎨 Characters', '', false, 'alt') + B('artsw', usingPack() ? '🖌️ Switch to drawn art' : '🧩 Switch to Tiny Farm art', '', false, 'alt') + B('reset', 'New game', '', false, 'warn') + B('close', 'Close', '', false, 'alt') + '</div>');
}
acts.howto = () => {
  S.seenHelp = true;
  open('<h2>🌱 Cosy Smallholding</h2><p>A leaky shack, a fenced patch of land and a handful of seeds. Keep yourself fed and watered, and turn the shack into a home.</p><ul class="tips">' +
    '<li><b>Tap</b> anywhere to walk. Tap things to use them. Tap several crops and you work through them in turn.</li>' +
    '<li><b>⛏️ Till</b> on, then tap grass inside your fence. Tap tilled soil to plant the seed shown on the 🌱 button.</li>' +
    '<li>Crops grow one stage for each day they are <b>watered</b>. Fill your bucket at the pond; rain waters for you.</li>' +
    '<li>Tap trees for wood, grey rocks for stone and bushes for berries. Work uses 💪 energy; sleep in your shack to restore it.</li>' +
    '<li>Tap your <b>shack</b> to sleep, build and upgrade. Tap a <b>neighbour</b> to talk, trade, give gifts or ask for help.</li>' +
    '<li>Build a <b>sheep</b> or <b>cow paddock</b> at your shack. Tap animals to feed them once a day; shear sheep in spring and summer, and milk the cow each morning.</li>' +
    '<li>Make a <b>fishing rod</b>, switch on 🎣 Fish and tap the pond. When one bites, <b>reel</b> it in: tap each time the sweeping marker is on the green. Bigger fish need more hits and move faster; three misses and they\'re off. The rarer fish bite at dusk.</li>' +
    '<li>A <b>horse paddock</b> gives you a horse to ride: feed it, then tap it. Horses and cows leave <b>manure</b>; tap a growing crop to spread it for a bigger harvest.</li>' +
    '<li>A neighbour with ❗ over their head has a request. Bring what they ask for and they will pay well.</li>' +
    '<li>Tap your <b>dog</b> for a pat. It follows you everywhere and sometimes digs things up overnight.</li>' +
    '<li>The <b>general store</b> by the big pond sells seeds and supplies, plus solar panels, a wind turbine, batteries and sanitation. It buys anything, cheaply.</li>' +
    '<li>A <b>powered</b> home (⚡ by the clock) needs no firewood, keeps food fresh for longer and pumps the well into your bucket. You need 2 ⚡ a day; a battery saves the spare.</li>' +
    '<li><b>⏸️</b> by your coins, or the <b>P</b> key, pauses the game. It also pauses when you switch away.</li>' +
    '<li>🏆 <b>Trophies</b> mark milestones: your first harvest, the cosy cottage, every fish in the book and more. See them in the 🎒 Bag. A few are secret.</li>' +
    '<li>The <b>bay</b> lies off the right of the map. Tap the boat at the jetty to row out: 🎣 fish there for sea fish, and 🦀 set crab and lobster pots (from the general store) to haul two days later. Bottles wash up on the sand now and then.</li>' +
    '<li>The <b>railway station</b> at the bottom of the map runs trains to the <b>city</b> from 7:00 to 19:00. Its <b>farmers\' market</b> pays well for finished food, and sells jars (for honey, jam and pickles) and a cookbook of richer recipes.</li>' +
    '<li>Winter comes every 20 days. Nothing grows, and cold nights cost firewood.</li></ul>' +
    '<p class="sub">Keyboard: arrows or WASD to move, Space to use what you face.</p>' +
    '<p class="sub">Change how everyone looks any time from 🎒 Bag → 🎨 Characters.</p><div class="row">' + B('close', 'Start farming') + '</div>');
};
acts.artsw = () => {
  try { localStorage.setItem(ART_KEY, usingPack() ? 'drawn' : 'pack'); } catch { /* storage blocked */ }
  save(); location.reload();
};
acts.reset = () => { close(); acts.diff(''); };

/* ---------- tool bar ---------- */
function wireBar() {
  $('t-fish').onclick = () => { S.fish = !S.fish; S.hoe = false; hud(); if (S.fish) toast('Fishing on: tap the pond to cast.'); };
  $('t-hoe').onclick = () => { S.hoe = !S.hoe; S.fish = false; hud(); if (S.hoe) toast('Till on: tap grass inside your fence.'); };
  $('t-seed').onclick = () => { const i = SEEDS.indexOf(S.seed); for (let k = 1; k <= 3; k++) { const s = SEEDS[(i + k) % 3]; if (cnt(s) > 0 || k == 3) { S.seed = s; break; } } hud(); };
  $('t-eat').onclick = () => openEat();
  $('t-drink').onclick = () => {
    if (S.can < 1) { toast('Your bucket is empty. Fill it at the pond.'); return; }
    if (P.drink >= 98) { toast("You're not thirsty."); return; }
    S.can--; P.drink = clamp(P.drink + (S.home.filter ? 38 : 25)); hooks.float('💧', P.x, P.y); hud();
  };
  $('t-bag').onclick = () => openBag();
  $('t-pot').onclick = () => openPots();
}

/* ---------- the lake ---------- */
function openPots() {
  let s = '<h2>🦀 Pots</h2><p class="sub">Drop a pot over the side and come back in two days. Sometimes there is something in it, sometimes not. Hauling a pot gives it back to you.</p>';
  s += li('🦀', 'Crab pot', 'you have ' + cnt('crabpot') + ' · crabs, often', B('pot', 'Set one', 'crabpot', !cnt('crabpot')));
  s += li('🦞', 'Lobster pot', 'you have ' + cnt('lobsterpot') + ' · lobsters, if you are lucky', B('pot', 'Set one', 'lobsterpot', !cnt('lobsterpot')));
  if (!cnt('crabpot') && !cnt('lobsterpot')) s += '<p class="sub">The general store sells crab and lobster pots.</p>';
  open(s + '<div class="row">' + B('close', 'Back to rowing', '', false, 'alt') + '</div>');
}
acts.pot = t => { close(); castPot(t); hud(); };
/** A message in a bottle: nobody can read it, but you can tell a little. */
function openBottle(i: number) {
  const o = S.o[i];
  if (!o) return;
  let n = o.n * 7919;
  const r = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647;
  const word = () => Array.from({ length: 2 + Math.floor(r() * 6) }, () => 'aeiounrstlmdhcw'[Math.floor(r() * 15)]).join('');
  const lines = Array.from({ length: 4 }, () => Array.from({ length: 3 + Math.floor(r() * 3) }, word).join(' '));
  open('<h2>🍾 A message in a bottle</h2><p class="sub">You pull out the cork and unroll the note. The ink has run and the writing is in no language you know.</p>' +
    '<div class="note">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div>' +
    '<p class="sub">All you can make out is ' + NOTES[o.n % NOTES.length] + '.</p><div class="row">' + B('throwb', '🌊 Throw it back', String(i)) + '</div>');
}
acts.throwb = v => { close(); throwBottle(+v); };

/* ---------- HUD ---------- */
/** The reeling bar: called every frame by the world scene. */
let reelOn = false;
export function reelUI() {
  const f = rt.fishing, r = f && f.ph == 1 ? f.reel : null;
  if (!r) { if (reelOn) { reelOn = false; $('reel').hidden = true; document.body.classList.remove('reeling'); } return; }
  if (!reelOn) { reelOn = true; $('reel').hidden = false; document.body.classList.add('reeling'); }
  const g = $('reel-g') as HTMLElement, m = $('reel-m') as HTMLElement;
  g.style.left = ((r.c - r.w / 2) * 100) + '%'; g.style.width = (r.w * 100) + '%';
  m.style.left = (r.pos * 100) + '%';
  $('reel-p').textContent = '🐟'.repeat(r.hits) + '·'.repeat(Math.max(0, r.need - r.hits)) + (r.miss ? '  ' + '✕'.repeat(r.miss) : '');
}
export function hud() {
  if (!S) return;
  ($('b-hp') as HTMLElement).style.width = P.hp + '%'; ($('b-food') as HTMLElement).style.width = P.food + '%';
  ($('b-drink') as HTMLElement).style.width = P.drink + '%'; ($('b-en') as HTMLElement).style.width = P.en + '%';
  const m = Math.floor(S.min), se = season();
  $('clock').textContent = SEAS[se] + ' · Day ' + S.day + ' · ' + String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor((m % 60) / 10) * 10).padStart(2, '0') + ' ' +
    (S.rain ? (se == 3 ? '❄️' : '🌧️') : m >= 1200 ? '🌙' : '☀️') + (S.pw && S.pw.on ? ' ⚡' : '');
  $('purse').textContent = '🪙 ' + S.coins + '  🪵 ' + cnt('wood') + '  🪨 ' + cnt('stone');
  $('can-n').textContent = 'Drink ' + S.can + '/' + S.canMax;
  if (cnt(S.seed) < 1) { const alt = SEEDS.find(k => cnt(k) > 0); if (alt) S.seed = alt; }
  const t = IT[S.seed].seed!;
  $('seed-i').textContent = IT[t].i; $('seed-n').textContent = 'Seed ×' + cnt(S.seed);
  $('t-hoe').classList.toggle('on', S.hoe);
  ($('t-fish') as HTMLButtonElement).hidden = !S.rod; $('t-fish').classList.toggle('on', S.fish);
  ($('t-pot') as HTMLButtonElement).hidden = !S.rowing;
  ($('t-hoe') as HTMLButtonElement).hidden = !!S.rowing; ($('t-seed') as HTMLButtonElement).hidden = !!S.rowing;
  $('hint').textContent = hintText();
  for (const id of ['c-coffee', 'c-phone', 'c-stand']) ($(id) as HTMLButtonElement).hidden = !rt.sit;
  ($('c-eat') as HTMLButtonElement).hidden = !!rt.sit;
}

/* ---------- start screens ---------- */
const esc = (t: string) => String(t).replace(/[&<>"']/g, '');
function scr(html: string) { $('screen').innerHTML = html; $('screen').hidden = false; uiState.screenOpen = true; }
function scrClose() { $('screen').hidden = true; uiState.screenOpen = false; uiState.stage = ''; hud(); }
function showTitle() {
  uiState.stage = 'title';
  scr('<div class="title" data-a="menu"><div class="logo">🌱</div><h1>Welcome to<b>Cosy Smallholding</b></h1><p class="blink">Press any key to continue</p><p class="sub2">or tap anywhere</p>' +
    (packFailed() ? '<p class="sub2">⚠️ The Tiny Farm art didn\'t load, so this is the drawn style. Refresh the page to try again.</p>' : '') + '</div>');
}
acts.menu = () => {
  uiState.stage = 'menu';
  if (!uiState.hasSave) return acts.diff('');
  scr('<div class="card"><h2>🌱 Cosy Smallholding</h2><p class="sub">' + esc(S.look.name) + "'s smallholding · Day " + S.day + ' · ' + D().n + '</p>' +
    '<button class="opt" data-a="cont"><b>▶ Continue</b><small>Pick up where you left off</small></button>' +
    '<button class="opt" data-a="diff"><b>✨ New game</b><small>Choose a difficulty and create your characters</small></button></div>');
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
acts.pick = v => { C = defCfg(); C.diff = +v; cmode = 'new'; ctab = 'p'; creator(); };

/* ---------- character creator ---------- */
let C: Config = defCfg(), ctab = 'p', cmode: 'new' | 'edit' = 'new';
type Who = { name: string; skin?: string; shirt?: string; hat?: string; coat?: string; patch?: string; ears?: number; [k: string]: any };
const tgt = (k: string): Who => (k == 'p' ? C.p : k == 'dog' ? C.dog : C.nb[+k]);
acts.cedit = () => {
  C = defCfg(); C.p = Object.assign({}, S.look);
  if (S.dog) C.dog = { name: S.dog.name, coat: S.dog.coat, patch: S.dog.patch, ears: S.dog.ears };
  C.nb = S.npcs.map(n => { const d = S.nd[n.id]; return { name: d.name, role: d.role, skin: d.skin || SKIN[1], shirt: d.shirt, hat: d.hat }; });
  C.n = C.nb.length; cmode = 'edit'; ctab = 'p'; close(); creator();
};
function creator() {
  uiState.stage = 'creator';
  const old = document.querySelector('#screen .crb'), top = old ? old.scrollTop : 0;
  const sw = (k: string, key: string, list: string[]) => '<div class="sws">' + list.map(c => '<button class="sw' + (tgt(k)[key] == c ? ' on' : '') + '" style="background:' + (c || 'transparent') + '" data-a="sw" data-v="' + k + '|' + key + '|' + c + '" aria-label="' + key + '">' + (c ? '' : '✕') + '</button>').join('') + '</div>';
  let s = '<div class="card cr"><h2>' + (cmode == 'new' ? 'Who lives here?' : 'Characters') + '</h2><div class="tabs">' +
    [['p', 'You'], ['dog', 'Dog'], ['nb', 'Neighbours']].map(([k, l]) => '<button class="tab' + (ctab == k ? ' on' : '') + '" data-a="tab" data-v="' + k + '">' + l + '</button>').join('') + '</div><div class="crb">';
  if (ctab == 'p') s += '<div class="pvw"><canvas data-pv="p" width="192" height="192"></canvas></div><label>Name</label><input type="text" data-f="p|name" maxlength="14" value="' + esc(C.p.name) + '"><label>Skin</label>' + sw('p', 'skin', SKIN) + '<label>Shirt</label>' + sw('p', 'shirt', COL) + '<label>Hat</label>' + sw('p', 'hat', HATC);
  else if (ctab == 'dog') s += '<div class="pvw"><canvas data-pv="dog" width="192" height="192"></canvas></div><label>Name</label><input type="text" data-f="dog|name" maxlength="14" value="' + esc(C.dog.name) + '"><label>Coat</label>' + sw('dog', 'coat', COAT) +
    '<label>Patches</label>' + sw('dog', 'patch', ['', '#f3ede2', '#2e2a28', '#8a5a34', '#d98a3d', '#b7b2ab']) +
    '<label>Ears</label><div class="row" style="margin-top:0">' + B('ears', 'Floppy', '0', false, C.dog.ears ? 'alt' : '') + B('ears', 'Pointy', '1', false, C.dog.ears ? '' : 'alt') + '</div>';
  else {
    if (cmode == 'new') s += '<label>Neighbours: <span id="nlab">' + C.n + '</span></label><input type="range" min="1" max="15" value="' + C.n + '" data-f="n"><p class="sub">More neighbours means a bigger map, more ponds and more people to trade with.</p>';
    for (let i = 0; i < C.n; i++) {
      const d = C.nb[i];
      s += '<div class="nbr"><canvas data-pv="' + i + '" width="96" height="96"></canvas><div class="nbf"><input type="text" data-f="' + i + '|name" maxlength="14" value="' + esc(d.name) + '">' +
        (cmode == 'new' ? '<select data-f="' + i + '|role">' + RK.map(r => '<option value="' + r + '"' + (r == d.role ? ' selected' : '') + '>' + ROLES[r].title + '</option>').join('') + '</select>' : '<small class="sub">' + ROLES[d.role].title + '</small>') + '</div>' +
        '<div class="nbc"><button class="dot" style="background:' + d.skin + '" data-a="cyc" data-v="' + i + '|skin" aria-label="Skin"></button><button class="dot" style="background:' + d.shirt + '" data-a="cyc" data-v="' + i + '|shirt" aria-label="Shirt"></button>' +
        '<button class="dot" style="background:' + d.hat + '" data-a="cyc" data-v="' + i + '|hat" aria-label="Hat"></button><button class="dot" data-a="dice" data-v="' + i + '" aria-label="Randomise">🎲</button></div></div>';
    }
    s += '<p class="sub">Tap the dots to change skin, shirt and hat. 🎲 shuffles the look.</p>';
  }
  s += '</div><div class="row">' + B('cback', cmode == 'new' ? 'Back' : 'Cancel', '', false, 'alt') + B('go', cmode == 'new' ? '🌱 Start farming' : 'Save') + '</div></div>';
  scr(s);
  const nb = document.querySelector('#screen .crb');
  if (nb) nb.scrollTop = top;
  previews();
}
/** Draws each preview from the same textures the game uses, so what you pick is what you get. */
function previews() {
  document.querySelectorAll<HTMLCanvasElement>('#screen canvas[data-pv]').forEach(c => {
    const k = c.dataset.pv!, g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    if (k == 'dog') {
      const f = framePreview(dogTexture(C.dog.coat, C.dog.patch, C.dog.ears), 'i0'), sc = (c.width * 0.8) / f.w;
      g.drawImage(f.img, f.x, f.y, f.w, f.h, (c.width - f.w * sc) / 2, (c.height - f.h * sc) / 2 + c.height * 0.04, f.w * sc, f.h * sc);
    } else {
      const o = tgt(k), f = framePreview(charTexture(o.skin!, o.shirt!, o.hat!), 'idle'), sc = (c.height * 0.95) / f.h;
      g.drawImage(f.img, f.x, f.y, f.w, f.h, c.width / 2 - f.w * sc * CHAR_ORIGIN[0], c.height * 0.06, f.w * sc, f.h * sc);
    }
  });
}
acts.tab = v => { ctab = v; creator(); };
acts.sw = v => { const [k, key, c] = v.split('|'); tgt(k)[key] = c; creator(); };
acts.ears = v => { C.dog.ears = +v; creator(); };
acts.cyc = v => {
  const [k, key] = v.split('|'), L = key == 'skin' ? SKIN : key == 'shirt' ? COL : HATC, o = tgt(k);
  o[key] = L[(L.indexOf(o[key]) + 1) % L.length]; creator();
};
acts.dice = k => { const o = tgt(k); o.skin = SKIN[Math.floor(Math.random() * SKIN.length)]; o.shirt = COL[Math.floor(Math.random() * COL.length)]; o.hat = HATC[Math.floor(Math.random() * HATC.length)]; creator(); };
acts.cback = () => { cmode == 'new' ? acts.diff('') : scrClose(); };
acts.go = () => {
  const nm = (t: string, d: string) => esc(t).trim().slice(0, 14) || d;
  C.p.name = nm(C.p.name, 'Farmer'); C.dog.name = nm(C.dog.name, 'Patch');
  C.nb.forEach((d, i) => (d.name = nm(d.name, NAMES[i])));
  if (cmode == 'new') { newGame(C); rt.started = true; uiState.hasSave = true; save(); scrClose(); acts.howto(''); return; }
  applyLooks(C); scrClose();
};
function wireCreator() {
  $('screen').addEventListener('input', e => {
    const el = e.target as HTMLInputElement, f = el.dataset.f;
    if (!f) return;
    if (f == 'n') { C.n = +el.value; $('nlab').textContent = String(C.n); return; }
    const [k, key] = f.split('|');
    tgt(k)[key] = el.value;
  });
  $('screen').addEventListener('change', e => { if ((e.target as HTMLElement).dataset.f == 'n') creator(); });
}

/* ---------- wiring ---------- */
export function initUI() {
  hooks.toast = toast;
  hooks.open = open;
  ui.openHome = openHome;
  ui.openStore = openStore;
  ui.openStation = () => openStation();
  ui.openMarket = openMarket;
  ui.openCafe = openCafe;
  ui.askTrainHome = askTrainHome;
  ui.openBottle = openBottle;
  $('c-coffee').onclick = () => { if (orderCoffee()) hud(); };
  $('c-phone').onclick = () => openPhone();
  $('c-stand').onclick = () => { stand(); hud(); };
  $('c-eat').onclick = () => openEat();
  $('c-bag').onclick = () => openBag();
  ui.openTalk = n => openTalk(n);
  wireBar();
  wireCreator();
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
  $('pause').onclick = e => { (e.currentTarget as HTMLElement).blur(); setPaused(!uiState.paused); };
  $('paused').onclick = () => setPaused(false);
  addEventListener('keydown', e => {
    const typing = (e.target as HTMLElement)?.tagName == 'INPUT';
    if (!typing && !uiState.screenOpen && (e.key == 'p' || e.key == 'P')) { setPaused(!uiState.paused); e.preventDefault(); return; }
    if (uiState.paused) { if (e.key == 'Escape' || e.key == ' ' || e.key == 'Enter') { setPaused(false); e.preventDefault(); } return; }
    if (uiState.screenOpen) { if (uiState.stage == 'title') acts.menu(''); return; }
    if (uiState.modalOpen && e.key == 'Escape') close();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); setPaused(true); } });
  setInterval(save, 15000);

  uiState.hasSave = load();
  if (!uiState.hasSave) newGame(defCfg());
  showTitle();
}
