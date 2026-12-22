// Game state and rules, ported from the original HTML version.
// Rendering lives in scenes/WorldScene.ts and menus in ui.ts; this file only talks to them through `hooks`.
import {
  IT, CROPS, SEEDS, DIFF, RAINP, SEAS, CW, CH, ROLES, RK, NAMES, SKIN, COL, HATC, COAT, ROOFS, SAVE_KEY, DAYLEN, RECIPES, UTIL,
  TICKET, TRAINS, COOKBOOK, MARKET_SELLS, COFFEE, LAST_TRAIN, LAKE_W, POT_DAYS
} from './data';

/* ---------- types ---------- */
export interface Obj { k: string; [key: string]: any }
export interface Look { name: string; skin: string; shirt: string; hat: string }
export interface Player { x: number; y: number; dir: number; hp: number; food: number; drink: number; en: number }
export interface Dog { name: string; coat: string; patch: string; ears: number; x: number; y: number; dir: number; pet: number }
export interface NeighbourDef { name: string; role: string; skin: string; shirt: string; hat: string; roof: string; hl: number; hx: number; hy: number }
export interface Npc {
  id: string; x: number; y: number; dir: number; f: number; talk: boolean; gift: boolean; tr: boolean;
  stock: Record<string, number>; purse: number; can: number; in: boolean; req: any; help: number; plots: number[];
}
export interface State {
  v: number; diff: number; day: number; min: number; rain: boolean; W: number; H: number;
  g: number[]; o: (Obj | null)[]; hp: { x: number; y: number }; pond: { x: number; y: number };
  nd: Record<string, NeighbourDef>; look: Look; p: Player; inv: Record<string, number>; coins: number;
  can: number; canMax: number; home: { lvl: number; [k: string]: any }; npcs: Npc[]; animals: Animal[];
  rod: number; fish: boolean; ride: number | null; seed: string; hoe: boolean; faints: number; won: boolean;
  seenHelp: boolean; dog: Dog | null; caught: Record<string, number>; wind?: number; pw?: { on: boolean; sol: number; wnd: number } | null;
  /** Railway: station position (top-left of the building), return half held, in the city now, market sales today. */
  st?: { x: number; y: number }; ret?: number; city?: boolean; mkt?: { d: number; s: Record<string, number> };
  /** Coffees drunk today, and the day each neighbour last had a coffee with you. */
  cof?: { d: number; n: number }; met?: Record<string, number>;
  /** The lake: its first column, the jetty's landward end; out in the boat; bottles found. */
  lake?: { x0: number; jx: number; jy: number }; rowing?: boolean; bottles?: number;
  /** Trophies earned (id: day) and the counts some of them need. */
  ach?: Record<string, number>; stats?: Stats;
}
/** Counts kept for trophies the rest of the save can't answer. */
export interface Stats { harv: number; kinds: Record<string, number>; cooked: Record<string, number>; rides: number; trips: number; last: number; reqs: number; clean?: number }
/** Count something for the trophies. */
export const stats = (): Stats => S.stats || (S.stats = { harv: 0, kinds: {}, cooked: {}, rides: 0, trips: 0, last: 0, reqs: 0 });
export function stat(k: 'harv' | 'rides' | 'trips' | 'last' | 'reqs') { const t = stats(); t[k]++; return t; }
export interface Config {
  diff: number; n: number; p: Look; dog: { name: string; coat: string; patch: string; ears: number };
  nb: { name: string; role: string; skin: string; shirt: string; hat: string }[];
}

/* ---------- hooks: filled in by the renderer and UI ---------- */
export const hooks = {
  toast: (_m: string) => {},
  float: (_txt: string, _x: number, _y: number) => {},
  tile: (_i: number) => {}, // one tile changed
  world: () => {}, // many tiles changed, or a whole new world
  burst: (_kind: string, _x: number, _y: number) => {}, // particle effect at a tile
  open: (_html: string) => {}, // open a modal sheet
  dayFade: () => {},
  train: (_dir: 'out' | 'in', _done: () => void) => { _done(); }, // the train pulls in, then leaves
  city: (_on: boolean) => {}, // switch between the farm and the city screen
  pause: (_on: boolean) => {} // freeze or unfreeze the world
};

/* ---------- state ---------- */
export let S!: State;
export let P!: Player;
export let W = 54, H = 40;
export let HOME = { x: 10, y: 24 }, POND = { x: 26, y: 17 };
export let ND: Record<string, NeighbourDef & Record<string, any>> = {};
/** While in the city, the farm's map waits here and S.g / S.o / W / H hold the city's. */
let farm: null | { g: number[]; o: (Obj | null)[]; W: number; H: number } = null;

type Job = { x?: number; y?: number; dog?: number; n?: string; an?: number; tries: number };
export interface Animal { k: string; x: number; y: number; dir: number; fed: number; wool: number; milk: number; manure?: number }
/** Per-neighbour runtime state (not saved). */
/** Reeling: a marker sweeps across a bar (0 to 1); strike when it's on the target. */
export interface Reel { pos: number; dir: number; speed: number; c: number; w: number; hits: number; need: number; miss: number; clean: boolean }
/** How hard each kind of catch fights: hits to land it, marker speed (bars a second) and target width (share of the bar). */
export const REEL_TIERS = { junk: { need: 1, speed: 0.35, w: 0.5 }, common: { need: 2, speed: 0.55, w: 0.32 }, uncommon: { need: 3, speed: 0.8, w: 0.24 }, rare: { need: 4, speed: 1.1, w: 0.17 }, veryrare: { need: 5, speed: 1.45, w: 0.12 } };
export const REEL_MISSES = 3;
export function reelTier(k: string): keyof typeof REEL_TIERS {
  if (k == 'boot' || k == 'seaweed') return 'junk';
  if (k == 'goldcarp' || k == 'octopus') return 'veryrare';
  if (k == 'pike' || k == 'squid') return 'rare';
  if (k == 'fish' || k == 'mackerel') return 'common';
  return 'uncommon';
}
export interface NpcRt { path: number[][]; wait: number; task: null | { type: string; x: number; y: number }; work: number; bub: null | { t: string; ttl: number }; greet: number; moving: boolean }
export const rt = {
  path: [] as number[][], Q: [] as Job[], job: null as Job | null, busy: 0,
  act: null as null | { x: number; y: number; t: number },
  now: 0, keys: {} as Record<string, boolean>, face: [0, 1], started: false,
  DR: { path: [] as number[][], t: 0, hold: 0, moving: false, bub: null as null | { t: string; ttl: number } },
  R: {} as Record<string, NpcRt>,
  AR: [] as { wait: number; tx: number; ty: number; moving: boolean }[],
  /** ph 0: waiting for a bite; ph 1: reeling (see Reel). */
  fishing: null as null | { x: number; y: number; ph: number; t: number; k?: string; reel?: Reel },
  warnF: false, warnD: false,
  /** City only: the chair you are sitting on, and a friend from the farm on their way or at your table. */
  sit: null as null | { x: number; y: number; tab: number; other: number[] },
  guest: null as null | Guest
};
export interface Guest { id: string; x: number; y: number; dir: number; path: number[][]; st: 'travel' | 'walk' | 'sit' | 'leave'; t: number; bub: null | { t: string; ttl: number }; chair: number[]; moving: boolean }

/* ---------- helpers ---------- */
export const I = (x: number, y: number) => y * W + x;
export const inb = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
export const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const rnd = (n: number) => Math.floor(Math.random() * n);
export const pick = <T>(a: T[]) => a[rnd(a.length)];
export const cnt = (k: string) => (k == 'coins' ? S.coins : S.inv[k] || 0);
export const add = (k: string, n: number) => { if (k == 'coins') S.coins += n; else S.inv[k] = (S.inv[k] || 0) + n; };
export const season = () => Math.floor((S.day - 1) / 5) % 4;
export const D = () => DIFF[S.diff == null ? 1 : S.diff];
export const npc = (id: string) => S.npcs.find(n => n.id == id)!;
export function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function land() { const e = S.home.land; return { x0: HOME.x - 1, y0: HOME.y + 3, x1: HOME.x + 7 + (e ? 3 : 0), y1: HOME.y + 8 + (e ? 2 : 0) }; }
export function inLand(x: number, y: number) { const l = land(); return x >= l.x0 && x <= l.x1 && y >= l.y0 && y <= l.y1; }
function homeRects() { return [[HOME.x - 2, HOME.y - 1, 19, 13], [POND.x, POND.y - 7, 5, 5], ...Object.values(ND).map(d => [d.hx - 2, d.hy - 1, 10, 9])]; }
function inHomeRect(x: number, y: number) { return homeRects().some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h); }
export function walk(x: number, y: number) {
  if (!inb(x, y)) return false;
  const i = I(x, y);
  if (S.g[i] == 2 || S.g[i] == 4) return false; // water, railway
  const o = S.o[i];
  return !o || o.k == 'crop';
}
/** Out in the boat you can only go on open lake water. */
export const inLake = (x: number, _y = 0) => !!S.lake && !S.city && x >= S.lake.x0;
export const rowable = (x: number, y: number) => inb(x, y) && inLake(x, y) && S.g[I(x, y)] == 2 && !S.o[I(x, y)];
/** Where the player can go: on foot, or by boat. */
const pwalk = (x: number, y: number) => (S.rowing ? rowable(x, y) : walk(x, y));
function fl(txt: string, x = P.x, y = P.y) { hooks.float(txt, x, y); }
const toast = (m: string) => hooks.toast(m);

/* ---------- character defaults ---------- */
export function defCfg(): Config {
  return {
    diff: 1, n: 3, p: { name: 'Farmer', skin: SKIN[1], shirt: COL[0], hat: HATC[0] },
    dog: { name: 'Patch', coat: COAT[0], patch: '#f3ede2', ears: 0 },
    nb: NAMES.map((name, i) => ({ name, role: RK[i % RK.length], skin: SKIN[(i * 2 + 1) % 5], shirt: COL[(i + 1) % COL.length], hat: HATC[(i + 1) % HATC.length] }))
  };
}

/* ---------- world generation ---------- */
export function newGame(C: Config) {
  const df = C.diff;
  const inv = [
    { bread: 4, berry: 6, potato_seed: 6, carrot_seed: 5, wheat_seed: 3, wood: 4 },
    { bread: 2, berry: 4, potato_seed: 4, carrot_seed: 3, wheat_seed: 2, wood: 2 },
    { bread: 1, berry: 2, potato_seed: 3, carrot_seed: 2, wheat_seed: 1 }
  ][df] as Record<string, number>;
  S = {
    v: 2, diff: df, day: 1, min: 360, rain: false, g: [], o: [], W: 0, H: 0, hp: { x: 0, y: 0 }, pond: { x: 0, y: 0 }, nd: {},
    look: Object.assign({}, C.p),
    p: { x: 0, y: 0, dir: 1, hp: 100, food: [85, 75, 65][df], drink: [85, 75, 65][df], en: 100 },
    inv, coins: [25, 12, 5][df], can: 6, canMax: 10,
    home: { lvl: 1, barrel: 0, bw: 0, well: 0, coop: 0, eggs: 0, land: 0, blanket: 0 },
    npcs: [], animals: [], rod: 0, fish: false, ride: null, seed: 'potato_seed', hoe: false, faints: 0, won: false, seenHelp: false,
    dog: null, caught: {}
  };
  gen(C);
  S.p.x = HOME.x; S.p.y = HOME.y + 2;
  S.dog = Object.assign({}, C.dog, { x: HOME.x + 1, y: HOME.y + 2, dir: 1, pet: 0 });
  boot();
}

function gen(C: Config) {
  const n = C.n, slots = n + 2, cols = Math.max(2, Math.ceil(Math.sqrt(slots * 1.3))), rows = Math.max(2, Math.ceil(slots / cols));
  W = S.W = cols * CW + 4; H = S.H = rows * CH + 4;
  const pc = [cols >> 1, rows >> 1], org = (c: number, r: number) => [c * CW + 2, r * CH + 2];
  let [a0, b0] = org(pc[0], pc[1]);
  POND = S.pond = { x: a0 + 10, y: b0 + 7 };
  [a0, b0] = org(pc[0] - 1, pc[1]);
  HOME = S.hp = { x: a0 + 3, y: b0 + 2 };
  const cells: number[][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    if (!(r == pc[1] && (c == pc[0] || c == pc[0] - 1))) cells.push([c, r, Math.hypot(c - pc[0], r - pc[1]) + Math.random() * 0.3]);
  cells.sort((a, b) => a[2] - b[2]);
  const ponds = [[POND.x, POND.y, 5.4, 3.5]];
  cells.slice(n).forEach(([c, r]) => { const [a, b] = org(c, r); ponds.push([a + 10, b + 7, 3.4, 2.4]); });
  S.nd = {};
  cells.slice(0, n).forEach(([c, r], i) => {
    const [a, b] = org(c, r), d = C.nb[i];
    S.nd['n' + i] = { name: d.name, role: d.role, skin: d.skin, shirt: d.shirt, hat: d.hat, roof: ROOFS[i % ROOFS.length], hl: 2 + (i % 2), hx: a + 3, hy: b + 2 };
  });
  const g = (S.g = new Array(W * H).fill(0)), o = (S.o = new Array(W * H).fill(null));
  const F = [[POND.x - 8, POND.y + 6, 5]], RKS = [[POND.x + 8, POND.y + 6, 4]];
  for (let k = Math.round((W * H) / 380); k--;) F.push([rnd(W), rnd(H), 5 + rnd(4)]);
  for (let k = Math.round((W * H) / 520); k--;) RKS.push([rnd(W), rnd(H), 3 + rnd(2)]);
  const near = (L: number[][], x: number, y: number) => { let m = 0; for (const [a, b, r] of L) m = Math.max(m, 1 - Math.hypot(x - a, y - b) / r); return m; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = I(x, y);
    if (ponds.some(([a, b, rx, ry]) => { const dx = (x - a) / rx, dy = (y - b) / ry; return dx * dx + dy * dy + (hash(x, y) - 0.5) * 0.3 < 1; })) { g[i] = 2; continue; }
    const r = Math.random(), f = 0.045 + 0.45 * near(F, x, y), k = 0.012 + 0.3 * near(RKS, x, y);
    if (r < f) o[i] = { k: 'tree', g: 3, hp: 3 };
    else if (r < f + k) o[i] = { k: 'rock', hp: 3 };
    else if (r > 0.975) o[i] = { k: 'bush', b: 1, t: 0 };
  }
  const homes: [string, number, number, number, number][] = [['p', HOME.x, HOME.y, 19, 13], ...Object.entries(S.nd).map(([id, d]) => [id, d.hx, d.hy, 10, 9] as [string, number, number, number, number])];
  for (const [id, hx, hy, w, h] of homes) {
    for (let y = hy - 1; y < hy - 1 + h; y++) for (let x = hx - 2; x < hx - 2 + w; x++) if (inb(x, y)) { o[I(x, y)] = null; if (g[I(x, y)] == 2) g[I(x, y)] = 0; }
    for (let d = 0; d < 4; d++) o[I(hx + (d % 2), hy + (d >> 1))] = { k: 'h', own: id, m: d == 0 ? 1 : 0 };
    let x = hx, y = hy + 2;
    const sx = Math.sign(POND.x - x) || 1, sy = Math.sign(POND.y - y);
    while (x != POND.x && g[I(x, y)] != 2) { g[I(x, y)] = 1; o[I(x, y)] = null; x += sx; }
    if (sy) while (g[I(x, y)] != 2 && y != POND.y) { g[I(x, y)] = 1; o[I(x, y)] = null; y += sy; }
  }
  for (const [id, d] of Object.entries(S.nd)) {
    const plots: number[] = [], rl = ROLES[d.role];
    for (let y = d.hy + 4; y <= d.hy + 5; y++) for (let x = d.hx; x <= d.hx + 3; x++) {
      const i = I(x, y);
      g[i] = 3; plots.push(i);
      o[i] = { k: 'crop', t: rl.crop, s: rnd(CROPS[rl.crop].days), w: 1, d: 0, own: id };
    }
    const stock: Record<string, number> = {};
    for (const k in rl.sells) stock[k] = rl.sells[k][0];
    S.npcs.push({ id, x: d.hx, y: d.hy + 2, dir: 1, f: 0, talk: false, gift: false, tr: false, stock, purse: 40, can: 6, in: false, req: null, help: -9, plots });
  }
}

export function boot() {
  W = S.W; H = S.H; HOME = S.hp; POND = S.pond; ND = {};
  for (const id in S.nd) { const d = S.nd[id], r = ROLES[d.role]; ND[id] = Object.assign({}, r, d, { role: r.title, rk: d.role }); }
  rt.DR = { path: [], t: 0, hold: 0, moving: false, bub: null };
  S.caught = S.caught || {};
  if (S.v < 2) { for (const n of S.npcs) n.in = false; S.v = 2; } // stage 1 saves kept neighbours indoors
  rt.AR = []; rt.fishing = null;
  rt.R = {};
  for (const n of S.npcs) rt.R[n.id] = { path: [], wait: Math.random() * 2, task: null, work: 0, bub: null, greet: 0, moving: false };
  ensureStore();
  ensureLake();
  ensureStation();
  // a save made in the city wakes up back on the platform
  if (S.city || S.ret) { S.city = false; S.ret = 0; S.p.x = S.st!.x; S.p.y = H - 3; if (S.dog) { S.dog.x = S.st!.x + 1; S.dog.y = H - 3; } }
  farm = null; rt.sit = null; rt.guest = null;
  P = S.p; rt.path = []; rt.Q = []; rt.job = null; rt.busy = 0; rt.act = null;
  hooks.world();
  hooks.city(false);
}

export function save() {
  if (!rt.started) return;
  // in the city the live map is the city's: save the farm's instead
  const s = S.city && farm ? Object.assign({}, S, { g: farm.g, o: farm.o }) : S;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
}
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.g && s.g.length == s.W * s.H) { S = s; boot(); return true; }
  } catch { /* corrupt save: start fresh */ }
  return false;
}

function ensureStore() {
  const sx = POND.x + 2, sy = POND.y - 6, o0 = S.o[I(sx, sy)];
  if (o0 && o0.k == 'store') return;
  for (let y = sy - 1; y <= sy + 2; y++) for (let x = sx - 2; x <= sx + 2; x++) {
    if (!inb(x, y)) continue;
    const i = I(x, y), o = S.o[i];
    if (o && o.k != 'h') S.o[i] = null;
    if (S.g[i] == 3) S.g[i] = 0;
  }
  for (let x = POND.x; x <= sx + 1; x++) if (S.g[I(x, sy + 2)] == 0) S.g[I(x, sy + 2)] = 1;
  for (let d = 0; d < 4; d++) { const i = I(sx + (d % 2), sy + (d >> 1)); S.g[i] = 0; S.o[i] = { k: 'store', m: d == 0 ? 1 : 0 }; }
}

/** Railway along the bottom edge: track (ground 4), a platform, the station, a conductor and a path to the village. */
function ensureStation() {
  if (S.st && S.o[I(S.st.x, S.st.y)]?.k == 'station') return;
  const sx = POND.x, by = H - 6, ry = H - 2;
  for (let y = by - 1; y < H; y++) for (let x = sx - 5; x <= sx + 6; x++) {
    if (!inb(x, y)) continue;
    const i = I(x, y), o = S.o[i];
    if (o && o.k != 'h' && o.k != 'store') S.o[i] = null;
    if (S.g[i] == 2 || S.g[i] == 3) S.g[i] = 0;
  }
  for (let x = 0; x < W; x++) { const i = I(x, ry); S.g[i] = 4; if (S.o[i]?.k != 'h') S.o[i] = null; }
  for (let x = sx - 4; x <= sx + 5; x++) if (inb(x, ry - 1)) S.g[I(x, ry - 1)] = 1; // platform
  for (let x = sx - 1; x <= sx + 3; x++) S.g[I(x, by + 2)] = 1; // forecourt
  for (let d = 0; d < 4; d++) { const i = I(sx + (d % 2), by + (d >> 1)); S.g[i] = 0; S.o[i] = { k: 'station', m: d == 0 ? 1 : 0 }; }
  S.o[I(sx + 2, by + 1)] = { k: 'cond' }; S.g[I(sx + 2, by + 1)] = 1;
  // shortest way to an existing path, going round buildings, fields and water; then lay it
  const ok = (x: number, y: number) => {
    if (!inb(x, y)) return false;
    const i = I(x, y), o = S.o[i];
    return S.g[i] != 2 && S.g[i] != 4 && S.g[i] != 3 && !(o && ['h', 'store', 'station', 'cond'].includes(o.k));
  };
  const prev = new Int32Array(W * H).fill(-1), q = [I(sx, by + 2)];
  prev[q[0]] = q[0];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi], cx = c % W, cy = (c / W) | 0;
    if (cy < by - 1 && S.g[c] == 1) { for (let k = c; k != q[0]; k = prev[k]) { S.g[k] = 1; S.o[k] = null; } break; }
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!ok(nx, ny) || prev[I(nx, ny)] != -1) continue;
      prev[I(nx, ny)] = c; q.push(I(nx, ny));
    }
  }
  S.st = { x: sx, y: by };
}


/* ---------- the lake ---------- */
/** Widens the map by LAKE_W columns on the right for a lake with a sandy shore, a jetty and a rowing boat. Old saves get it too. */
function ensureLake() {
  if (S.lake) return;
  const oW = W, nW = W + LAKE_W, g: number[] = [], o: (Obj | null)[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < nW; x++) { const old = x < oW; g.push(old ? S.g[y * oW + x] : 0); o.push(old ? S.o[y * oW + x] : null); }
  for (const n of S.npcs) n.plots = n.plots.map(i => (i % oW) + Math.floor(i / oW) * nW);
  S.g = g; S.o = o; W = S.W = nW;
  // the shoreline wanders a little, and curves round to a beach above the railway
  const shore = (y: number) => Math.max(1, 2 + Math.round(Math.sin(y * 0.45) * 1.2 + Math.sin(y * 1.3 + 1) * 0.8) + (y > H - 9 ? (y - (H - 9)) * 2 : 0));
  for (let y = 0; y < H; y++) for (let c = 0; c < LAKE_W; c++) {
    const i = I(oW + c, y), s = y <= H - 5 ? shore(y) : 99;
    g[i] = y == H - 2 ? 4 : c >= s ? 2 : c >= s - 2 ? 5 : 0;
    if (g[i] == 0 && hash(oW + c, y) < 0.08 && y < H - 4) o[i] = { k: 'tree', g: 3, hp: 3 };
  }
  // a jetty out into the water, with the boat tied up at the end
  const jy = Math.floor((H - 6) / 2), s = shore(jy), jx = oW + s;
  for (let k = 0; k < 3; k++) { g[I(jx + k, jy)] = 6; o[I(jx + k, jy)] = null; }
  o[I(jx + 3, jy)] = { k: 'boat' };
  S.lake = { x0: oW, jx, jy };
  // a path from the jetty to the nearest path on the farm
  const ok = (x: number, y: number) => {
    if (!inb(x, y)) return false;
    const i = I(x, y), ob = S.o[i];
    return S.g[i] != 2 && S.g[i] != 4 && S.g[i] != 3 && S.g[i] != 6 && !(ob && ['h', 'store', 'station', 'cond'].includes(ob.k));
  };
  const prev = new Int32Array(W * H).fill(-1), q = [I(jx - 1, jy)];
  prev[q[0]] = q[0];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi], cx = c % W, cy = (c / W) | 0;
    if (S.g[c] == 1 && cy < H - 3) { for (let k = c; k != q[0]; k = prev[k]) { if (S.g[k] == 0) S.g[k] = 1; S.o[k] = null; } S.o[q[0]] = null; break; }
    for (const [dx, dy] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!ok(nx, ny) || prev[I(nx, ny)] != -1) continue;
      prev[I(nx, ny)] = c; q.push(I(nx, ny));
    }
  }
  spawnBottle(1);
}
/** Now and then a bottle washes up on the sand. */
function spawnBottle(chance = 0.4) {
  if (!S.lake || S.o.some(o => o && o.k == 'bottle') || Math.random() > chance) return;
  const c: number[] = [];
  for (let y = 0; y < H; y++) for (let x = S.lake.x0; x < W; x++) { const i = I(x, y); if (S.g[i] == 5 && !S.o[i] && nearWater(x, y)) c.push(i); }
  if (c.length) S.o[pick(c)] = { k: 'bottle', n: rnd(1000) };
}
/** What you can make out on a note from a bottle. */
export const NOTES = ['a little drawing of a boat', 'a sketch of a lighthouse', 'a pressed flower, gone brown', 'a drawing of a fish with a big smile', 'what might be a map, or possibly a cat',
  'a row of kisses at the bottom', 'a date, a very long time ago', 'a doodle of the moon and three stars', 'a smudged thumbprint in blue ink', 'a tiny painted seashell'];
export function throwBottle(i: number) {
  const o = S.o[i];
  if (!o || o.k != 'bottle') return;
  S.o[i] = null; hooks.tile(i);
  S.bottles = (S.bottles || 0) + 1;
  const x = i % W, y = (i / W) | 0, w = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => inb(x + a, y + b) && S.g[I(x + a, y + b)] == 2) || [0, 0];
  hooks.burst('splash', x + w[0] * 2, y + w[1] * 2);
  toast('Plop. Off it bobs, to somebody else.');
}
function boardBoat(i: number, tx: number, ty: number) {
  if (S.ride != null) dismount(true);
  S.o[i] = null; hooks.tile(i);
  P.x = tx; P.y = ty; S.rowing = true; S.hoe = false; rt.path = [];
  toast('You push off. Tap the water to row' + (S.rod ? ', 🎣 Fish for sea fish' : '') + ', 🦀 Pots to set a pot, and tap the shore to land.');
}
/** Tie the boat up where you are and step ashore onto (tx, ty), or just tie it up (sleeping, fainting). */
function moor(tx?: number, ty?: number) {
  if (!S.rowing) return;
  const i = I(Math.round(P.x), Math.round(P.y));
  S.o[i] = { k: 'boat' }; hooks.tile(i);
  S.rowing = false;
  if (tx != null) { P.x = tx; P.y = ty!; }
}
function boatAct(x: number, y: number): Action | null {
  const i = I(x, y), o = S.o[i], g = S.g[i];
  if (o) return o.k == 'pot' ? { t: 'haul' } : null;
  if (g == 2) return S.fish && S.rod && inLake(x, y) ? { t: 'fish' } : null;
  return walk(x, y) ? { t: 'land' } : null;
}
/** Drop a pot over the side, next to the boat. Returns false if you can't. */
export function castPot(t: string) {
  if (!S.rowing || cnt(t) < 1) return false;
  const px = Math.round(P.x), py = Math.round(P.y);
  const spot = [[P.dir, 0], [0, 1], [0, -1], [-P.dir, 0]].map(([a, b]) => [px + a, py + b]).find(([x, y]) => rowable(x, y));
  if (!spot) { toast('No room here. Row somewhere more open.'); return false; }
  const i = I(spot[0], spot[1]);
  add(t, -1); S.o[i] = { k: 'pot', t, d: S.day }; hooks.tile(i);
  hooks.burst('splash', spot[0], spot[1]); fl('🛟', spot[0], spot[1]);
  toast(IT[t].n + ' set. Check it in ' + POT_DAYS + ' days.');
  return true;
}
function haul(i: number) {
  const o = S.o[i]!, x = i % W, y = (i / W) | 0, left = POT_DAYS - (S.day - o.d);
  if (left > 0) { toast('Your ' + IT[o.t].n.toLowerCase() + '. Check back ' + (left == 1 ? 'tomorrow.' : 'in ' + left + ' days.')); return false; }
  S.o[i] = null; add(o.t, 1);
  const r = Math.random(), got: [string, number][] = [];
  if (o.t == 'lobsterpot') { if (r < 0.35) got.push(['lobster', 1]); else if (r < 0.6) got.push(['crab', 1]); }
  else if (r < 0.55) got.push(['crab', 1 + (Math.random() < 0.35 ? 1 : 0)]); else if (r < 0.7) got.push(['seaweed', 1 + rnd(2)]);
  if (!got.length) { toast('Empty. Something had the bait and left.'); fl('🫙', x, y); }
  for (const [k, n] of got) {
    add(k, n); fl('+' + n + ' ' + IT[k].i, x, y);
    if (k != 'seaweed') { const first = !S.caught[k]; S.caught[k] = (S.caught[k] || 0) + n; if (k == 'lobster') toast('🦞 A lobster! The fine dining kind.'); else if (first) toast('First crab in the book.'); }
  }
  hooks.burst('splash', x, y);
  return true;
}

/* ---------- the railway, the city and its market ---------- */
export const trainsRunning = () => S.min >= TRAINS[0] * 60 && S.min < TRAINS[1] * 60;
export function buyTicket() {
  if (S.coins < TICKET) return false;
  S.coins -= TICKET; add('ticket', 1); save();
  return true;
}
/** Board at the village: the train pulls in, takes you, and an hour later you are in the city. */
export function board() {
  if (cnt('ticket') < 1 || !trainsRunning() || S.city) return false;
  add('ticket', -1); S.ret = 1;
  if (S.ride != null) dismount(true);
  rt.Q = []; rt.job = null; rt.path = []; rt.fishing = null;
  P.x = S.st!.x; P.y = H - 3; P.dir = -1;
  if (S.dog) { S.dog.x = S.st!.x + 1; S.dog.y = H - 3; }
  hooks.train('out', () => { S.min += 60; S.city = true; stat('trips'); enterCity(); hooks.city(true); save(); });
  return true;
}
/** The return half: back to the village platform, an hour later. */
export function goHome() {
  if (!S.city) return;
  rt.sit = null; rt.guest = null;
  leaveCity();
  S.city = false; S.ret = 0; S.min += 60;
  P.x = S.st!.x; P.y = H - 3; P.dir = 1;
  if (S.dog) { S.dog.x = S.st!.x + 1; S.dog.y = H - 4; }
  hooks.city(false);
  hooks.train('in', () => save());
}
function mkt() { if (!S.mkt || S.mkt.d != S.day) S.mkt = { d: S.day, s: {} }; return S.mkt; }
/** Half as much again as the item is worth, less 8% for each one already sold today (never under half). */
export const mktPrice = (k: string) => Math.max(1, Math.round((IT[k].v || 0) * 1.5 * Math.max(0.5, 1 - 0.08 * (mkt().s[k] || 0))));
export function mktSell(k: string) {
  if (cnt(k) < 1) return 0;
  const p = mktPrice(k);
  add(k, -1); S.coins += p; mkt().s[k] = (mkt().s[k] || 0) + 1;
  return p;
}
export function mktBuy(k: string, n = 1) {
  const p = k == 'book' ? COOKBOOK : MARKET_SELLS.find(m => m[0] == k)![1] * n;
  if (S.coins < p || (k == 'book' && S.home.book)) return false;
  S.coins -= p;
  if (k == 'book') S.home.book = 1; else add(k, n);
  save();
  return true;
}


/* ---------- the city: a small walkable map swapped in for the farm's ---------- */
/** Ground codes in the city: 100 + a Tiny City tile, 300 + a Tiny Town tile. All walkable. */
const CT = (n: number) => 100 + n, TT = (n: number) => 300 + n;
/** Where you step off the train, under the station door. */
export const CITY_ARR = [2, 4];
/** Buildings along the top: x, width, look. */
const BLDS: [number, number, string][] = [[0, 4, 'station'], [4, 3, 'grey'], [7, 4, 'red'], [11, 3, 'brown'], [14, 5, 'cafe'], [19, 3, 'flats']];
const SHOPS: Record<string, string> = {
  grey: 'Offices. Nobody in there wants to buy a turnip.',
  red: 'A bakery. It smells good, but your bread is better.',
  brown: 'A bookshop, shut on market day.',
  flats: 'Flats above a launderette. Somebody is practising the trumpet.'
};
function genCity() {
  // rows: 0-3 buildings, 4-6 pavement, 7-8 road, 9 pavement, 10-14 the green, 15 pavement, 16-17 river (footbridge at 10-11), 18-23 park
  const W = 22, H = 24, g: number[] = new Array(W * H).fill(CT(88)), o: (Obj | null)[] = new Array(W * H).fill(null);
  const at = (x: number, y: number) => y * W + x;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const h = hash(x + 400, y + 400), i = at(x, y);
    if (y == 7 || y == 8) { const cross = x == 2 || x == 3 || x == 15 || x == 16; g[i] = CT(y == 7 ? (cross ? 64 : 63) : cross ? 76 : 75); }
    else if ((y >= 10 && y <= 14) || y >= 18) g[i] = TT(h < 0.1 ? 2 : h < 0.3 ? 1 : 0);
    else if ((y == 16 || y == 17) && x != 10 && x != 11) g[i] = 2;
    else if (h < 0.14) g[i] = CT(100);
  }
  for (const [x0, w, v] of BLDS) for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < w; dx++) o[at(x0 + dx, dy)] = { k: 'bld', v, w, m: dx == 0 && dy == 0 ? 1 : 0 };
  const put = (x: number, y: number, ob: Obj) => { o[at(x, y)] = ob; };
  // street furniture: lamps by the kerb, a bin, a postbox, a hydrant and planters
  for (const x of [6, 12, 21]) put(x, 6, { k: 'ctile', n: ['c86', 'c98'] });
  put(9, 4, { k: 'ctile', n: ['c102'] }); put(12, 4, { k: 'ctile', n: ['c96'] }); put(18, 9, { k: 'ctile', n: ['c109'] });
  put(19, 9, { k: 'ctile', n: ['c81'] }); put(20, 9, { k: 'ctile', n: ['c82'] }); put(21, 9, { k: 'ctile', n: ['c83'] });
  // the café terrace: two tables, a chair either side, and the barista by the door
  for (const tx of [14, 18]) { put(tx - 1, 5, { k: 'chair', f: 1 }); put(tx, 5, { k: 'ctab', c: 0 }); put(tx + 1, 5, { k: 'chair', f: -1 }); }
  put(17, 4, { k: 'barista' });
  // the farmers' market on the green: three stalls, the vendor behind the middle one, and a few shoppers
  for (const sx of [2, 5, 8]) for (let d = 0; d < 4; d++) put(sx + (d % 2), 11 + (d >> 1), { k: 'stall', m: d == 0 ? 1 : 0 });
  put(6, 10, { k: 'vendor' });
  put(1, 12, { k: 'ctile', n: ['c121'] }); put(10, 13, { k: 'ctile', n: ['c108'] });
  // a little park on the right
  for (const [x, y] of [[13, 11], [20, 11], [17, 13], [21, 14]]) put(x, y, { k: 'ctile', n: ['c68', 'c80'], tree: 1 });
  for (let k = 0; k < 3; k++) put(14 + k, 14, { k: 'ctile', n: ['c' + (93 + k)] });
  // across the footbridge: a quiet park by the river
  for (const [x, y] of [[2, 19], [6, 21], [15, 19], [19, 21], [1, 23], [13, 23], [21, 19], [8, 23]]) put(x, y, { k: 'ctile', n: ['c68', 'c80'], tree: 1 });
  for (const x0 of [4, 16]) for (let k = 0; k < 3; k++) put(x0 + k, 19, { k: 'ctile', n: ['c' + (93 + k)] });
  for (let k = 0; k < 3; k++) put(9 + k, 21, { k: 'ctile', n: ['c' + (81 + k)] });
  return { g, o, W, H };
}
export function enterCity() {
  farm = { g: S.g, o: S.o, W, H };
  const c = genCity();
  S.g = c.g; S.o = c.o; W = c.W; H = c.H;
  P.x = CITY_ARR[0]; P.y = CITY_ARR[1]; P.dir = 1;
  if (S.dog) { S.dog.x = P.x + 1; S.dog.y = P.y; }
  S.hoe = false; S.fish = false; rt.fishing = null;
  rt.path = []; rt.Q = []; rt.job = null; rt.sit = null; rt.guest = null; rt.DR.path = [];
  hooks.world();
}
function leaveCity() {
  if (!farm) return;
  S.g = farm.g; S.o = farm.o; W = farm.W; H = farm.H; farm = null;
  rt.path = []; rt.Q = []; rt.job = null; rt.sit = null; rt.guest = null; rt.DR.path = [];
  hooks.world();
}
/** Out of the city with no train ride (you fainted). */
function quitCity() { leaveCity(); S.city = false; S.ret = 0; hooks.city(false); }

function cityAct(x: number, y: number): Action | null {
  const o = S.o[I(x, y)];
  if (!o) return null;
  switch (o.k) {
    case 'bld': return o.v == 'station' ? { t: 'cityhome' } : o.v == 'cafe' ? { t: 'cafe' } : { t: 'info', msg: SHOPS[o.v] };
    case 'stall': case 'vendor': return { t: 'market' };
    case 'barista': return { t: 'cafe' };
    case 'chair': return rt.guest && rt.guest.chair[0] == x && rt.guest.chair[1] == y ? { t: 'info', msg: 'Saved for ' + ND[rt.guest.id].name + '.' } : { t: 'sit' };
    case 'ctab': return { t: 'info', msg: 'Tap a chair to sit down.' };
    case 'ctile': return o.tree ? { t: 'info', msg: 'A plane tree. It could do with a good mulch.' } : null;
  }
  return null;
}

/* sitting at the café, coffee, and ringing a friend from the farm */
function sit(x: number, y: number) {
  const o = S.o[I(x, y)]!;
  rt.path = []; rt.Q = []; rt.job = null;
  P.x = x; P.y = y; P.dir = o.f;
  rt.sit = { x, y, tab: I(x + o.f, y), other: [x + 2 * o.f, y] };
  toast('You take a seat. Order a ☕ coffee, or 📱 ring a friend from the farm.');
}
export function stand() {
  if (!rt.sit) return;
  const t = S.o[rt.sit.tab];
  if (t && t.c) { t.c = 0; hooks.tile(rt.sit.tab); }
  rt.sit = null;
  const gu = rt.guest;
  if (!gu) return;
  const nm = ND[gu.id].name;
  if (gu.st == 'travel') { rt.guest = null; toast('You text ' + nm + ': change of plan, another time.'); return; }
  gu.st = 'leave'; gu.bub = { t: '👋', ttl: 1.6 };
  gu.path = bfs(Math.round(gu.x), Math.round(gu.y), (x, y) => x == CITY_ARR[0] && y == CITY_ARR[1]) || [];
}
const coffeeToday = () => { if (!S.cof || S.cof.d != S.day) S.cof = { d: S.day, n: 0 }; return S.cof; };
/** One cup, or two when your friend is at the table. Returns false if you can't. */
export function orderCoffee() {
  if (!rt.sit) return false;
  const gu = rt.guest && rt.guest.st == 'sit' ? rt.guest : null, cups = gu ? 2 : 1, cost = COFFEE * cups;
  if (S.coins < cost) { toast('You need 🪙' + cost + ' for ' + (cups == 2 ? 'two coffees.' : 'a coffee.')); return false; }
  S.coins -= cost;
  const c = coffeeToday(); c.n++;
  P.drink = clamp(P.drink + 20);
  if (c.n <= 2) P.en = clamp(P.en + 15);
  const t = S.o[rt.sit.tab]; if (t) { t.c = cups; hooks.tile(rt.sit.tab); }
  fl(c.n <= 2 ? '☕ +💪' : '☕');
  if (c.n == 3) toast('Any more coffee and you will be buzzing all the way home.');
  if (gu) {
    const n = npc(gu.id), d = ND[gu.id];
    S.met = S.met || {};
    const first = S.met[gu.id] != S.day;
    if (first) { S.met[gu.id] = S.day; n.f = clamp(n.f + 1, 0, 10); }
    gu.bub = { t: '☕', ttl: 2 };
    toast(d.name + ': “' + coffeeLine(gu.id) + '”' + (first ? ' ♥' : ''));
  }
  save();
  return true;
}
function coffeeLine(id: string) {
  const rk = ND[id].rk, L = ['Lovely to get off the farm for an hour.', 'City folk walk so fast. Where are they all going?', 'My treat next time.', 'We should make this a regular thing.'];
  const R: Record<string, string> = {
    baker: 'Their pastries are fine, but not a patch on fresh farm bread.', gardener: 'Not a weed in sight. Odd, isn\'t it?',
    shepherd: 'No sheep here at all. I keep counting pigeons instead.', fisher: 'Good coffee, but give me a flask by the pond any day.',
    woodcutter: 'All these buildings and not one log fire among them.', mason: 'Look at the stonework on that station. They don\'t build like that any more.'
  };
  if (R[rk]) L.push(R[rk], R[rk]);
  return pick(L);
}
/** Ring a neighbour. Returns what they say. */
export function callFriend(id: string) {
  const d = ND[id], n = npc(id);
  if (!rt.sit) return 'Sit down at a table first.';
  if (rt.guest) return 'You are already meeting ' + ND[rt.guest.id].name + '.';
  if (n.in || S.min >= TRAINS[1] * 60) return 'No answer. ' + d.name + ' must have turned in for the night.';
  rt.guest = { id, x: 0, y: 0, dir: 1, path: [], st: 'travel', t: 4 + Math.random() * 3, bub: null, chair: rt.sit.other, moving: false };
  return d.name + ': “' + pick(['Coffee in the city? I\'ll be on the next train!', 'Go on then. Save me a seat.', 'Ooh, I could do with a sit down. On my way.']) + '”';
}
function upGuest(dt: number) {
  const gu = rt.guest;
  if (!gu) return;
  gu.moving = false;
  if (gu.bub && (gu.bub.ttl -= dt) <= 0) gu.bub = null;
  const [cx, cy] = gu.chair;
  if (gu.st == 'travel') {
    if ((gu.t -= dt) > 0) return;
    gu.x = CITY_ARR[0]; gu.y = CITY_ARR[1]; gu.st = 'walk'; gu.bub = { t: '👋', ttl: 1.6 };
    gu.path = bfs(gu.x, gu.y, (x, y) => x == cx && Math.abs(y - cy) == 1) || [];
    gu.path.push([cx, cy]);
    toast(ND[gu.id].name + ' steps off the train.');
    return;
  }
  if (gu.path.length) { moveAlong(gu, gu.path, 2.8, dt); gu.moving = true; return; }
  if (gu.st == 'walk') {
    gu.st = 'sit'; gu.dir = S.o[I(cx, cy)]?.f || 1; gu.t = 4;
    toast(ND[gu.id].name + ' joins you. Order ☕ for two.');
  } else if (gu.st == 'sit') {
    if ((gu.t -= dt) <= 0) { gu.t = 5 + Math.random() * 4; if (!gu.bub) gu.bub = { t: pick(['💬', '😊', '☕']), ttl: 1.8 }; }
  } else if (gu.st == 'leave') rt.guest = null;
}
/** Tap your friend at the table for a word. */
function chat(gu: Guest) { if (gu.st == 'sit') { gu.bub = { t: '💬', ttl: 1.8 }; toast(ND[gu.id].name + ': “' + coffeeLine(gu.id) + '”'); } }

/* ---------- movement ---------- */
export function bfs(sx: number, sy: number, goal: (x: number, y: number) => boolean, ok = walk): number[][] | null {
  const prev = new Int32Array(W * H).fill(-1), q = [I(sx, sy)];
  prev[q[0]] = q[0];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi], cx = c % W, cy = (c / W) | 0;
    if (goal(cx, cy)) { const out: number[][] = []; let k = c; while (k != q[0]) { out.push([k % W, (k / W) | 0]); k = prev[k]; } return out.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!ok(nx, ny)) continue;
      const ni = I(nx, ny);
      if (prev[ni] != -1) continue;
      prev[ni] = c; q.push(ni);
    }
  }
  return null;
}
function moveAlong(e: { x: number; y: number; dir: number }, pa: number[][], sp: number, dt: number) {
  const [tx, ty] = pa[0], dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy), st = sp * dt;
  if (Math.abs(dx) > 0.01) e.dir = dx > 0 ? 1 : -1;
  if (d <= st) { e.x = tx; e.y = ty; pa.shift(); } else { e.x += (dx / d) * st; e.y += (dy / d) * st; }
}

/* ---------- player actions ---------- */
function tire(n: number) { n *= D().en; if (P.en < n) { toast('Too tired. Sleep or nap in your shack.'); return false; } P.en -= n; return true; }
function cropInfo(c: Obj) {
  const left = CROPS[c.t].days - c.s, nm = IT[c.t].n;
  if (season() == 3) return nm + ' — dormant until spring.';
  return nm + ' — ' + left + ' more watered day' + (left == 1 ? '' : 's') + ' to go.' + (c.w ? '' : ' Needs water.') + (c.f ? ' Manured: bigger harvest.' : '');
}
type Action = { t: string; msg?: string; own?: string };
export function actionAt(x: number, y: number): Action | null {
  if (!inb(x, y)) return null;
  if (S.city) return cityAct(x, y);
  if (S.rowing) return boatAct(x, y);
  const i = I(x, y), o = S.o[i], g = S.g[i];
  if (o) {
    if (o.k == 'h') return o.own == 'p' ? { t: 'home' } : { t: 'knock', own: o.own };
    if (o.k == 'barrel' || o.k == 'well' || o.k == 'coop' || o.k == 'hive') return { t: o.k };
    if (o.k == 'scare') return { t: 'info', msg: 'Your scarecrow, keeping watch over the field.' };
    if (o.k == 'kennel') return { t: 'info', msg: (S.dog ? S.dog.name : 'The dog') + "'s kennel." };
    if (o.k == 'store') return { t: 'store' };
    if (o.k == 'boat') return { t: 'board' };
    if (o.k == 'pot') return { t: 'haul' };
    if (o.k == 'bottle') return { t: 'bottle' };
    if (o.k == 'station' || o.k == 'cond') return { t: 'station' };
    if (o.k == 'solar' || o.k == 'turbine' || o.k == 'batt') return { t: 'info', msg: powerMsg() };
    if (o.k == 'toilet') return { t: 'info', msg: 'The composting toilet. Not glamorous, but the crops will thank you.' };
    if (o.k == 'tree') return o.g >= 3 ? { t: 'chop' } : { t: 'info', msg: 'A sapling. Give it a few days.' };
    if (o.k == 'rock') return { t: 'mine' };
    if (o.k == 'bush') return o.b ? { t: 'pick' } : { t: 'info', msg: 'No berries on this bush yet.' };
    if (o.k == 'crop') {
      if (o.own != 'p') return { t: 'info', msg: "That's " + ND[o.own].name + "'s " + IT[o.t].n.toLowerCase() + '. Best leave it.' };
      if (o.s >= CROPS[o.t].days) return { t: 'harvest' };
      if (!o.w && season() != 3) return S.can > 0 ? { t: 'water' } : { t: 'info', msg: 'Your bucket is empty. Fill it at the pond.' };
      if (!o.f && cnt('manure') > 0) return { t: 'manure' };
      return { t: 'info', msg: cropInfo(o) };
    }
  }
  if (g == 2) return S.fish && S.rod ? { t: 'fish' } : { t: 'fill' };
  if (g == 4) return { t: 'info', msg: 'The railway to the city. Talk to the conductor on the platform.' };
  if (g == 3 && inLand(x, y)) {
    if (season() == 3) return { t: 'info', msg: 'The ground is frozen. Plant again in spring.' };
    if (cnt(S.seed) > 0) return { t: 'plant' };
    const alt = SEEDS.find(s => cnt(s) > 0);
    if (alt) { S.seed = alt; return { t: 'plant' }; }
    return { t: 'info', msg: 'No seeds left. Harvest crops or buy some at the general store.' };
  }
  if (g == 0 && S.hoe) {
    if (inLand(x, y)) return { t: 'till' };
    return { t: 'info', msg: 'You can only till inside your own fence.' };
  }
  return null;
}

export const ui = { openHome: () => {}, openStore: () => {}, openStation: () => {}, openTalk: (_n: Npc) => {}, openMarket: () => {}, openCafe: () => {}, askTrainHome: () => {}, openBottle: (_i: number) => {} };

function doAct(j: Job, tx: number, ty: number) {
  if (j.dog) { petDog(); return false; }
  if (j.n) { ui.openTalk(npc(j.n)); return false; }
  if (j.an != null) { animalAct(S.animals[j.an]); return false; }
  const a = actionAt(tx, ty);
  if (!a) return false;
  const i = I(tx, ty), o = S.o[i]!;
  let again = false;
  if (tx != Math.round(P.x)) P.dir = tx > P.x ? 1 : -1;
  switch (a.t) {
    case 'info': toast(a.msg!); return false;
    case 'home': ui.openHome(); return false;
    case 'store': ui.openStore(); return false;
    case 'station': ui.openStation(); return false;
    case 'market': ui.openMarket(); return false;
    case 'cafe': ui.openCafe(); return false;
    case 'cityhome': ui.askTrainHome(); return false;
    case 'sit': sit(tx, ty); return false;
    case 'board': boardBoat(i, tx, ty); return false;
    case 'land': moor(tx, ty); return false;
    case 'haul': if (!haul(i)) return false; break;
    case 'bottle': ui.openBottle(i); return false;
    case 'knock': toast(npc(a.own!).in ? ND[a.own!].name + ' is asleep.' : ND[a.own!].name + "'s place. Nobody's in."); return false;
    case 'till': if (!tire(3)) return false; S.g[i] = 3; fl('⛏️', tx, ty); hooks.burst('dirt', tx, ty); break;
    case 'plant': { add(S.seed, -1); const t = IT[S.seed].seed!; S.o[i] = { k: 'crop', t, s: 0, w: S.rain ? 1 : 0, d: 0, own: 'p' }; fl(IT[t].i, tx, ty); hooks.burst('dirt', tx, ty); break; }
    case 'water': S.can--; o.w = 1; fl('💧', tx, ty); hooks.burst('splash', tx, ty); break;
    case 'harvest': {
      const y = CROPS[o.t].y + (o.f ? 2 : 0) + (S.home.scare ? 1 : 0), sd = 1 + (Math.random() < 0.35 ? 1 : 0);
      add(o.t, y); add(o.t + '_seed', sd); S.o[i] = null; stat('harv').kinds[o.t] = 1;
      fl('+' + y + ' ' + IT[o.t].i + ' +' + sd + '🌱', tx, ty); hooks.burst('sparkle', tx, ty); break;
    }
    case 'manure': add('manure', -1); o.f = 1; fl('💩 fed the soil', tx, ty); break;
    case 'hive':
      if (!(S.home.honey > 0)) { toast('The bees are still busy. Honey comes every other day.'); return false; }
      add('honey', S.home.honey); fl('+' + S.home.honey + ' 🍯', tx, ty); S.home.honey = 0; break;
    case 'chop': if (!tire(5)) return false; o.hp--; add('wood', 1); fl('+1 🪵', tx, ty); hooks.burst('chips', tx, ty); if (o.hp <= 0) S.o[i] = null; else again = true; break;
    case 'mine': if (!tire(6)) return false; o.hp--; add('stone', 1); fl('+1 🪨', tx, ty); hooks.burst('rubble', tx, ty); if (o.hp <= 0) S.o[i] = null; else again = true; break;
    case 'pick': { const n = 2 + rnd(2); add('berry', n); o.b = 0; o.t = 0; fl('+' + n + ' 🫐', tx, ty); break; }
    case 'fish':
      if (!tire(2)) return false;
      rt.fishing = { x: tx, y: ty, ph: 0, t: (1.5 + Math.random() * 3) * (season() == 3 ? 1.6 : 1) };
      return false;
    case 'fill':
    case 'well':
      if (S.can >= S.canMax) { toast('Bucket already full.'); return false; }
      S.can = S.canMax; fl('🪣 full', tx, ty); hooks.burst('splash', tx, ty); break;
    case 'barrel': {
      const n = Math.min(S.home.bw, S.canMax - S.can);
      if (n <= 0) { toast(S.home.bw <= 0 ? 'The barrel is empty. It fills when it rains.' : 'Bucket already full.'); return false; }
      S.home.bw -= n; S.can += n; fl('+' + n + ' 💧', tx, ty); break;
    }
    case 'coop':
      if (S.home.eggs <= 0) { toast('No eggs yet. The hens lay each morning.'); return false; }
      add('egg', S.home.eggs); fl('+' + S.home.eggs + ' 🥚', tx, ty); S.home.eggs = 0; break;
  }
  hooks.tile(i);
  rt.busy = 0.28; rt.act = { x: tx, y: ty, t: 0.28 };
  return again;
}

export function tapTile(tx: number, ty: number) {
  const a = actionAt(tx, ty);
  if (a && a.t == 'info') { toast(a.msg!); return; }
  if (a) { if (rt.Q.length < 12 && !rt.Q.some(q => q.x == tx && q.y == ty)) rt.Q.push({ x: tx, y: ty, tries: 0 }); return; }
  rt.Q = []; rt.job = null;
  const px = Math.round(P.x), py = Math.round(P.y);
  const pa = bfs(px, py, pwalk(tx, ty) ? (x, y) => x == tx && y == ty : (x, y) => Math.abs(x - tx) + Math.abs(y - ty) <= 1, pwalk);
  if (pa) rt.path = pa;
}

function petDog() {
  const d = S.dog!;
  fl('♥', d.x, d.y); rt.DR.bub = { t: '🐾', ttl: 1.4 }; rt.busy = 0.28;
  if (!d.pet) { d.pet = 1; P.en = clamp(P.en + 6); toast(d.name + ' wags and leans into your hand. You feel brighter.'); }
}
function upDog(dt: number) {
  const d = S.dog, DR = rt.DR;
  if (!d) return;
  DR.moving = false;
  if (DR.bub && (DR.bub.ttl -= dt) <= 0) DR.bub = null;
  if (DR.hold > 0) { DR.hold -= dt; return; }
  if (S.rowing) return; // waits on the shore
  const dist = Math.hypot(d.x - P.x, d.y - P.y);
  if (dist > 14) { d.x = Math.round(P.x); d.y = Math.round(P.y); DR.path = []; return; }
  DR.t -= dt;
  if (dist > 1.8 && DR.t <= 0) {
    DR.t = 0.4;
    const px = Math.round(P.x), py = Math.round(P.y);
    DR.path = bfs(Math.round(d.x), Math.round(d.y), (x, y) => Math.abs(x - px) + Math.abs(y - py) <= 1) || [];
  }
  if (DR.path.length && dist > 1.3) { moveAlong(d, DR.path, S.ride != null ? 9.5 : 5.4, dt); DR.moving = true; }
}

/** wx, wy are in the original 32-unit coordinates. */
export function tapWorld(wx: number, wy: number) {
  const T = 32;
  if (rt.fishing) { fishTap(); return; }
  const gu = rt.guest;
  if (gu && gu.st != 'travel' && Math.abs(gu.x * T + 16 - wx) < 18 && Math.abs(gu.y * T + 8 - wy) < 24) { chat(gu); return; }
  if (rt.sit) stand();
  if (S.ride != null && Math.abs(P.x * T + 16 - wx) < 17 && Math.abs(P.y * T + 4 - wy) < 26) { dismount(); return; }
  if (S.dog && Math.abs(S.dog.x * T + 16 - wx) < 15 && Math.abs(S.dog.y * T + 16 - wy) < 15) { rt.Q = [{ dog: 1, tries: 0 }]; rt.job = null; rt.path = []; return; }
  for (const n of S.city ? [] : S.npcs) {
    if (n.in) continue;
    if (Math.abs(n.x * T + 16 - wx) < 20 && Math.abs(n.y * T + 8 - wy) < 26) { rt.Q = [{ n: n.id, tries: 0 }]; rt.job = null; rt.path = []; rt.R[n.id].wait = 3; return; }
  }
  for (let i = 0; i < (S.city ? 0 : S.animals.length); i++) {
    const a = S.animals[i];
    if (S.ride === i) continue;
    if (Math.abs(a.x * T + 16 - wx) < 18 && Math.abs(a.y * T + 14 - wy) < 18) { rt.Q = [{ an: i, tries: 0 }]; rt.job = null; rt.path = []; return; }
  }
  tapTile(Math.floor(wx / T), Math.floor(wy / T));
}

export function useFacing() {
  if (rt.fishing) { fishTap(); return; }
  const px = Math.round(P.x), py = Math.round(P.y);
  const n = S.city ? null : S.npcs.find(n => !n.in && Math.hypot(n.x - px, n.y - py) < 1.6);
  if (n) { rt.Q = [{ n: n.id, tries: 0 }]; rt.job = null; return; }
  tapTile(px + rt.face[0], py + rt.face[1]);
}

function upPlayer(dt: number) {
  if (rt.act) { rt.act.t -= dt; if (rt.act.t <= 0) rt.act = null; }
  if (rt.busy > 0) { rt.busy -= dt; return; }
  if (rt.fishing) { upFish(dt); return; }
  if (rt.path.length) { moveAlong(P, rt.path, S.ride != null ? 8.5 : S.rowing ? 3.2 : 4.6, dt); return; }
  const px = Math.round(P.x), py = Math.round(P.y);
  if (!rt.job && rt.Q.length) rt.job = rt.Q[0];
  const job = rt.job;
  if (job) {
    let tx = job.x!, ty = job.y!;
    if (job.n) { const n = npc(job.n); if (n.in) { rt.Q.shift(); rt.job = null; return; } tx = Math.round(n.x); ty = Math.round(n.y); rt.R[n.id].wait = 2.5; }
    if (job.an != null) { const a = S.animals[job.an]; if (!a) { rt.Q.shift(); rt.job = null; return; } tx = Math.round(a.x); ty = Math.round(a.y); if (rt.AR[job.an]) rt.AR[job.an].wait = 3; }
    if (job.dog) { if (!S.dog) { rt.Q.shift(); rt.job = null; return; } tx = Math.round(S.dog.x); ty = Math.round(S.dog.y); rt.DR.hold = 2.5; }
    const done = () => { rt.Q.shift(); rt.job = null; };
    if (Math.abs(px - tx) + Math.abs(py - ty) <= 1) { if (!doAct(job, tx, ty)) done(); }
    else if (job.tries++ > 4) { toast("Can't reach that."); done(); }
    else { const pa = bfs(px, py, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) <= 1, pwalk); if (pa) rt.path = pa; else { toast(S.rowing ? "Can't row there." : "Can't get there."); done(); } }
    return;
  }
  const k = rt.keys;
  let dx = 0, dy = 0;
  if (k.ArrowLeft || k.a) dx = -1; else if (k.ArrowRight || k.d) dx = 1; else if (k.ArrowUp || k.w) dy = -1; else if (k.ArrowDown || k.s) dy = 1;
  if ((dx || dy) && rt.sit) stand();
  if (dx || dy) { rt.face = [dx, dy]; if (dx) P.dir = dx; if (pwalk(px + dx, py + dy)) rt.path = [[px + dx, py + dy]]; }
}

/* ---------- time ---------- */
export function newDay(msgs: string[] = []) {
  const prevWinter = season() == 3;
  S.day++; S.min = 360;
  const se = season();
  S.rain = Math.random() < RAINP[se] + D().rain;
  for (let i = 0; i < W * H; i++) {
    const o = S.o[i];
    if (!o) continue;
    if (o.k == 'crop') {
      if (!prevWinter) {
        if (o.w) { o.s++; o.d = 0; }
        else if (++o.d >= D().dry && o.s < CROPS[o.t].days) { S.o[i] = null; continue; }
      }
      o.w = ((S.rain || (S.home.irrig && o.own == 'p')) && se != 3) ? 1 : 0;
    } else if (o.k == 'bush') { if (!o.b && se != 3 && ++o.t >= 2) o.b = 1; }
    else if (o.k == 'tree' && o.g < 3) o.g++;
  }
  for (let k = 0; k < 3; k++) {
    const x = rnd(W), y = rnd(H), i = I(x, y);
    if (S.g[i] != 0 || S.o[i] || inHomeRect(x, y) || inPen(x, y)) continue;
    S.o[i] = k < 2 ? { k: 'tree', g: 0, hp: 3 } : Math.random() < 0.5 ? { k: 'rock', hp: 3 } : null;
  }
  const h = S.home;
  if (S.rain && h.barrel && se != 3) h.bw = Math.min(20, h.bw + 10);
  if (h.coop) h.eggs = Math.min(3, h.eggs + 1);
  if (S.ride != null) dismount(true);
  for (const a of S.animals) {
    if (a.fed) { if (a.k == 'sheep') a.wool = Math.min(3, a.wool + 1); else if (a.k == 'cow') { a.milk = 1; a.manure = 1; } else a.manure = Math.min(4, (a.manure || 0) + 2); }
    a.fed = 0;
  }
  if (h.hive && se != 3 && S.day % 2 == 0) h.honey = Math.min(2, (h.honey || 0) + 1);
  { const r = Math.random() + (se >= 2 ? 0.2 : 0) + (S.rain ? 0.25 : 0); S.wind = r < 0.4 ? 0 : r < 0.85 ? 1 : 2; }
  powerDay();
  if (S.pw) { if (S.pw.on) { if (h.well) S.can = S.canMax; } else msgs.push('🔌 Too dull and still. No power today.'); }
  if (h.toilet && S.day % 2 == 1) { add('manure', 1); msgs.push('The compost is ready: +1 💩'); }
  for (const n of S.npcs) {
    const d = ND[n.id];
    for (const k in d.sells) n.stock[k] = Math.min(d.sells[k][1], (n.stock[k] || 0) + d.sells[k][2]);
    n.purse = Math.min(60, n.purse + 10); n.talk = n.gift = n.tr = false; n.in = false; n.x = d.hx; n.y = d.hy + 2; n.can = 6;
    if (n.req && S.day - n.req.d > 3) n.req = null;
    if (!n.req && Math.random() < 0.3) n.req = { it: pick(d.asks), q: 2 + rnd(3), d: S.day };
    const r = rt.R[n.id];
    r.path = []; r.task = null; r.work = 0; r.wait = Math.random() * 3;
  }
  if (S.dog) {
    const d = S.dog;
    d.pet = 0; d.x = HOME.x + 1; d.y = HOME.y + 2; rt.DR.path = [];
    if (Math.random() < (h.kennel ? 1 : 0.35)) {
      const f = pick<[string, number]>([['berry', 2], ['potato_seed', 1], ['carrot_seed', 1], ['wheat_seed', 1], ['coins', 2], ['wood', 1], ['stone', 1]]);
      add(f[0], f[1]); msgs.push(d.name + ' dug up ' + f[1] + ' ' + IT[f[0]].i + ' for you.');
    }
  }
  if (P.food > 30 && P.drink > 30) P.hp = clamp(P.hp + 12 + (h.toilet ? 8 : 0));
  rt.path = []; rt.Q = []; rt.job = null; rt.fishing = null;
  spawnBottle();
  hooks.dayFade();
  const wx = se == 3 ? (S.rain ? '❄️ Snow today.' : 'Cold and clear.') : (S.rain ? '🌧️ Rain today — crops are watered.' : '☀️ Dry today.');
  toast('Day ' + S.day + ' · ' + SEAS[se] + '. ' + wx);
  if ((S.day - 1) % 5 == 0) toast(['🌱 Spring has come. Time to plant.', '☀️ Summer. Little rain, so keep watering.', '🍂 Autumn. Store food and firewood for winter.', '❄️ Winter. Nothing grows, and nights are cold.'][se]);
  msgs.forEach(toast);
  hooks.world();
  save();
}

export function sleep(passed: boolean) {
  moor();
  const h = S.home, msgs: string[] = [];
  let rest = [55, 75, 90, 100][h.lvl - 1] + (h.bed ? 15 : 0);
  if (passed) { rest *= 0.5; msgs.push('You nodded off where you stood. A poor night.'); }
  if (S.rain && h.lvl == 1 && season() != 3) { rest -= 15; msgs.push('Rain dripped through the roof all night.'); }
  if (season() == 3 && h.lvl < 4) {
    const need = (h.lvl == 3 ? 1 : 2) - (h.blanket ? 1 : 0);
    if (S.pw && S.pw.on) msgs.push('The electric heater kept the cold out.');
    else if (need <= 0) msgs.push('Snug under the wool blankets.');
    else if (cnt('wood') >= need) { add('wood', -need); msgs.push('Burned ' + need + ' 🪵 to keep warm.'); }
    else { P.hp -= [25, 18, 10][h.lvl - 1]; msgs.push('A freezing night with no firewood. ❄️'); }
  }
  P.en = clamp(Math.max(P.en, 0) + rest); P.food = clamp(P.food - 10); P.drink = clamp(P.drink - 12);
  P.x = HOME.x; P.y = HOME.y + 2;
  newDay(msgs);
}

function faint() {
  moor();
  S.faints++;
  const best = S.npcs.slice().sort((a, b) => b.f - a.f)[0], lost = Math.floor(S.coins * D().lose), who = ND[best.id].name;
  best.f = clamp(best.f + 1, 0, 10);
  S.coins -= lost;
  P.hp = 50; P.food = 50; P.drink = 50; P.en = 60; P.x = HOME.x; P.y = HOME.y + 2;
  newDay();
  hooks.open('<h2>You collapsed…</h2><p>' + who + ' found you, carried you home and sat with you through the night with soup and water.</p>' +
    (lost ? '<p class="sub">You dropped ' + lost + ' 🪙 somewhere along the way.</p>' : '') +
    '<p class="sub">Keep an eye on 🍽️ and 💧. Neighbours will help if you ask.</p><div class="row"><button class="b" data-a="close">Back on your feet</button></div>');
}

export function update(dt: number) {
  rt.now += dt;
  S.min += (dt * 1080) / DAYLEN;
  P.food = clamp(P.food - ((dt * 32) / DAYLEN) * D().dr * (S.home.cellar ? 0.85 : 1) * (S.pw && S.pw.on ? 0.85 : 1));
  P.drink = clamp(P.drink - ((dt * 42) / DAYLEN) * D().dr);
  if (P.food <= 0) P.hp -= dt * 0.4;
  if (P.drink <= 0) P.hp -= dt * 0.4;
  if (P.food < 25 && !rt.warnF) { rt.warnF = true; toast("You're getting hungry. Tap 🍽️ to eat."); } else if (P.food > 40) rt.warnF = false;
  if (P.drink < 25 && !rt.warnD) { rt.warnD = true; toast("You're thirsty. Tap 🪣 to drink."); } else if (P.drink > 40) rt.warnD = false;
  if (P.hp <= 0) { if (S.city) quitCity(); faint(); return; }
  if (S.city) {
    if (S.min >= LAST_TRAIN * 60) { toast('The last train home is leaving. You hurry to the platform.'); stat('last'); goHome(); return; }
    upPlayer(dt); upGuest(dt); upDog(dt);
    return;
  }
  if (S.min >= 1440) { sleep(true); return; }
  upPlayer(dt);
  for (const n of S.npcs) upNpc(n, dt);
  upAnimals(dt);
  upDog(dt);
}

/* ---------- building & cooking ---------- */
type Cost = Record<string, number>;
export interface Project { g: string; id: string; i: string; n: string; d: string; c: Cost; ok: (h: State['home']) => boolean }
export const PROJECTS: Project[] = [
  { g: 'Home', id: 'l2', i: '🔨', n: 'Patch the shack', d: 'Stops the leaks. Better sleep.', c: { wood: 8 }, ok: h => h.lvl == 1 },
  { g: 'Home', id: 'l3', i: '🪵', n: 'Log cabin & stove', d: 'Cook bread and stew. Warmer winters.', c: { wood: 18, stone: 8 }, ok: h => h.lvl == 2 },
  { g: 'Home', id: 'l4', i: '🏡', n: 'Cosy cottage', d: 'A proper home. No firewood needed.', c: { wood: 35, stone: 20, coins: 40 }, ok: h => h.lvl == 3 },
  { g: 'Home', id: 'bed', i: '🛏️', n: 'Feather bed', d: 'Sleep restores more energy.', c: { wood: 4, wool: 3 }, ok: h => !h.bed },
  { g: 'Home', id: 'blanket', i: '🧶', n: 'Wool blankets', d: 'Winter nights need one less log.', c: { wool: 4 }, ok: h => !h.blanket },
  { g: 'Home', id: 'cellar', i: '🧺', n: 'Root cellar', d: 'A well-stocked larder. Hunger bites slower.', c: { stone: 10, wood: 8 }, ok: h => !h.cellar },
  { g: 'Water', id: 'barrel', i: '🛢️', n: 'Rain barrel', d: 'Collects rainwater by your door.', c: { wood: 6 }, ok: h => !h.barrel },
  { g: 'Water', id: 'can', i: '🪣', n: 'Second bucket', d: 'Carry 20 water instead of 10.', c: { wood: 4, coins: 10 }, ok: () => S.canMax < 20 },
  { g: 'Water', id: 'well', i: '⛲', n: 'Well', d: 'Unlimited water at home.', c: { stone: 12, wood: 4 }, ok: h => !h.well },
  { g: 'Water', id: 'irrig', i: '🚿', n: 'Irrigation ditch', d: 'Waters every crop on your land each morning. Needs a well.', c: { stone: 15, wood: 10, coins: 30 }, ok: h => h.well && !h.irrig },
  { g: 'Farm', id: 'land', i: '🌾', n: 'More land', d: 'A bigger plot to farm.', c: { coins: 30 }, ok: h => !h.land },
  { g: 'Farm', id: 'scare', i: '👒', n: 'Scarecrow', d: 'Keeps the birds off. One extra from every harvest.', c: { wood: 3, wheat: 2 }, ok: h => !h.scare },
  { g: 'Farm', id: 'rod', i: '🎣', n: 'Fishing rod', d: 'Whittle a rod, buy a hook, and fish the pond.', c: { wood: 4, coins: 4 }, ok: () => !S.rod },
  { g: 'Farm', id: 'hive', i: '🐝', n: 'Beehive', d: 'A jar of honey every other day, spring to autumn.', c: { wood: 8, coins: 12 }, ok: h => !h.hive },
  { g: 'Animals', id: 'kennel', i: '🦴', n: 'Kennel', d: 'Your dog brings you something every morning.', c: { wood: 6 }, ok: h => !!S.dog && !h.kennel },
  { g: 'Animals', id: 'coop', i: '🐔', n: 'Chicken coop', d: 'An egg every morning.', c: { wood: 10, wheat: 4, coins: 15 }, ok: h => !h.coop },
  { g: 'Animals', id: 'pen', i: '🐑', n: 'Sheep paddock', d: 'Comes with two sheep. Feed them daily; shear in spring and summer.', c: { wood: 12, coins: 25 }, ok: h => !h.pen },
  { g: 'Animals', id: 'sheep', i: '🐑', n: 'Another sheep', d: 'Room for four in the paddock.', c: { coins: 18 }, ok: h => h.pen && herd('sheep') < 4 },
  { g: 'Animals', id: 'byre', i: '🐄', n: 'Cow paddock', d: 'Comes with a cow. Feed her daily for milk each morning.', c: { wood: 16, stone: 6, coins: 40 }, ok: h => !h.byre },
  { g: 'Animals', id: 'cow', i: '🐄', n: 'Another cow', d: 'Room for three in the paddock.', c: { coins: 35 }, ok: h => h.byre && herd('cow') < 3 },
  { g: 'Animals', id: 'stable', i: '🐴', n: 'Horse paddock', d: 'Comes with a horse to ride. Feed daily, and collect manure for your crops.', c: { wood: 20, stone: 8, coins: 50 }, ok: h => !h.stable },
  { g: 'Animals', id: 'horse', i: '🐴', n: 'Another horse', d: 'Room for two in the paddock.', c: { coins: 45 }, ok: h => h.stable && herd('horse') < 2 }
];
export const afford = (c: Cost) => Object.entries(c).every(([k, v]) => cnt(k) >= v);
const pay = (c: Cost) => Object.entries(c).forEach(([k, v]) => add(k, -v));

/** Returns true if this build won the game. */
export function build(id: string): boolean {
  const p = PROJECTS.find(p => p.id == id)!, h = S.home;
  if (!afford(p.c)) return false;
  pay(p.c);
  const put = (dx: number, dy: number, k: string) => { S.o[I(HOME.x + dx, HOME.y + dy)] = { k }; };
  if (id == 'l2') h.lvl = 2; else if (id == 'l3') h.lvl = 3; else if (id == 'l4') h.lvl = 4;
  else if (id == 'barrel') { h.barrel = 1; h.bw = S.rain ? 10 : 0; put(2, 1, 'barrel'); }
  else if (id == 'well') { h.well = 1; put(4, 1, 'well'); }
  else if (id == 'coop') { h.coop = 1; h.eggs = 0; put(6, 1, 'coop'); }
  else if (id == 'can') S.canMax = 20;
  else if (id == 'land') h.land = 1;
  else if (id == 'cellar' || id == 'irrig' || id == 'bed' || id == 'blanket') h[id] = 1;
  else if (id == 'rod') S.rod = 1;
  else if (id == 'pen') { h.pen = 1; clearPen('sheep'); addAnimal('sheep'); addAnimal('sheep'); }
  else if (id == 'byre') { h.byre = 1; clearPen('cow'); addAnimal('cow'); }
  else if (id == 'stable') { h.stable = 1; clearPen('horse'); addAnimal('horse'); }
  else if (id == 'sheep' || id == 'cow' || id == 'horse') addAnimal(id);
  else if (id == 'kennel') { h.kennel = 1; put(3, 0, 'kennel'); }
  else if (id == 'scare') { h.scare = 1; put(5, 0, 'scare'); }
  else if (id == 'hive') { h.hive = 1; h.honey = 0; put(-1, 1, 'hive'); }
  hooks.world();
  save();
  if (id == 'l4' && !S.won) { S.won = true; return true; }
  return false;
}
export function cook(id: string) {
  const r = RECIPES.find(r => r.id == id)!;
  if (!afford(r.c) || S.can < r.w || (r.book && !S.home.book)) return false;
  pay(r.c); S.can -= r.w; add(id, 1); stats().cooked[id] = 1;
  return true;
}

/* ---------- hint line ---------- */
export function hintText() {
  const l = land();
  let soil = 0, empty = 0, dry = 0, ripe = 0;
  for (let y = l.y0; y <= l.y1; y++) for (let x = l.x0; x <= l.x1; x++) {
    const i = I(x, y), o = S.o[i];
    if (S.g[i] == 3) { soil++; if (!o) empty++; }
    if (o && o.k == 'crop') { if (o.s >= CROPS[o.t].days) ripe++; else if (!o.w) dry++; }
  }
  const seeds = SEEDS.some(s => cnt(s) > 0), se = season(), h = S.home;
  if (P.food < 30) return 'You are hungry — tap 🍽️ Eat';
  if (P.drink < 30) return S.can > 0 ? 'You are thirsty — tap 🪣 to drink' : 'Thirsty and out of water — fill up at the pond';
  if (rt.fishing) return rt.fishing.ph ? 'Reeling! Tap when the marker is on the green' : 'Waiting for a bite…';
  if (S.rowing) return 'Rowing — tap the water to row' + (S.rod ? ', 🎣 to fish' : '') + ', 🦀 Pots to set a pot, tap the shore to land';
  if (S.city) {
    const gu = rt.guest;
    if (gu) return gu.st == 'travel' ? ND[gu.id].name + ' is on the way…' : gu.st == 'sit' ? 'Order ☕ for two, or tap ' + ND[gu.id].name + ' for a chat' : gu.st == 'leave' ? ND[gu.id].name + ' heads back to the station' : ND[gu.id].name + ' is on the way to your table';
    if (rt.sit) return 'Order a ☕ coffee, or 📱 ring a friend from the farm';
    if (S.min >= (LAST_TRAIN - 1) * 60) return 'The last train home leaves at ' + LAST_TRAIN + ':00 — tap the station';
    return 'Market stalls on the green · café on the right · station on the left';
  }
  if (P.en < 12) return 'Worn out — tap your shack to rest';
  if (S.min >= 1260) return 'It is late — tap your shack to sleep';
  if (ripe) return 'Crops are ready — tap them to harvest';
  if (se != 3) {
    if (!soil && seeds) return 'Tap ⛏️ Till, then tap grass inside your fence';
    if (empty && seeds) return 'Tap tilled soil to plant a seed';
    if (dry) return S.can > 0 ? 'Tap dry crops to water them' : 'Bucket empty — follow the path to the pond and tap the water';
  }
  if (S.ride != null) return 'Riding — tap yourself to dismount';
  if (S.animals.some(a => a.milk)) return 'Milk is ready — tap your cow';
  if (cnt('manure') > 0 && S.o.some(o => o && o.k == 'crop' && o.own == 'p' && !o.f && o.s < CROPS[o.t].days) && se != 3) return 'Tap a growing crop to spread manure on it';
  if (se < 2 && S.animals.some(a => a.k == 'sheep' && a.wool >= 3)) return 'A sheep is ready to shear — tap it';
  if (S.animals.some(a => !a.fed) && FEED.some(k => cnt(k) > 0)) return 'Your animals are hungry — tap them to feed';
  if (h.lvl == 1) return 'Next: 8 🪵 to patch the shack (tap trees, then your shack). You have ' + cnt('wood');
  if (!h.barrel) return 'Next: build a rain barrel at your shack (6 🪵)';
  if (h.lvl == 2) return 'Next: log cabin with a stove — 18 🪵 and 8 🪨';
  if (h.lvl == 3) return 'Next: the cosy cottage — 35 🪵, 20 🪨, 40 🪙';
  return se == 3 ? 'Keep warm. Spring is coming.' : 'A cosy life. Tend the farm and enjoy the seasons.';
}

export { SEAS };

/* ---------- neighbours ---------- */
const EMO: Record<string, string> = { harvest: '🧺', plant: '🌱', water: '💧', refill: '🪣', chop: '🪓', mine: '⛏️', fishn: '🎣' };
function nearWater(x: number, y: number) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inb(x + a, y + b) && S.g[I(x + a, y + b)] == 2); }
function think(n: Npc, r: NpcRt) {
  const d = ND[n.id], nx = Math.round(n.x), ny = Math.round(n.y), hr = S.min / 60, winter = season() == 3;
  const go = (type: string, tx: number, ty: number, goal?: (x: number, y: number) => boolean) => {
    const pa = bfs(nx, ny, goal || ((x, y) => Math.abs(x - tx) + Math.abs(y - ty) <= 1));
    if (!pa) { r.wait = 2; return; }
    r.task = { type, x: tx, y: ty }; r.path = pa;
  };
  if (hr >= 21) { go('home', d.hx, d.hy + 2, (x, y) => x == d.hx && y == d.hy + 2); return; }
  let dry: number[] | null = null;
  for (const i of n.plots) {
    const c = S.o[i], x = i % W, y = (i / W) | 0;
    if (c && c.k == 'crop' && c.s >= CROPS[c.t].days) { go('harvest', x, y); return; }
    if (!c && !winter) { go('plant', x, y); return; }
    if (c && c.k == 'crop' && !c.w && !winter && !dry) dry = [x, y];
  }
  if (dry) { if (n.can > 0) go('water', dry[0], dry[1]); else go('refill', 0, 0, nearWater); return; }
  const roll = Math.random();
  if (roll < 0.4 && d.task == 'fishn') { go('fishn', 0, 0, nearWater); return; }
  if (roll < 0.4 && (d.task == 'chop' || d.task == 'mine')) {
    const kind = d.task == 'chop' ? 'tree' : 'rock', c: number[][] = [];
    for (let y = d.hy - 9; y <= d.hy + 12; y++) for (let x = d.hx - 10; x <= d.hx + 12; x++) if (inb(x, y)) {
      const o = S.o[I(x, y)];
      if (o && o.k == kind && (kind == 'rock' || o.g >= 3)) c.push([x, y]);
    }
    if (c.length) { const [x, y] = pick(c); go(kind == 'tree' ? 'chop' : 'mine', x, y); return; }
  }
  if (roll < 0.75) {
    let tx = d.hx + rnd(11) - 4, ty = d.hy + 2 + rnd(8) - 2;
    if (Math.random() < 0.18) { const o = pick([[HOME.x + 1, HOME.y + 2], [POND.x, POND.y + 5], ...Object.values(ND).map(e => [e.hx + 1, e.hy + 2])]); tx = o[0]; ty = o[1]; }
    if (walk(tx, ty)) go('stroll', tx, ty, (x, y) => x == tx && y == ty); else r.wait = 1;
    return;
  }
  r.wait = 2 + Math.random() * 3;
}
function finish(n: Npc, r: NpcRt) {
  const t = r.task!, d = ND[n.id], i = I(t.x, t.y), c = S.o[i];
  r.task = null; r.wait = 0.4 + Math.random();
  const stock = (k: string, q: number) => { const m = d.sells[k] ? d.sells[k][1] : 8; n.stock[k] = Math.min(m, (n.stock[k] || 0) + q); };
  if (t.type == 'harvest' && c && c.k == 'crop') { S.o[i] = null; stock(c.t, 2); hooks.tile(i); }
  else if (t.type == 'plant' && !c) { S.o[i] = { k: 'crop', t: d.crop, s: 0, w: S.rain ? 1 : 0, d: 0, own: n.id }; hooks.tile(i); }
  else if (t.type == 'water' && c && c.k == 'crop') { c.w = 1; n.can--; hooks.tile(i); }
  else if (t.type == 'refill') n.can = 6;
  else if (t.type == 'chop') stock('wood', 1);
  else if (t.type == 'mine') stock('stone', 1);
  else if (t.type == 'fishn') stock('fish', 1);
}
function upNpc(n: Npc, dt: number) {
  const r = rt.R[n.id];
  if (n.in) return;
  r.moving = false;
  if (r.bub && (r.bub.ttl -= dt) <= 0) r.bub = null;
  r.greet -= dt;
  if (r.greet <= 0 && Math.hypot(n.x - P.x, n.y - P.y) < 2.2) { r.greet = 25; r.bub = { t: '👋', ttl: 1.6 }; }
  if (r.wait > 0) { r.wait -= dt; return; }
  if (r.work > 0) { if ((r.work -= dt) <= 0) finish(n, r); return; }
  if (r.path.length) { moveAlong(n, r.path, 2.5, dt); r.moving = true; return; }
  if (r.task) {
    const t = r.task;
    if (t.type == 'home') { n.in = true; r.task = null; return; }
    if (t.type == 'stroll') { r.task = null; r.wait = 1 + Math.random() * 3; return; }
    if (t.type != 'refill' && t.type != 'fishn' && Math.abs(t.x - n.x) > 0.4) n.dir = t.x > n.x ? 1 : -1;
    r.work = 1.1; r.bub = { t: EMO[t.type], ttl: 1.1 };
    return;
  }
  think(n, r);
}

/* ---------- trading & friendship ---------- */
export const sellP = (n: Npc, k: string) => Math.max(1, Math.ceil((IT[k].v || 0) * 1.5 * (1 - 0.03 * n.f)));
export const buyP = (n: Npc, k: string) => Math.max(1, Math.floor((IT[k].v || 0) * (ND[n.id].wants.includes(k) ? 1.1 : 0.6) * (1 + 0.03 * n.f)));
export const reward = (q: { it: string; q: number }) => Math.ceil((IT[q.it].v || 0) * q.q * 1.6) + 2;
export function sayLine(n: Npc) {
  const se = season(), hr = S.min / 60, L: string[] = [];
  if (S.rain && se != 3) L.push('Good rain for the crops. Saves us all a walk to the pond.');
  if (se == 3) L.push("Nothing grows in the cold. I hope your larder's full and your woodpile's high.");
  if (se == 2) L.push("Winter's close. Put food by and keep some firewood back for the nights.");
  if (se == 1) L.push('Dry old summer. Miss a few days of watering and the crops give up.');
  if (hr >= 19) L.push("Getting late. Don't work yourself into the ground.");
  if (S.home.lvl == 1) L.push("That roof of yours leaks, doesn't it? Eight lengths of wood would see it right.");
  if (!S.home.barrel) L.push('Put a barrel by your door. Rain fills it and saves the trek to the pond.');
  if (n.f >= 6) L.push("Glad you settled here. It's good to have a neighbour worth the name.");
  if (S.dog && Math.random() < 0.2) L.push('Good to see you, ' + S.look.name + '. And you, ' + S.dog.name + '. Who is a good dog?');
  if (!S.home.solar && !S.home.wind) L.push('Have you seen the general store by the big pond? Solar panels and wind turbines, of all things.');
  if (S.home.solar || S.home.wind) L.push('I saw your new contraption. Does it really keep the house warm with no fire?');
  const rk = ND[n.id].rk;
  if (rk == 'shepherd') L.push('Shear in spring or summer, never later. A sheep needs its coat for the cold.', 'Wool blankets on the bed and you will burn less wood come winter.');
  if (rk == 'fisher') L.push('Wait for the float to dip, then strike. Too early and you have nothing.', 'The fish bite slower through the ice, but they do bite.', "Don't rush the big ones. Wait for the line to come round to you, then strike.", 'Miss three times and the fish is off. A perch forgives you; a pike never does.');
  if (rk == 'gardener') L.push('Muck on the soil, that is the secret. I will take any manure you can spare.', 'A scarecrow and a bit of manure and you will hardly carry the harvest home.');
  if (rk == 'woodcutter') L.push('Three good swings fells a tree. I sell wood if your arms are tired.', 'A hot stew or a fresh loaf, now that I would pay well for.', 'Saplings come up on their own. Leave them a few days.');
  if (rk == 'baker') L.push("Two sheaves of wheat makes a loaf, once you've a stove to bake it.", 'Carrots and eggs. Those are what I am always short of.', 'I have seed to spare if you want to try wheat or potatoes.');
  if (rk == 'mason') L.push('A well saves a deal of walking. Twelve stone and a bit of timber.', 'There is good stone in the grey rocks, if you have the energy to break it.', 'Bring me carrots or wheat and I will see you right.');
  return pick(L);
}

/* ---------- animals ---------- */
export const FEED = ['wheat', 'carrot', 'potato', 'berry'];
export const PENS: Record<string, number[]> = {
  get sheep() { return [HOME.x + 8, HOME.y - 1, HOME.x + 11, HOME.y + 1]; },
  get cow() { return [HOME.x + 12, HOME.y - 1, HOME.x + 15, HOME.y + 1]; },
  get horse() { return [HOME.x + 12, HOME.y + 3, HOME.x + 15, HOME.y + 5]; }
};
export const herd = (k: string) => S.animals.filter(a => a.k == k).length;
function inPen(x: number, y: number) { return Object.values(PENS).some(p => x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]); }
function addAnimal(k: string) {
  const p = PENS[k];
  S.animals.push({ k, x: p[0] + Math.random() * (p[2] - p[0]), y: p[1] + Math.random() * (p[3] - p[1]), dir: 1, fed: 0, wool: k == 'sheep' ? 3 : 0, milk: 0 });
}
function clearPen(k: string) {
  const p = PENS[k];
  for (let y = p[1]; y <= p[3]; y++) for (let x = p[0]; x <= p[2]; x++) { S.o[I(x, y)] = null; if (S.g[I(x, y)] != 2) S.g[I(x, y)] = 0; }
}
function upAnimals(dt: number) {
  S.animals.forEach((a, i) => {
    const r = rt.AR[i] || (rt.AR[i] = { wait: Math.random() * 3, tx: a.x, ty: a.y, moving: false });
    r.moving = false;
    if (S.ride === i) return;
    if (r.wait > 0) { r.wait -= dt; return; }
    const dx = r.tx - a.x, dy = r.ty - a.y, d = Math.hypot(dx, dy);
    if (d < 0.05) { const p = PENS[a.k]; r.tx = p[0] + Math.random() * (p[2] - p[0]); r.ty = p[1] + Math.random() * (p[3] - p[1]); r.wait = 1.5 + Math.random() * 5; return; }
    const st = Math.min(0.7 * dt, d);
    if (Math.abs(dx) > 0.02) a.dir = dx > 0 ? 1 : -1;
    a.x += (dx / d) * st; a.y += (dy / d) * st; r.moving = true;
  });
}
function feed(a: Animal) {
  const k = FEED.find(k => cnt(k) > 0);
  if (!k) { toast('Nothing to feed ' + (a.k == 'cow' ? 'her' : 'them') + '. Wheat, carrots, potatoes or berries will do.'); return; }
  add(k, -1); a.fed = 1; fl(IT[k].i + ' ♥', a.x, a.y);
}
export function dismount(quiet = false) {
  const a = S.ride != null ? S.animals[S.ride] : null, p = PENS.horse;
  S.ride = null;
  if (a) { a.x = (p[0] + p[2]) / 2; a.y = (p[1] + p[3]) / 2; rt.AR = []; }
  if (!quiet) toast('You hop down. The horse trots back to the paddock.');
}
function animalAct(a: Animal) {
  if (!a) return;
  if (a.k == 'horse') {
    if (a.manure) { add('manure', a.manure); fl('+' + a.manure + ' 💩', a.x, a.y); a.manure = 0; }
    else if (!a.fed) feed(a);
    else { S.ride = S.animals.indexOf(a); P.dir = a.dir; stat('rides'); toast('Up you get. Tap yourself to dismount.'); }
    rt.busy = 0.28; return;
  }
  if (a.k == 'sheep') {
    if (a.wool >= 3 && season() < 2) { if (!tire(3)) return; add('wool', 3); a.wool = 0; fl('+3 🧶', a.x, a.y); hooks.burst('wool', a.x, a.y); }
    else if (!a.fed) feed(a);
    else toast(a.wool >= 3 ? 'A thick fleece, but it is too cold to shear. Wait for spring.' : 'Fed and content. Fleece ready after ' + (3 - a.wool) + ' more fed day' + (3 - a.wool == 1 ? '' : 's') + '.');
  } else {
    if (a.milk) { add('milk', 1); a.milk = 0; fl('+1 🥛', a.x, a.y); }
    else if (a.manure) { add('manure', a.manure); fl('+' + a.manure + ' 💩', a.x, a.y); a.manure = 0; }
    else if (!a.fed) feed(a);
    else toast('Fed and chewing the cud. There will be milk in the morning.');
  }
  rt.busy = 0.28;
}

/* ---------- fishing ---------- */
export const FISH: [string, number, string][] = [['fish', 45, 'Common'], ['crayfish', 18, 'Uncommon'], ['trout', 18, 'Uncommon'], ['pike', 9, 'Rare'], ['goldcarp', 3, 'Very rare'], ['boot', 7, '']];
/** Out in the boat on the lake. */
export const SEAFISH: [string, number, string][] = [['mackerel', 38, 'Common'], ['prawn', 16, 'Uncommon'], ['seabass', 16, 'Uncommon'], ['squid', 9, 'Rare'], ['octopus', 3, 'Very rare'], ['seaweed', 10, '']];
function rollFish(sea = false) {
  const late = S.min >= 1080, se = season();
  let tot = 0;
  const t = (sea ? SEAFISH : FISH).map(([k, w]) => { if (late && (k == 'pike' || k == 'goldcarp')) w *= 2; if (k == 'trout' && (se == 0 || se == 2)) w *= 1.5; tot += w; return [k, w] as [string, number]; });
  let r = Math.random() * tot;
  for (const [k, w] of t) if ((r -= w) < 0) return k;
  return 'fish';
}
/** Land what's on the line: into the bag and the Fish book. */
function landCatch(k: string, f: { x: number; y: number }) {
  if (k == 'boot') { toast('You reel in an old boot. Back it goes.'); return; }
  add(k, 1);
  if (k == 'seaweed') { fl('+1 ' + IT[k].i + ' ' + IT[k].n); return; }
  const first = !S.caught[k];
  S.caught[k] = (S.caught[k] || 0) + 1;
  fl('+1 ' + IT[k].i + ' ' + IT[k].n);
  hooks.burst(k == 'goldcarp' || k == 'octopus' ? 'sparkle' : 'splash', f.x, f.y);
  if (k == 'goldcarp') toast('✨ A golden carp! Hardly anyone ever lands one.');
  else if (k == 'octopus') toast('✨ An octopus! It looks as surprised as you are.');
  else if (k == 'squid') toast('A squid! Mind the ink.');
  else if (k == 'pike') toast('A pike! That one put up a fight.');
  else if (first) toast('First ' + IT[k].n.toLowerCase() + ' in the book.');
}
/** A tap while fishing: reel in early while waiting, or strike while reeling. */
export function fishTap() {
  const f = rt.fishing;
  if (!f) return;
  if (f.ph == 0) { toast('You reel in early.'); rt.fishing = null; rt.busy = 0.3; return; }
  const r = f.reel!, k = f.k!;
  if (Math.abs(r.pos - r.c) <= r.w / 2) {
    r.hits++;
    hooks.burst('splash', f.x, f.y);
    if (r.hits >= r.need) {
      if (r.clean && (k == 'goldcarp' || k == 'octopus')) stats().clean = 1;
      landCatch(k, f); rt.fishing = null; rt.busy = 0.3; return;
    }
    r.c = r.w / 2 + Math.random() * (1 - r.w); // the fish swims somewhere new
  } else {
    r.miss++; r.clean = false; r.hits = Math.max(0, r.hits - 1);
    if (r.miss >= REEL_MISSES) { toast(reelTier(k) == 'rare' || reelTier(k) == 'veryrare' ? 'Something big got away…' : 'It got away…'); rt.fishing = null; rt.busy = 0.3; return; }
  }
}
function upFish(dt: number) {
  const f = rt.fishing!;
  if (f.ph == 0) {
    if ((f.t -= dt) > 0) return;
    // a bite: start reeling
    const k = rollFish(!!S.rowing), tier = REEL_TIERS[reelTier(k)], d = S.diff;
    const w = tier.w * [1.25, 1, 0.8][d], speed = tier.speed * [0.8, 1, 1.2][d];
    f.ph = 1; f.k = k;
    f.reel = { pos: 0, dir: 1, speed, c: w / 2 + Math.random() * (1 - w), w, hits: 0, need: tier.need, miss: 0, clean: true };
    hooks.burst('splash', f.x, f.y);
    return;
  }
  const r = f.reel!;
  r.pos += r.dir * r.speed * dt;
  if (r.pos > 1) { r.pos = 2 - r.pos; r.dir = -1; } else if (r.pos < 0) { r.pos = -r.pos; r.dir = 1; }
}

/* ---------- power & sanitation ---------- */
/** Works out today's power. With keep=true it only refreshes the reading (after a purchase) without charging or draining. */
export function powerDay(keep = false) {
  const h = S.home;
  if (!h.solar && !h.wind) { S.pw = null; return; }
  const sol = (h.solar || 0) * (S.rain ? 1 : season() == 3 ? 2 : 3), wnd = h.wind ? [0, 2, 4][S.wind || 0] : 0, gen = sol + wnd, cap = (h.batt || 0) * 6;
  let b = Math.min(cap, h.charge || 0), on: boolean;
  if (gen >= 2) { on = true; if (!keep) b = Math.min(cap, b + gen - 2); }
  else if (b + gen >= 2) { on = true; if (!keep) b -= 2 - gen; }
  else { on = false; if (!keep) b = Math.min(cap, b + gen); }
  h.charge = b; S.pw = { on, sol, wnd };
}
export function powerMsg() {
  const h = S.home;
  if (!S.pw) return 'No power yet. A solar panel or wind turbine from the store will run a heater, a cold larder and a water pump.';
  return 'Power today: ☀️' + S.pw.sol + ' + 🌬️' + S.pw.wnd + ' of the 2 ⚡ your home needs. ' + (S.pw.on ? 'The home is powered.' : 'Not enough, so the home is dark today.') +
    (h.batt ? ' 🔋 ' + (h.charge || 0) + '/' + h.batt * 6 + ' banked.' : ' No battery to bank the spare.');
}
/** Buys a store utility and sets it up by the house. */
export function buyUtil(id: string) {
  const u = UTIL.find(u => u.id == id)!, h = S.home;
  if (S.coins < u.p || (h[id] || 0) >= u.max) return false;
  S.coins -= u.p; h[id] = (h[id] || 0) + 1;
  const put = (dx: number, dy: number, k: string) => { S.o[I(HOME.x + dx, HOME.y + dy)] = { k }; };
  if (id == 'solar') put(h.solar == 1 ? 2 : 4, -1, 'solar');
  else if (id == 'wind') put(6, -1, 'turbine');
  else if (id == 'batt') put(2, 0, 'batt');
  else if (id == 'toilet') put(-2, 0, 'toilet');
  if (id == 'solar' || id == 'wind' || id == 'batt') { if (S.wind == null) S.wind = 1; powerDay(true); }
  hooks.world(); save();
  return true;
}
/** Applies edited looks and names from the character creator to the running game. */
export function applyLooks(C: Config) {
  S.look = Object.assign({}, C.p);
  if (S.dog) Object.assign(S.dog, C.dog);
  S.npcs.forEach((n, i) => {
    const d = S.nd[n.id], c = C.nb[i];
    if (!c) return;
    d.name = c.name; d.skin = c.skin; d.shirt = c.shirt; d.hat = c.hat;
    Object.assign(ND[n.id], { name: c.name, skin: c.skin, shirt: c.shirt, hat: c.hat });
  });
  hooks.world(); save();
}
