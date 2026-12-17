// All art is baked once into textures at 2x resolution, then reused by sprites.
// Two styles: drawn in code (ported from the original game), or Kenney's Tiny Farm pack
// (CC0, public/assets/tiny-farm), topped up from Tiny Town, Tiny Battle and Tiny City. In pack mode each generator draws pack tiles instead,
// under the same texture keys, and anything the pack lacks stays drawn in a matching palette.
import Phaser from 'phaser';
import { CROPS } from '../data';

const R = 2; // texture resolution multiplier (art units -> texture pixels)
let ctx!: CanvasRenderingContext2D;
let scene!: Phaser.Scene;
export function initArt(s: Phaser.Scene) { scene = s; }

/* ---------- art pack (Kenney Tiny Farm, 16px tiles, 12 per row) ---------- */
export const ART_KEY = 'cosy-art';
/** True unless the player has switched back to the drawn style. */
export const wantPack = () => { try { return localStorage.getItem(ART_KEY) != 'drawn'; } catch { return true; } };
let PACK: CanvasImageSource | null = null;
export const usingPack = () => !!PACK;
/** True when the pack was wanted but its image failed to load, so the game fell back to drawn art. */
export const packFailed = () => wantPack() && !PACK;
export function setPack(img: CanvasImageSource | null) { PACK = img; }
/** Extra Kenney Tiny sheets, by letter: t = Tiny Town, b = Tiny Battle, c = Tiny City. Refer to their tiles as 't94', 'b37'... */
const SHEETS: Record<string, { img: CanvasImageSource; cols: number }> = {};
export function setSheet(id: string, img: CanvasImageSource | null, cols: number) { if (img) SHEETS[id] = { img, cols }; else delete SHEETS[id]; }
const hasSheet = (id: string) => !!PACK && !!SHEETS[id];
type TileRef = number | string;
function src(i: TileRef): [CanvasImageSource, number, number] {
  if (typeof i == 'number') return [PACK!, (i % 12) * 16, Math.floor(i / 12) * 16];
  const s = SHEETS[i[0]], n = +i.slice(1);
  return [s.img, (n % s.cols) * 16, Math.floor(n / s.cols) * 16];
}
/** Pack palette, used to recolour the drawn-only art so the two sit together. */
const KP = { out: '#3f2631', grass: '#84c669', grassD: '#4e974c', grassL: '#c6e58d', dirt: '#eaa56c', dirtM: '#cf8254', dirtD: '#b86542', dirtDD: '#8f4a33', water: '#5fa8d8', waterL: '#a7dcf2', waterD: '#3f72b0' };
const recolCache: Record<string, HTMLCanvasElement> = {};
/** A pack tile with some colours swapped (hex -> hex), cached. */
function recol(i: TileRef, map: Record<string, string>) {
  const key = i + JSON.stringify(map);
  if (recolCache[key]) return recolCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!;
  const [im, sx, sy] = src(i);
  g.drawImage(im, sx, sy, 16, 16, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16), px = d.data;
  const M: [number[], number[]][] = Object.entries(map).map(([a, b]) => [hexRgb(a), hexRgb(b)]);
  for (let k = 0; k < px.length; k += 4) {
    if (!px[k + 3]) continue;
    for (const [a, b] of M) if (px[k] == a[0] && px[k + 1] == a[1] && px[k + 2] == a[2]) { px[k] = b[0]; px[k + 1] = b[1]; px[k + 2] = b[2]; break; }
  }
  g.putImageData(d, 0, 0);
  return (recolCache[key] = c);
}
/** Pack textures keep hard pixel edges when scaled. */
function crisp<T extends string | TexRef>(r: T): T { scene.textures.get(typeof r == 'string' ? r : r.key).setFilter(Phaser.Textures.FilterMode.NEAREST); return r; }
function hexRgb(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(h: string, f: number) { const [r, g, b] = hexRgb(h), c = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); return '#' + [c(r), c(g), c(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
/** Draws pack tile i (or a recoloured copy) at art coordinates, crisp. One tile = 32 art units. */
function pt(i: TileRef | HTMLCanvasElement, x: number, y: number, w = 32, h = 32) {
  ctx.imageSmoothingEnabled = false;
  if (typeof i == 'number' || typeof i == 'string') { const [im, sx, sy] = src(i); ctx.drawImage(im, sx, sy, 16, 16, x, y, w, h); }
  else ctx.drawImage(i, 0, 0, 16, 16, x, y, w, h);
  ctx.imageSmoothingEnabled = true;
}
const SNOW = { '#c6e58d': '#ffffff', '#84c669': '#e3edf2' };
const AUTUMN = { '#84c669': '#d9a441', '#4e974c': '#b5652d', '#c6e58d': '#f2d27a' };
/** Pack-pixel dots (2 art units square) for small hand-placed details. */
function px2(col: string, pts: number[][]) { ctx.fillStyle = col; for (const [x, y] of pts) ctx.fillRect(x, y, 2, 2); }

/* ---------- hand-made pixel sprites (no Kenney pack has these; see GitHub issue #1) ----------
   Generated pixel grids, 1 char = 1 pack pixel (2 art units). PIX maps chars to colours. */
const PIX: Record<string, string> = {"B": "#b86542", "D": "#cf8254", "G": "#8b9bb4", "H": "#d9a441", "R": "#aa2c23", "W": "#eaa56c", "a": "#e0a03a", "b": "#5a7fc9", "c": "#b86542", "d": "#8f4a33", "e": "#fff7df", "g": "#c0cbdc", "h": "#f2d27a", "k": "#2b1f26", "l": "#cf8254", "m": "#5a3127", "o": "#3f2631", "p": "#c96f6f", "q": "#ffffff", "r": "#c34b35", "s": "#52607c", "u": "#7fd44a", "y": "#fdbe53"};
const PX_HORSE = [[".....................", ".....................", "................o.o..", "...............omoco.", "..............omccco.", "..............omckcco", ".............omccccco", ".............omccccco", "............omcccccdo", "............omcccooo.", "...oooooooooomccco...", ".mmcccccccccccccco...", ".mmcclllllllccccco...", ".mmcccccccccccccco...", ".mocccccccccccccco...", ".mocddddddddddddco...", "...occoccooooccocco..", "...occocco..occocco..", "...occocco..occocco..", "...ommommo..ommommo..", "....oo.oo....oo.oo...", "....................."], [".....................", ".....................", "................o.o..", "...............omoco.", "..............omccco.", "..............omckcco", ".............omccccco", ".............omccccco", "............omcccccdo", "............omcccooo.", "...oooooooooomccco...", ".mmcccccccccccccco...", ".mmcclllllllccccco...", ".mmcccccccccccccco...", ".mocccccccccccccco...", ".mocddddddddddddcoo..", "..occoooccooccooocco.", "..occo.ommoommo.occo.", "..occo..oo..oo..occo.", "..ommo..........ommo.", "...oo............oo..", "....................."], [".....................", ".....................", "................o.o..", "...............omoco.", "..............omccco.", "..............omckcco", ".............omccccco", ".............omccccco", "............omcccccdo", "............omcccooo.", "...oooooooooomccco...", ".mmcccccccccccccco...", ".mmcclllllllccccco...", ".mmcccccccccccccco...", ".mocccccccccccccco...", ".mocddddddddddddco...", "...occoccooooccocco..", "...occocco..occocco..", "...occocco..occocco..", "...ommommo..ommommo..", "....oo.oo....oo.oo...", "....................."], [".....................", ".....................", "................o.o..", "...............omoco.", "..............omccco.", "..............omckcco", ".............omccccco", ".............omccccco", "............omcccccdo", "............omcccooo.", "...oooooooooomccco...", ".mmcccccccccccccco...", ".mmcclllllllccccco...", ".mmcccccccccccccco...", ".mocccccccccccccco...", ".mocddddddddddddco...", "...oocccooooooccco...", "....ommco....ocmmo...", ".....occo....occo....", ".....ommo....ommo....", "......oo......oo.....", "....................."]];
const PX_COOP = [["...oooooooooo...", ".oohhhhhhhhhhoo.", "ohhhhhhhhhhhhhho", "ohhhhhhhhhhhhhho", "HHHHHHHHHHHHHHHH", "HHHHHHHHHHHHHHHH", "ooBlBBlBBlBBlBoo", ".oBlBBlBBlByyBo.", ".oBlBBlkklByyBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", "..oDoooooDDDDDo.", "..oDo....oooDDDo", "..oDo......oDoo.", "...o........o...", "................"], ["...oooooooooo...", ".oohhhhhhhhhhoo.", "ohhhhhhhhhhhhhho", "ohhhhhhhhhhhhhho", "HHHHHHHHHHHHHHHH", "HHHHHHHHHHHHHHHH", "ooBlBBlBBlBBlBoo", ".oBlBBlBBlByyBo.", ".oBlBBlkklByyBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", "..oDoooooDDDDDo.", "..oDo....oooDDDo", ".eeDo......oDoo.", ".eeo........o...", "................"], ["...oooooooooo...", ".oohhhhhhhhhhoo.", "ohhhhhhhhhhhhhho", "ohhhhhhhhhhhhhho", "HHHHHHHHHHHHHHHH", "HHHHHHHHHHHHHHHH", "ooBlBBlBBlBBlBoo", ".oBlBBlBBlByyBo.", ".oBlBBlkklByyBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", "..oDoooooDDDDDo.", "..oDo....oooDDDo", ".eeDoee....oDoo.", ".eeo.ee.....o...", "................"], ["...oooooooooo...", ".oohhhhhhhhhhoo.", "ohhhhhhhhhhhhhho", "ohhhhhhhhhhhhhho", "HHHHHHHHHHHHHHHH", "HHHHHHHHHHHHHHHH", "ooBlBBlBBlBBlBoo", ".oBlBBlBBlByyBo.", ".oBlBBlkklByyBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", ".oBlBBlkklBBlBo.", "..oDoooooDDDDDo.", "..oDo....oooDDDo", ".eeDoee..eeoDoo.", ".eeo.ee..ee.o...", "................"]];
const PX_KENNEL = ["................", ".....oooooo.....", "....oRRRRRRo....", "...oorrrrrroo...", "..orrrrrrrrrro..", ".oorrrrrrrrrroo.", "orrrrrrrrrrrrrro", "orrrrrrrrrrrrrro", ".ooWWWWkkWWWWoo.", "..oWWWkkkkWWWo..", "..oDDDkkkkDDDo..", "..oWWWkkkkWWWo..", "..oWWWkkkkWWWo..", "...oooooooooo...", "................"];
const PX_SCARE = ["...ooHHHHHHoo...", "..oHHHHHHHHHHo..", "...oohhhhhhoo...", "....ohkhhkho....", "....ohhpphho....", "....ohhhhhho....", "oooooooDDooooooo", "hhDDDbbbbbbDDDhh", "hhDDDbbbbbbDDDhh", "ooooorrrrrrooooo", "....obbbbbbo....", "....obbbbbbo....", ".....ohhhho.....", "......oDDo......", "......oDDo......", "......oDDo......", ".......oo......."];
const PX_BATT = [[".....oo..oo.....", "....oGGooGGo....", "...ooGGooGGoo...", "..osssssssssso..", "..osssssssssso..", "..osskkkkkksso..", "..osskkkykksso..", "..osskkyykksso..", "..osskyyyyksso..", "..osskkkykksso..", "..osskkykkksso..", "..osskkkkkksso..", "..osskkkkkksso..", "..osssssssssso..", "..osssssssssso..", "...oooooooooo..."], [".....oo..oo.....", "....oGGooGGo....", "...ooGGooGGoo...", "..osssssssssso..", "..osssssssssso..", "..osskkkkkksso..", "..osskkkykksso..", "..osskkyykksso..", "..osskyyyyksso..", "..osskkkykksso..", "..osskkykkksso..", "..ossaaaaaasso..", "..ossaaaaaasso..", "..osssssssssso..", "..osssssssssso..", "...oooooooooo..."], [".....oo..oo.....", "....oGGooGGo....", "...ooGGooGGoo...", "..osssssssssso..", "..osssssssssso..", "..osskkkkkksso..", "..osskkkykksso..", "..osskkyykksso..", "..osskyyyyksso..", "..ossuuuyuusso..", "..ossuuyuuusso..", "..ossuuuuuusso..", "..ossuuuuuusso..", "..osssssssssso..", "..osssssssssso..", "...oooooooooo..."], [".....oo..oo.....", "....oGGooGGo....", "...ooGGooGGoo...", "..osssssssssso..", "..osssssssssso..", "..osskkkkkksso..", "..osskkkykksso..", "..ossuuyyuusso..", "..ossuyyyyusso..", "..ossuuuyuusso..", "..ossuuyuuusso..", "..ossuuuuuusso..", "..ossuuuuuusso..", "..osssssssssso..", "..osssssssssso..", "...oooooooooo..."], [".....oo..oo.....", "....oGGooGGo....", "...ooGGooGGoo...", "..osssssssssso..", "..osssssssssso..", "..ossuuuuuusso..", "..ossuuuyuusso..", "..ossuuyyuusso..", "..ossuyyyyusso..", "..ossuuuyuusso..", "..ossuuyuuusso..", "..ossuuuuuusso..", "..ossuuuuuusso..", "..osssssssssso..", "..osssssssssso..", "...oooooooooo..."]];
const PX_MAST = [".....oggggo.....", ".....oggggo.....", ".....oggggo.....", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", "......ogGo......", ".....oogGoo.....", "....oGGGGGGo....", "....oGGGGGGo....", ".....oooooo....."];
const PX_ROTOR = [".........o.........", "........oqo........", "........oqo........", ".......oqqqo.......", ".......oqoqo.......", ".......oqoqo.......", ".......oqoqo.......", ".......oqoqo.......", ".......oGGGo.......", ".....ooqGsGqoo.....", "....oqqqGGGqqqo....", "...oqqqqqoqqqqqo...", "..oqqqqoo.ooqqqqo..", ".oqqqoo.....ooqqqo.", "..ooo.........ooo..", "...................", "...................", "...................", "..................."];
/* train and market stall (also hand-made) */
const PIX2: Record<string, string> = {"A": "#c34b35", "C": "#f2e3c2", "D": "#cf8254", "E": "#3f6b4a", "F": "#5c8a5c", "G": "#8b9bb4", "J": "#a7dcf2", "K": "#26302b", "M": "#8a3a3a", "N": "#b5523b", "O": "#e38628", "P": "#5c8a3c", "S": "#ffffff", "T": "#d9a441", "W": "#eaa56c", "Z": "#e3c66b", "g": "#c0cbdc", "o": "#3f2631", "x": "#2b1f26"};
const PX_ENGINE = ["............................", ".....ooooo.......ooooooooo..", "....oxxxxxo.....xZZZZZZZZZo.", ".....oKKKo......xEEEEEEEEEo.", ".....oKKKo......xEEKKKKKEEo.", ".....oKKKo......xEEKJJJKEEo.", "....ooKKKoooooooxEEKJJJKEEo.", "...oEEEEZEEEEZEExEEKKKKKEEo.", "...oEFFFZFFFFZFFxEEEEEEEEEo.", "..ooEEEEZEEEEZEExEEEEEEEEEo.", ".oKKEEEEZEEEEZEExEEEEEEEEEo.", ".oKKEEEEZEEEEZEExEEEEEEEEEo.", "oNKKEEEEZEEEEZEExEEEEEEEEEo.", "oNNMMMMMZMMMMZMMxMMMMMMMMMMo", ".ooMMMMMMMMMMMMMMMMMMMMMMMMo", "...oooxxxoooxxxoooooxxxoooo.", "......xgx...xgx.....xgx.....", "......xxx...xxx.....xxx.....", "............................", "............................"];
const PX_CARRIAGE = ["..........................", "oooooooooooooooooooooooooo", "GGGGGGGGGGGGGGGGGGGGGGGGGG", "gggggggggggggggggggggggggg", "oMMMMMMMMMMMMMMMMMMMMMMMMo", "oMMMMMMMMMMMMMMMMMMMMMMMMo", "oCCJJJJCCJJJJCCJJJJCCJJCCo", "oCCJJJJCCJJJJCCJJJJCCJJCCo", "oCCJJJJCCJJJJCCJJJJCCJJCCo", "oCCCCCCCCCCCCCCCCCCCCCCCCo", "oMMMMMMMMMMMMMMMMMMMMMMMMo", "oMMMMMMMMMMMMMMMMMMMMMMMMo", "oAAAAAAAAAAAAAAAAAAAAAAAAo", "oMMMMMMMMMMMMMMMMMMMMMMMMo", ".oooooooooooooooooooooooo.", "....xxx............xxx....", "....xgx............xgx....", "....xxx............xxx....", "..........................", ".........................."];
const PX_STALL = ["................................", "oooooooooooooooooooooooooooooooo", "AAAASSSSAAAASSSSAAAASSSSAAAASSSS", "AAAASSSSAAAASSSSAAAASSSSAAAASSSS", "AAAASSSSAAAASSSSAAAASSSSAAAASSSS", "AAAASSSSAAAASSSSAAAASSSSAAAASSSS", "AAAASSSSAAAASSSSAAAASSSSAAAASSSS", "AAAASSSSAAAASSSSAAAASSSSAAAASSSS", "oAAooSSooAAooSSooAAooSSooAAooSSo", ".ooDooo..oo..oo..oo..oo..oooDoo.", ".oDDo......................oDDo.", ".oDDo......................oDDo.", ".oDDo......................oDDo.", ".oDDooooooooooooooooooooooooDDo.", ".oDDOOOooPPPooTTTooJSJooAAAoDDo.", ".oDDOOOooPPPooTTTooJJJooAAAoDDo.", ".oDDOOOooPPPooTTTooJJJooAAAoDDo.", "oWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWo", "oWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWo", "oWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWo", "oDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDo", "oWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWo", "oWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWo", ".oDDooooooooooooooooooooooooDDo.", ".oDDo......................oDDo.", "..oo........................oo..", "................................", "................................", "................................", "................................"];
Object.assign(PIX, PIX2);
/** Draws a pixel grid with its top-left at (x, y) in art units. */
function pgrid(g: string[], x: number, y: number) {
  g.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch != '.') { ctx.fillStyle = PIX[ch]; ctx.fillRect(x + i * 2, y + j * 2, 2, 2); } } });
}

/* ---------- drawing primitives (ported) ---------- */
function circ(x: number, y: number, r: number) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function rr(x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.fill();
}
function poly(p: number[]) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
function ell(x: number, y: number, rx: number, ry: number) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
function shadow(x: number, y: number, rx: number, ry: number, a = 0.2) {
  // Soft-edged shadow (an upgrade on the original's flat ellipse)
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(0,0,0,${a * 1.3})`); g.addColorStop(0.7, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y); ctx.fillStyle = g; circ(x, y, rx); ctx.restore();
}
function label(txt: string, x: number, y: number, size: number, col: string) {
  ctx.font = '700 ' + size + 'px ui-rounded,system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,28,16,.8)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y);
}
function canvasTex(key: string, w: number, h: number) {
  const t = scene.textures.createCanvas(key, Math.ceil(w * R), Math.ceil(h * R))!;
  ctx = t.getContext();
  ctx.setTransform(R, 0, 0, R, 0, 0);
  return t;
}

/* ---------- ground tileset ---------- */
export const GRASS = [['#84bd6c', '#80b967'], ['#8dbb5c', '#89b758'], ['#b9ab5e', '#b4a65a'], ['#e6edf0', '#e1e9ed']];
const LEAF = ['#4f9c4c', '#3f8b40', '#d2872c'];
const TILE = 32, CELL = TILE * R + 2, COLS = 16;
const groundNames: string[] = [];
const groundIdx: Record<string, number> = {};
export const WATER_FRAMES = 12;

const PGRASS = [['#84c669', '#81c266'], ['#8fc35e', '#8bbf5b'], ['#c4b664', '#bfb160'], ['#e8eef2', '#e3eaef']];
function grassTile(se: number, c: number, deco: number) {
  if (PACK) {
    ctx.fillStyle = PGRASS[se][c]; ctx.fillRect(0, 0, TILE, TILE);
    if (se != 3) {
      if (deco == 1 || deco == 2) { const [a, b] = deco == 1 ? [8, 18] : [20, 8]; px2(KP.grassD, [[a, b], [a + 4, b - 2], [a + 4, b], [a + 8, b]]); px2(KP.grassL, [[a + 4, b - 4]]); }
      if (deco == 3 || deco == 4) { const x = deco == 3 ? 12 : 18, y = 13; px2(KP.grassD, [[x, y + 2], [x, y + 4]]); px2(deco == 3 ? '#ffffff' : '#ff9eb5', [[x - 2, y], [x + 2, y], [x, y - 2]]); px2('#ffd24a', [[x, y]]); }
    } else if (deco == 1) px2('#c9d5db', [[8, 18], [12, 16], [16, 18]]);
    return;
  }
  ctx.fillStyle = GRASS[se][c]; ctx.fillRect(0, 0, TILE, TILE);
  // faint texture so large fields don't look flat
  ctx.fillStyle = se == 3 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.06)';
  for (const [x, y] of [[5, 6], [19, 3], [27, 15], [11, 25], [24, 27], [2, 18]]) ctx.fillRect(x, y, 2, 1);
  if (deco == 1 || deco == 2) {
    const [a, b] = deco == 1 ? [8, 18] : [20, 7];
    ctx.fillStyle = se == 3 ? '#c9d5db' : 'rgba(40,90,30,.28)';
    ctx.fillRect(a, b, 2, 4); ctx.fillRect(a + 3, b + 1, 2, 3);
  }
  if (deco == 3 || deco == 4) {
    const x = deco == 3 ? 13 : 17;
    ctx.fillStyle = 'rgba(40,90,30,.35)'; ctx.fillRect(x - 0.5, 15, 1, 4);
    ctx.fillStyle = deco == 3 ? '#fff3a8' : '#f4c1d8'; circ(x, 14, 2.2);
    ctx.fillStyle = deco == 3 ? '#e0b83a' : '#e08aac'; circ(x, 14, 0.9);
  }
}
function pathTile(se: number, v: number) {
  if (PACK) {
    ctx.fillStyle = se == 3 ? '#e6d6c4' : KP.dirt; ctx.fillRect(0, 0, TILE, TILE);
    const d = v ? [[6, 20], [22, 8], [14, 4], [26, 24]] : [[12, 14], [2, 4], [24, 18], [8, 26]];
    px2(se == 3 ? '#cdbba6' : KP.dirtM, d); px2(se == 3 ? '#ffffff' : '#fec99c', [[v ? 18 : 6, v ? 12 : 22]]);
    return;
  }
  ctx.fillStyle = se == 3 ? '#d6cbb8' : '#cfae7c'; ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = 'rgba(120,90,50,.25)';
  const d = v ? [[6, 20], [22, 9], [14, 4], [27, 25]] : [[12, 14], [3, 5], [25, 18], [9, 27]];
  for (const [x, y] of d) ctx.fillRect(x, y, 3, 2);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(v ? 18 : 6, v ? 22 : 10, 2, 2);
}
function waterTile(se: number, f: number, edge: boolean) {
  const winter = se == 3;
  if (PACK) {
    // Tiny Battle's water colours; its shoreline tiles (shoreTile) handle the banks
    const shore = hasSheet('b');
    ctx.fillStyle = winter ? (shore ? ICE['#75e3ff'] : '#b9e0f0') : shore ? '#75e3ff' : KP.water; ctx.fillRect(0, 0, TILE, TILE);
    const s = winter ? 0 : Math.round(Math.sin((f / WATER_FRAMES) * Math.PI * 2) * 2) * 2;
    ctx.fillStyle = winter ? '#ffffff' : shore ? '#d9f7ff' : KP.waterL; ctx.fillRect(6 + s, 12, 10, 2); ctx.fillRect(16 - s, 20, 8, 2);
    if (edge && !shore) { ctx.fillStyle = KP.out; ctx.fillRect(0, 0, TILE, 2); ctx.fillStyle = winter ? '#8fc4da' : KP.waterD; ctx.fillRect(0, 2, TILE, 4); }
    return;
  }
  ctx.fillStyle = winter ? '#a9d3e6' : '#5aa7cc'; ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = winter ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.3)';
  const s = winter ? 0 : Math.sin((f / WATER_FRAMES) * Math.PI * 2) * 4;
  ctx.fillRect(6 + s, 13, 10, 1.6); ctx.fillRect(16 - s, 19, 8, 1.6);
  if (edge) { ctx.fillStyle = 'rgba(30,70,100,.25)'; ctx.fillRect(0, 0, TILE, 4); }
}
/* Pond banks from Tiny Battle, built per quarter-tile so any pond shape gets a proper shore.
   Each quarter (TL, TR, BL, BR) is coded: o = outer corner, v = bank above/below, h = bank to the side,
   i = inner corner (only the diagonal is land), n = open water. */
const SHORE_Q: Record<string, string[]> = { o: ['b18', 'b20', 'b54', 'b56'], v: ['b19', 'b19', 'b55', 'b55'], h: ['b36', 'b38', 'b36', 'b38'], i: ['b90', 'b91', 'b93', 'b92'], n: ['b37', 'b37', 'b37', 'b37'] };
const QR = [[0, 0, 8, 10], [8, 0, 8, 10], [0, 10, 8, 6], [8, 10, 8, 6]];
const ICE = { '#75e3ff': '#cdeaf4', '#d9f7ff': '#ffffff', '#46c4e4': '#9fcbe0', '#9febff': '#e6f5fa' };
export const usingShore = () => hasSheet('b');
/** Quarter codes for a water tile, from which of its 8 neighbours are land. All 'n' means open water. */
export function shoreCode(land: (dx: number, dy: number) => boolean) {
  let code = '';
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const v = land(0, dy), h = land(dx, 0);
    code += v && h ? 'o' : v ? 'v' : h ? 'h' : land(dx, dy) ? 'i' : 'n';
  }
  return code;
}
const SAND = '#f2d27a';
function shoreTile(se: number, code: string, sand = false) {
  const g = sand ? SAND : PGRASS[se][0];
  if (sand) se = 0; // the lake never freezes
  const m: Record<string, string> = { '#84c669': g, '#65a556': shade(g, -0.2), '#8bd87d': shade(g, 0.12), ...(se == 3 ? ICE : {}) };
  ctx.imageSmoothingEnabled = false;
  for (let q = 0; q < 4; q++) {
    const [x, y, w, h] = QR[q];
    ctx.drawImage(recol(SHORE_Q[code[q]][q], m), x, y, w, h, x * 2, y * 2, w * 2, h * 2);
  }
  ctx.imageSmoothingEnabled = true;
}
/** Lake beach. */
function sandTile(se: number, v: number) {
  const w = se == 3;
  // the lake's beach keeps its colour all year (its banks are sandy too); winter only frosts it
  ctx.fillStyle = PACK ? SAND : '#e8cf8f'; ctx.fillRect(0, 0, TILE, TILE);
  const d = v ? [[6, 20], [22, 8], [14, 4], [26, 24], [4, 6]] : [[12, 14], [2, 26], [24, 18], [8, 4], [20, 28]];
  px2('#d9b25e', d); px2(w ? '#ffffff' : '#fff0c0', [[v ? 18 : 6, v ? 14 : 22], [v ? 8 : 26, v ? 28 : 8], ...(w ? [[v ? 2 : 14, v ? 12 : 2], [v ? 28 : 18, v ? 18 : 30]] : [])]);
}
/** Jetty boards over the water. */
function jettyTile(se: number) {
  waterTile(se == 3 ? 0 : se, 0, false);
  const o = PACK ? KP.out : '#4a3220', m = PACK ? KP.dirt : '#c49460', d = PACK ? KP.dirtM : '#9c6f43';
  ctx.fillStyle = o; ctx.fillRect(0, 3, TILE, 24); ctx.fillRect(3, 26, 5, 6); ctx.fillRect(24, 26, 5, 6);
  ctx.fillStyle = m; ctx.fillRect(0, 5, TILE, 20);
  ctx.fillStyle = d; for (let x = 6; x < TILE; x += 8) ctx.fillRect(x, 5, 2, 20); ctx.fillRect(0, 23, TILE, 2);
  ctx.fillStyle = PACK ? KP.dirtD : '#7a5232'; ctx.fillRect(4, 27, 3, 5); ctx.fillRect(25, 27, 3, 5);
}
/** Railway track over grass (Tiny Dungeon's minecart rails were too chunky at this scale). */
function railTile(se: number) {
  // slim track in the Tiny palette: outlined wooden sleepers under two steel rails
  grassTile(se, 0, 0);
  for (let k = 0; k < 4; k++) { const x = 2 + k * 8; ctx.fillStyle = KP.out; ctx.fillRect(x - 2, 8, 8, 18); ctx.fillStyle = KP.dirtD; ctx.fillRect(x, 10, 4, 14); ctx.fillStyle = KP.dirtM; ctx.fillRect(x, 10, 4, 2); }
  for (const y of [11, 19]) { ctx.fillStyle = KP.out; ctx.fillRect(0, y - 2, TILE, 6); ctx.fillStyle = '#c0cbdc'; ctx.fillRect(0, y, TILE, 2); }
}
function soilTile(wet: boolean, manure: boolean, winter: boolean) {
  if (PACK) {
    ctx.fillStyle = wet ? KP.dirtD : KP.dirtM; ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = wet ? KP.dirtDD : KP.dirtD; for (let k = 0; k < 4; k++) ctx.fillRect(2, 4 + k * 8, TILE - 4, 2);
    ctx.fillStyle = wet ? KP.dirtM : KP.dirt; for (let k = 0; k < 4; k++) ctx.fillRect(2, 2 + k * 8, TILE - 4, 2);
    if (manure) px2(KP.out, [[5, 6], [12, 20], [20, 9], [26, 24], [8, 28], [17, 15], [24, 3]]);
    if (winter) { ctx.fillStyle = 'rgba(240,246,248,.6)'; ctx.fillRect(0, 0, TILE, TILE); }
    return;
  }
  ctx.fillStyle = wet ? '#5e3d28' : '#8a5f40'; ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = wet ? '#4e3120' : '#77502f'; for (let k = 0; k < 4; k++) ctx.fillRect(2, 3 + k * 8, TILE - 4, 3);
  if (wet) { ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 4; k++) ctx.fillRect(4, 3 + k * 8, 10, 1); }
  if (manure) { ctx.fillStyle = '#2f1f14'; for (const [x, y] of [[5, 6], [12, 20], [20, 9], [26, 24], [8, 28], [17, 15], [24, 3]]) circ(x, y, 1.5); }
  if (winter) { ctx.fillStyle = 'rgba(240,246,248,.55)'; ctx.fillRect(0, 0, TILE, TILE); }
}

export function buildGroundTileset() {
  const tiles: [string, () => void][] = [];
  for (let se = 0; se < 4; se++) {
    for (let c = 0; c < 2; c++) for (let d = 0; d < 3; d++) tiles.push([`grass-${se}-${c}-${d}`, () => grassTile(se, c, d)]);
    tiles.push([`grass-${se}-0-3`, () => grassTile(se, 0, 3)], [`grass-${se}-0-4`, () => grassTile(se, 0, 4)]);
    for (let v = 0; v < 2; v++) tiles.push([`path-${se == 3 ? 1 : 0}-${v}-${se}`, () => pathTile(se, v)]);
  }
  for (let f = 0; f < WATER_FRAMES; f++) for (const e of [0, 1]) tiles.push([`water-0-${f}-${e}`, () => waterTile(0, f, !!e)]);
  for (const e of [0, 1]) tiles.push([`water-1-0-${e}`, () => waterTile(3, 0, !!e)]);
  for (const w of [0, 1]) for (const m of [0, 1]) for (const wi of [0, 1]) tiles.push([`soil-${w}-${m}-${wi}`, () => soilTile(!!w, !!m, !!wi)]);
  for (let se = 0; se < 4; se++) tiles.push([`rail-${se}`, () => railTile(se)]);
  for (const w of [0, 1]) for (const v of [0, 1]) tiles.push([`sand-${w}-${v}`, () => sandTile(w ? 3 : 0, v)]);
  for (const w of [0, 1]) tiles.push([`jetty-${w}`, () => jettyTile(w ? 3 : 0)]);

  // spare slots at the end are filled on demand with shoreline tiles (only the shapes the pond needs)
  const rows = Math.ceil((tiles.length + SPARE) / COLS); // spare slots: shoreline and city tiles, made on demand
  const t = scene.textures.createCanvas('ground', COLS * CELL, rows * CELL)!;
  groundTex = t; nextSlot = tiles.length; lastSlot = rows * COLS;
  tiles.forEach(([name, fn], i) => paintSlot(name, fn, i));
  t.refresh();
  if (PACK) crisp('ground');
}
const SPARE = 192;
let groundTex: Phaser.Textures.CanvasTexture | null = null, nextSlot = 0, lastSlot = 0;
function paintSlot(name: string, fn: () => void, i: number) {
  const c = groundTex!.getContext();
  const x = (i % COLS) * CELL + 1, y = Math.floor(i / COLS) * CELL + 1;
  ctx = c; c.save(); c.translate(x, y); c.scale(R, R); c.beginPath(); c.rect(0, 0, TILE, TILE); c.clip(); fn(); c.restore();
  // extrude edges by 1px so tiles never show seams when zoomed
  const s = TILE * R;
  c.drawImage(c.canvas, x, y, s, 1, x, y - 1, s, 1); c.drawImage(c.canvas, x, y + s - 1, s, 1, x, y + s, s, 1);
  c.drawImage(c.canvas, x, y - 1, 1, s + 2, x - 1, y - 1, 1, s + 2); c.drawImage(c.canvas, x + s - 1, y - 1, 1, s + 2, x + s, y - 1, 1, s + 2);
  groundIdx[name] = i; groundNames[i] = name;
}
export function groundIndex(name: string) {
  const i = groundIdx[name];
  if (i !== undefined) return i;
  // 'shore-<season>-<code>': made the first time the map asks for it
  if (name.startsWith('shore-') && nextSlot < lastSlot) {
    const [, se, code] = name.split('-');
    paintSlot(name, () => shoreTile(+se, code), nextSlot++);
    groundTex!.refresh();
    return groundIdx[name];
  }
  // 'sshore-<code>': the lake's sandy banks
  if (name.startsWith('sshore-') && nextSlot < lastSlot) {
    paintSlot(name, () => shoreTile(0, name.slice(7), true), nextSlot++);
    groundTex!.refresh();
    return groundIdx[name];
  }
  // 'ct-<code>': a city ground tile, 100 + a Tiny City tile or 300 + a Tiny Town tile
  if (name.startsWith('ct-') && nextSlot < lastSlot) {
    const n = +name.slice(3), ref = n >= 300 ? 't' + (n - 300) : 'c' + (n - 100);
    if (!SHEETS[ref[0]]) return 0;
    paintSlot(name, () => pt(ref, 0, 0), nextSlot++);
    groundTex!.refresh();
    return groundIdx[name];
  }
  return 0;
}

/* ---------- object textures ---------- */
/** ox/oy: anchor point in art units from the tile's top-left. fx/fy: the same point as a texture origin (0..1). */
export interface TexRef { key: string; ox: number; oy: number; fx: number; fy: number; frame?: string }
const refs: Record<string, TexRef> = {};
/** Builds (once) a texture spanning [l,t]..[r,b] around a tile, anchored at (ax,ay). */
function objTex(key: string, l: number, t: number, r: number, b: number, ax: number, ay: number, draw: (px: number, py: number) => void): TexRef {
  if (refs[key]) return refs[key];
  const w = r - l, h = b - t, tex = canvasTex(key, w, h);
  draw(-l, -t);
  tex.refresh();
  return (refs[key] = { key, ox: ax, oy: ay, fx: (ax - l) / w, fy: (ay - t) / h });
}

const packObj = (...a: Parameters<typeof objTex>) => crisp(objTex(...a));
export function treeTex(se: number, g: number) {
  if (PACK) return packObj(`tree-${se}-${Math.min(g, 3)}`, 0, -34, 32, 34, 16, 30, (px, py) => {
    const tone = (i: number) => se == 3 ? recol(i, SNOW) : se == 2 ? recol(i, AUTUMN) : i;
    shadow(px + 16, py + 30, g >= 3 ? 11 : 7, 3.5);
    if (g >= 3) { pt(tone(3), px, py - 32); pt(tone(15), px, py); }
    else if (g == 2) pt(tone(27), px, py);
    else if (se == 3) pt(26, px + 4, py + 6, 24, 24);
    else pt(81, px + 4, py + 6, 24, 24);
  });
  return objTex(`tree-${se}-${Math.min(g, 3)}`, -4, -20, 36, 34, 16, 29, (px, py) => {
    shadow(px + 16, py + 29, 12, 4.5);
    if (g < 3) {
      ctx.fillStyle = '#7a5536'; ctx.fillRect(px + 15, py + 18, 2.5, 10);
      ctx.fillStyle = se == 3 ? '#b9c7c4' : LEAF[Math.min(se, 2)]; circ(px + 16, py + 16, 4 + g * 2);
      ctx.fillStyle = 'rgba(255,255,255,.18)'; circ(px + 15, py + 14, 1.5 + g);
      return;
    }
    ctx.fillStyle = '#7a5536'; ctx.fillRect(px + 12.5, py + 12, 7, 18);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px + 16.5, py + 12, 3, 18);
    if (se == 3) {
      ctx.strokeStyle = '#7a5536'; ctx.lineWidth = 2.5; ctx.beginPath();
      ctx.moveTo(px + 16, py + 14); ctx.lineTo(px + 6, py + 2); ctx.moveTo(px + 16, py + 14); ctx.lineTo(px + 26, py + 1);
      ctx.moveTo(px + 16, py + 12); ctx.lineTo(px + 16, py - 6); ctx.stroke();
      ctx.fillStyle = '#f4f8fa'; circ(px + 7, py + 1, 3.5); circ(px + 25, py, 3.5); circ(px + 16, py - 6, 4);
    } else {
      const c = LEAF[se];
      ctx.fillStyle = 'rgba(0,0,0,.12)'; circ(px + 8, py + 12, 10); circ(px + 24, py + 12, 10);
      ctx.fillStyle = c; circ(px + 7, py + 10, 10); circ(px + 25, py + 10, 10); circ(px + 16, py + 2, 13);
      ctx.fillStyle = 'rgba(255,255,255,.14)'; circ(px + 12, py - 2, 6); circ(px + 6, py + 6, 3.5);
      ctx.fillStyle = 'rgba(0,0,0,.1)'; circ(px + 21, py + 12, 7);
      if (se == 2) { ctx.fillStyle = '#e8a33c'; circ(px + 20, py - 3, 2.5); circ(px + 5, py + 12, 2); ctx.fillStyle = '#b5552d'; circ(px + 27, py + 7, 2); }
    }
  });
}
export function rockTex(se: number) {
  if (PACK) return packObj(`rock-${se == 3 ? 1 : 0}`, 0, 0, 32, 34, 16, 28, (px, py) => {
    shadow(px + 16, py + 28, 13, 4);
    pt(se == 3 ? recol(89, { '#c0cbdc': '#ffffff', '#8b9bb4': '#dfe6ee' }) : 89, px, py - 2);
  });
  return objTex(`rock-${se == 3 ? 1 : 0}`, 0, 2, 32, 34, 16, 27, (px, py) => {
    shadow(px + 16, py + 27, 13, 4.5);
    ctx.fillStyle = '#8f9299'; poly([px + 5, py + 26, px + 7, py + 13, px + 15, py + 7, px + 25, py + 11, px + 28, py + 26]);
    ctx.fillStyle = '#767980'; poly([px + 18, py + 26, px + 25, py + 11, px + 28, py + 26]);
    ctx.fillStyle = '#b4b7bd'; poly([px + 9, py + 14, px + 15, py + 9, px + 21, py + 12, px + 13, py + 17]);
    if (se == 3) { ctx.fillStyle = '#f4f8fa'; poly([px + 8, py + 12, px + 15, py + 7, px + 24, py + 10, px + 16, py + 12]); }
  });
}
export function bushTex(se: number, berries: boolean) {
  if (PACK) return packObj(`bush-${se == 3 ? 1 : 0}-${berries ? 1 : 0}`, 0, 0, 32, 32, 16, 28, (px, py) => {
    shadow(px + 16, py + 28, 12, 3.5);
    const t = berries ? 78 : 39;
    pt(se == 3 ? recol(t, SNOW) : t, px, py - 2);
  });
  return objTex(`bush-${se == 3 ? 1 : 0}-${berries ? 1 : 0}`, 0, 2, 32, 32, 16, 26, (px, py) => {
    shadow(px + 16, py + 26, 12, 3.5);
    ctx.fillStyle = se == 3 ? '#93a59a' : '#3f8a45'; circ(px + 11, py + 19, 8); circ(px + 21, py + 19, 8); circ(px + 16, py + 13, 8);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; circ(px + 14, py + 11, 3.5);
    if (berries) { ctx.fillStyle = '#5a55d6'; circ(px + 10, py + 17, 2.3); circ(px + 20, py + 15, 2.3); circ(px + 16, py + 22, 2.3); circ(px + 23, py + 22, 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; circ(px + 9.3, py + 16.3, 0.7); circ(px + 19.3, py + 14.3, 0.7); }
  });
}
const PCROP: Record<string, number> = { carrot: 4, potato: 16, wheat: 64 };
export function cropTex(t: string, s: number) {
  if (PACK) return packObj(`crop-${t}-${s}`, 0, -6, 32, 34, 16, 24, (px, py) => {
    const c = CROPS[t], stage = s == 0 ? 0 : s >= c.days ? 2 : 1;
    pt(PCROP[t] + stage, px, py - 6);
  });
  return objTex(`crop-${t}-${s}`, 0, -6, 32, 34, 16, 24, (px, py) => {
    const c = CROPS[t], r = Math.min(1, s / c.days), ripe = s >= c.days, sp = [[8, 9], [23, 11], [15, 23]];
    for (const [ax, ay] of sp) {
      const x = px + ax, y = py + ay;
      if (s == 0) { ctx.fillStyle = '#6fbf4a'; ctx.fillRect(x - 1, y - 3, 2, 5); ctx.fillRect(x - 3, y - 4, 3, 2); ctx.fillRect(x + 1, y - 5, 3, 2); continue; }
      if (t == 'wheat') {
        ctx.fillStyle = ripe ? '#d9b13b' : '#7fbf4f'; const hgt = 6 + r * 12;
        for (let k = -1; k <= 1; k++) ctx.fillRect(x + k * 3 - 0.8, y + 4 - hgt, 1.6, hgt);
        if (ripe) { ctx.fillStyle = '#f0cf5a'; for (let k = -1; k <= 1; k++) rr(x + k * 3 - 2, y + 2 - hgt, 4, 7, 2); }
      } else if (t == 'carrot') {
        ctx.fillStyle = '#4fae45'; const z = 2 + r * 4; circ(x - z * 0.6, y - z * 0.4, z * 0.8); circ(x + z * 0.6, y - z * 0.4, z * 0.8); circ(x, y - z, z * 0.8);
        if (ripe) { ctx.fillStyle = '#ef8a2b'; poly([x - 3.5, y + 1, x + 3.5, y + 1, x, y + 8]); }
      } else {
        ctx.fillStyle = '#3f9a48'; const z = 3 + r * 4.5; circ(x, y, z); ctx.fillStyle = '#57b25b'; circ(x - z * 0.3, y - z * 0.3, z * 0.55);
        if (ripe) { ctx.fillStyle = '#fff'; circ(x + 2, y - 2, 1.6); circ(x - 3, y + 1, 1.4); ctx.fillStyle = '#c79a5b'; circ(x + 3, y + 5, 2.6); }
      }
    }
  });
}
/** Pack cottage, built from the Tiny Farm barn tiles (2 wide, 3 tall) and recoloured per level or neighbour. */
const ROOF_P = ['#4e974c', '#84c669', '#c6e58d'], WALL_P = ['#fec99c', '#eaa56c', '#c34b35', '#aa2c23'];
const HOUSE_LOOK: Record<number, { roof: string[]; wall: string[] }> = {
  1: { roof: ['#6b5a48', '#8a7660', '#a8977c'], wall: ['#b39a7a', '#9a8062', '#7d6650', '#64503f'] },
  2: { roof: ['#7a5536', '#9b6f45', '#c19a64'], wall: ['#d9b98c', '#c19a6b', '#9b6b45', '#7d5233'] },
  3: { roof: ['#5f4334', '#7d5a3c', '#a07850'], wall: ['#c8955c', '#a8763a', '#8a5a34', '#6b4426'] },
  4: { roof: ROOF_P, wall: ['#7a5536', '#5f4334', '#f3e6c8', '#dccfb0'] }
};
function packBuilding(px: number, py: number, roof: string[], wall: string[]) {
  const m: Record<string, string> = {};
  ROOF_P.forEach((c, k) => (m[c] = roof[k])); WALL_P.forEach((c, k) => (m[c] = wall[k]));
  pt(recol(93, m), px, py - 32); pt(recol(95, m), px + 32, py - 32);
  pt(recol(117, m), px, py); pt(recol(119, m), px + 32, py);
  pt(recol(127, m), px, py + 32); pt(recol(128, m), px + 32, py + 32);
}
export function houseTex(lvl: number, roof: string | null, own: string) {
  if (PACK) return packObj(`house-${lvl}-${roof || 'p'}-${own == 'p' ? 'p' : 'n'}`, -4, -36, 68, 68, 32, 62, (px, py) => {
    shadow(px + 32, py + 63, 33, 5, 0.22);
    const L = HOUSE_LOOK[lvl] || HOUSE_LOOK[2];
    const r = roof ? [shade(roof, -0.25), roof, shade(roof, 0.3)] : L.roof;
    packBuilding(px, py, r, own == 'p' ? L.wall : HOUSE_LOOK[lvl == 3 ? 3 : 2].wall);
    if (lvl >= 3) { ctx.fillStyle = KP.out; ctx.fillRect(px + 42, py - 26, 10, 16); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px + 44, py - 24, 6, 14); ctx.fillStyle = '#c0cbdc'; ctx.fillRect(px + 44, py - 24, 2, 14); ctx.fillStyle = KP.out; ctx.fillRect(px + 40, py - 28, 14, 4); }
    if (own == 'p' && lvl == 1) { px2(KP.out, [[14, -10], [16, -10], [14, -8], [44, 6], [46, 6]].map(([x, y]) => [px + x, py + y])); px2('#a8977c', [[30, -16], [32, -16]].map(([x, y]) => [px + x, py + y])); }
    if (own == 'p' && lvl == 2) px2('#c19a64', [[14, -6], [16, -6], [14, -4], [16, -4], [46, 4], [48, 4]].map(([x, y]) => [px + x, py + y]));
  });
  return objTex(`house-${lvl}-${roof || 'p'}-${own == 'p' ? 'p' : 'n'}`, -4, -10, 68, 68, 32, 62, (px, py) => {
    const L = lvl;
    shadow(px + 32, py + 62, 34, 5.5, 0.22);
    const wall = ['#8d6f50', '#a37c52', '#9b6b3f', '#f3e6c8'][L - 1], rf = roof || ['#75685a', '#7d5a3c', '#5f4334', '#b9553d'][L - 1];
    if (L >= 3) { ctx.fillStyle = '#8d8d93'; ctx.fillRect(px + 44, py - 6, 10, 18); ctx.fillStyle = '#6d6d75'; ctx.fillRect(px + 43, py - 8, 12, 4); }
    ctx.fillStyle = wall; ctx.fillRect(px + 5, py + 26, 54, 35);
    ctx.fillStyle = 'rgba(60,35,15,.28)';
    if (L == 1) { for (let k = 0; k < 6; k++) ctx.fillRect(px + 8 + k * 9 + (k % 2), py + 26, 1.5, 35); }
    else if (L == 2) { for (let k = 0; k < 6; k++) ctx.fillRect(px + 9 + k * 9, py + 26, 1.2, 35); }
    else if (L == 3) { for (let k = 0; k < 4; k++) ctx.fillRect(px + 5, py + 33 + k * 8, 54, 1.6); }
    else { ctx.fillStyle = '#7a5536'; ctx.fillRect(px + 5, py + 26, 54, 3); ctx.fillRect(px + 5, py + 26, 3, 35); ctx.fillRect(px + 56, py + 26, 3, 35); ctx.fillRect(px + 30, py + 26, 3, 35); }
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px + 5, py + 26, 54, 4); // eave shadow
    ctx.fillStyle = rf; poly([px - 2, py + 28, px + 10, py + 4, px + 54, py + 4, px + 66, py + 28]);
    ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 1; k < 4; k++) ctx.fillRect(px + 10 - k * 3 + 1, py + 4 + k * 6, 44 + k * 6 - 2, 1.5);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; poly([px + 10, py + 4, px + 54, py + 4, px + 55, py + 6, px + 9, py + 6]);
    if (L == 1) { ctx.fillStyle = '#4f463c'; ctx.fillRect(px + 18, py + 10, 9, 6); ctx.fillRect(px + 40, py + 17, 8, 5); ctx.fillStyle = '#9a8a72'; ctx.fillRect(px + 30, py + 8, 10, 5); }
    ctx.fillStyle = L == 4 ? '#4f7d4a' : '#5b3d27'; rr(px + 11, py + 38, 14, 23, 2); ctx.fillStyle = '#e8c35a'; circ(px + 22, py + 50, 1.4);
    if (L >= 2 || own != 'p') {
      ctx.fillStyle = '#bfe1ee'; ctx.fillRect(px + 38, py + 36, 14, 12);
      ctx.fillStyle = 'rgba(255,255,255,.45)'; poly([px + 39, py + 37, px + 43, py + 37, px + 39, py + 42]);
      ctx.fillStyle = 'rgba(60,35,15,.6)'; ctx.fillRect(px + 44.3, py + 36, 1.4, 12); ctx.fillRect(px + 38, py + 41.3, 14, 1.4);
      if (L == 4) { ctx.fillStyle = '#7a5536'; ctx.fillRect(px + 37, py + 48, 16, 3); ctx.fillStyle = '#e8627a'; circ(px + 40, py + 47, 2); circ(px + 50, py + 47, 2); ctx.fillStyle = '#ffd24a'; circ(px + 45, py + 47, 2); }
    }
  });
}
/** Village railway station: Tiny Town slate roof and stone walls, with a sign. */
export function stationTex() {
  return packObj('station', -4, -36, 68, 68, 32, 62, (px, py) => {
    shadow(px + 32, py + 63, 33, 5, 0.22);
    if (SHEETS.t) {
      pt('t48', px, py - 32); pt('t50', px + 32, py - 32); pt('t60', px, py); pt('t62', px + 32, py);
      pt('t88', px, py + 32); pt('t90', px + 32, py + 32);
    } else {
      ctx.fillStyle = '#c0cbdc'; ctx.fillRect(px, py + 24, 64, 40); ctx.fillStyle = '#52607c'; ctx.fillRect(px - 2, py - 20, 68, 44);
      ctx.fillStyle = '#3f2631'; ctx.fillRect(px + 40, py + 40, 14, 24);
    }
    ctx.fillStyle = KP.out; ctx.fillRect(px + 6, py + 6, 52, 16); ctx.fillStyle = '#2f3f6b'; ctx.fillRect(px + 8, py + 8, 48, 12);
    label('STATION', px + 32, py + 18, 8, '#ffe08a');
  });
}
/** Steam engine and two carriages, facing left. Wheels sit 36 art units down a 40-unit texture. */
export function trainTex() {
  const key = 'train';
  if (scene.textures.exists(key)) return key;
  const t = canvasTex(key, 160, 40);
  pgrid(PX_ENGINE, 0, 0); pgrid(PX_CARRIAGE, 56, 0); pgrid(PX_CARRIAGE, 108, 0);
  t.refresh();
  return crisp(key);
}
export function storeTex() {
  if (PACK) return packObj('store', -4, -36, 68, 68, 32, 62, (px, py) => {
    shadow(px + 32, py + 63, 33, 5, 0.22);
    packBuilding(px, py, ['#3e4e6e', '#5a6988', '#8b9bb4'], ['#fec99c', '#eaa56c', '#ead9b2', '#d9c49a']);
    for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#c34b35'; ctx.fillRect(px + k * 8, py + 26, 8, 6); }
    ctx.fillStyle = KP.out; ctx.fillRect(px, py + 32, 64, 2);
    ctx.fillStyle = KP.out; ctx.fillRect(px + 12, py - 2, 40, 16); ctx.fillStyle = '#5a3a2a'; ctx.fillRect(px + 14, py, 36, 12);
    label('STORE', px + 32, py + 10, 8, '#ffe08a');
  });
  return objTex('store', -4, -2, 68, 68, 32, 62, (px, py) => {
    shadow(px + 32, py + 62, 35, 5.5, 0.22);
    ctx.fillStyle = '#ead9b2'; ctx.fillRect(px + 3, py + 24, 58, 37);
    ctx.fillStyle = 'rgba(60,35,15,.2)'; for (let k = 0; k < 4; k++) ctx.fillRect(px + 3, py + 40 + k * 6, 58, 1.3);
    ctx.fillStyle = '#55677a'; poly([px - 2, py + 26, px + 8, py + 2, px + 56, py + 2, px + 66, py + 26]);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; poly([px + 8, py + 2, px + 56, py + 2, px + 57, py + 4, px + 7, py + 4]);
    ctx.fillStyle = '#3c2f22'; rr(px + 15, py + 8, 34, 12, 3); label('STORE', px + 32, py + 17.5, 8, '#ffe08a');
    for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#fff7ea' : '#c9463a'; ctx.fillRect(px + k * 8, py + 25, 8.2, 8); }
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px + 3, py + 33, 58, 3);
    ctx.fillStyle = '#6b4a2a'; rr(px + 10, py + 39, 14, 22, 2); ctx.fillStyle = '#e8c35a'; circ(px + 21, py + 51, 1.4);
    ctx.fillStyle = '#bfe1ee'; ctx.fillRect(px + 33, py + 39, 22, 13);
    ctx.fillStyle = '#d99a2b'; circ(px + 38, py + 48, 2.6); ctx.fillStyle = '#5c8a3c'; circ(px + 44, py + 48, 2.6); ctx.fillStyle = '#c9463a'; circ(px + 50, py + 48, 2.6);
  });
}
export function propTex(k: string, n = 0) {
  switch (k) {
    case 'barrel': if (PACK) return packObj(`barrel-${n}`, 0, 0, 32, 34, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 10, 3);
      pt(n > 0 ? 73 : 85, px, py);
    });
    return objTex(`barrel-${n}`, 0, 0, 32, 34, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 10, 3);
      ctx.fillStyle = '#8a5a34'; rr(px + 7, py + 6, 18, 24, 4); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px + 18, py + 7, 6, 22);
      ctx.fillStyle = '#5f6368'; ctx.fillRect(px + 7, py + 11, 18, 2); ctx.fillRect(px + 7, py + 23, 18, 2);
      ctx.fillStyle = '#3f2a18'; ell(px + 16, py + 8, 8, 3.5);
      if (n > 0) { ctx.fillStyle = '#5aa7cc'; ell(px + 16, py + 8, 7 * Math.min(1, 0.4 + n / 4 * 0.6), 3); }
    });
    case 'well': if (hasSheet('t')) return packObj('well', 0, -2, 32, 34, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 13, 3.5);
      pt('t104', px, py - 2);
    });
    return objTex('well', -2, -12, 34, 34, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 14, 4);
      ctx.fillStyle = '#8f9299'; rr(px + 4, py + 14, 24, 16, 5); ctx.fillStyle = '#3d6f8f'; ell(px + 16, py + 18, 8, 4);
      ctx.fillStyle = '#7a5536'; ctx.fillRect(px + 5, py - 2, 3, 18); ctx.fillRect(px + 24, py - 2, 3, 18); ctx.fillStyle = '#9b5a3c'; poly([px + 1, py + 1, px + 16, py - 10, px + 31, py + 1]);
    });
    case 'coop': if (PACK) return packObj(`coop-${n}`, 0, -4, 32, 32, 16, 30, (px, py) => { shadow(px + 16, py + 30, 14, 3); pgrid(PX_COOP[Math.min(3, n)], px, py - 4); });
    return objTex(`coop-${n}`, -2, 0, 34, 34, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 15, 3.5);
      ctx.fillStyle = '#b98a52'; ctx.fillRect(px + 3, py + 12, 26, 17); ctx.fillStyle = '#8f3f32'; poly([px, py + 13, px + 16, py + 1, px + 32, py + 13]);
      ctx.fillStyle = '#3f2a18'; rr(px + 12, py + 18, 8, 11, 3); ctx.fillStyle = '#fff'; circ(px + 26, py + 27, 3.5); circ(px + 28, py + 23.5, 2.2); ctx.fillStyle = '#d0503f'; circ(px + 28.5, py + 21.5, 1.2);
      ctx.fillStyle = '#fff7df'; for (let k = 0; k < n; k++) ell(px + 5 + k * 5, py + 28, 2, 2.6);
    });
    case 'hive': if (hasSheet('t')) return packObj(`hive-${n}`, 0, 0, 32, 34, 16, 29, (px, py) => {
      shadow(px + 16, py + 29, 11, 3);
      pt('t94', px, py - 1);
      if (n > 0) px2('#fdbe53', [[px + 20, py + 26], [px + 20, py + 28], [px + 22, py + 28]]);
    });
    return objTex(`hive-${n}`, 0, 0, 32, 34, 16, 29, (px, py) => {
      shadow(px + 16, py + 29, 10, 3);
      ctx.fillStyle = '#e0b24a'; rr(px + 7, py + 10, 18, 19, 6); ctx.fillStyle = '#b98728'; for (let k = 0; k < 3; k++) ctx.fillRect(px + 7, py + 14 + k * 5, 18, 1.6);
      ctx.fillStyle = '#3f2a18'; circ(px + 16, py + 24, 2.4); ctx.fillStyle = '#8a5a34'; poly([px + 4, py + 12, px + 16, py + 3, px + 28, py + 12]);
      if (n > 0) { ctx.fillStyle = '#f2b63a'; circ(px + 26, py + 27, 3.2); }
    });
    case 'scare': if (PACK) return packObj('scare', 0, -4, 32, 32, 16, 30, (px, py) => { shadow(px + 16, py + 30, 7, 2.5); pgrid(PX_SCARE, px, py - 4); });
    return objTex('scare', 0, -6, 32, 34, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 8, 2.5);
      ctx.fillStyle = '#7a5536'; ctx.fillRect(px + 15, py + 4, 2.6, 26); ctx.fillRect(px + 4, py + 12, 24, 2.6);
      ctx.fillStyle = '#b5523b'; rr(px + 9, py + 11, 14, 12, 3); ctx.fillStyle = '#ead9a8'; circ(px + 16, py + 6, 5); ctx.fillStyle = '#8a6a2f'; rr(px + 8, py + 1, 16, 3, 1.5); rr(px + 12, py - 4, 8, 6, 2);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px + 13.5, py + 5, 1.5, 1.5); ctx.fillRect(px + 17, py + 5, 1.5, 1.5);
    });
    case 'kennel': if (PACK) return packObj('kennel', 0, 0, 32, 32, 16, 29, (px, py) => { shadow(px + 16, py + 29, 13, 3); pgrid(PX_KENNEL, px, py); });
    return objTex('kennel', 0, 0, 32, 34, 16, 29, (px, py) => {
      shadow(px + 16, py + 29, 13, 3);
      ctx.fillStyle = '#a37c52'; ctx.fillRect(px + 5, py + 13, 22, 16); ctx.fillStyle = '#8f3f32'; poly([px + 2, py + 14, px + 16, py + 3, px + 30, py + 14]); ctx.fillStyle = '#3f2a18'; rr(px + 11, py + 18, 10, 11, 4);
    });
    // Tiny City's billboard, re-glazed as a solar panel; n = 1 catches the sun
    case 'solar': if (hasSheet('c')) return packObj(`solar-${n}`, 0, 0, 32, 32, 16, 29, (px, py) => {
      shadow(px + 16, py + 28, 14, 3);
      pt(recol('c91', { '#ffffff': n ? '#4a79d8' : '#2f539f', '#c0cbdc': '#c0cbdc' }), px, py - 3);
      ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px + 4, py + 9, 24, 2); // cell grid
      if (n) px2('#b9d4ff', [[px + 6, py + 4], [px + 8, py + 6], [px + 20, py + 12], [px + 22, py + 14]]);
    });
    return objTex(`solar-${n}`, 0, 0, 32, 32, 16, 29, (px, py) => {
      shadow(px + 16, py + 28, 14, 3);
      ctx.fillStyle = '#6d6d75'; ctx.fillRect(px + 6, py + 18, 2.5, 11); ctx.fillRect(px + 23, py + 18, 2.5, 11);
      ctx.fillStyle = '#c9ccd2'; poly([px, py + 25, px + 6.5, py + 6, px + 32, py + 6, px + 26, py + 25]);
      ctx.fillStyle = '#27457f'; poly([px + 1.5, py + 24, px + 7.5, py + 7, px + 30.5, py + 7, px + 24.5, py + 24]);
      ctx.strokeStyle = 'rgba(190,215,255,.7)'; ctx.lineWidth = 0.8; ctx.beginPath();
      for (let k = 1; k < 4; k++) { ctx.moveTo(px + 1.5 + k * 5.8, py + 24); ctx.lineTo(px + 7.5 + k * 5.8, py + 7); }
      ctx.moveTo(px + 4.5, py + 15.5); ctx.lineTo(px + 27.5, py + 15.5); ctx.stroke();
      if (n) { ctx.fillStyle = 'rgba(255,255,255,.38)'; poly([px + 9, py + 8, px + 14, py + 8, px + 10, py + 20, px + 5, py + 20]); }
    });
    case 'turbine': if (PACK) return packObj('turbine', 0, -30, 32, 34, 16, 30, (px, py) => { shadow(px + 16, py + 31, 7, 2.5); pgrid(PX_MAST, px, py - 30); });
    return objTex('turbine', 4, -30, 28, 32, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 7, 2.5);
      const g = ctx.createLinearGradient(px + 14, 0, px + 18, 0); g.addColorStop(0, '#dfe3e8'); g.addColorStop(1, '#9ea4ad');
      ctx.fillStyle = g; poly([px + 14.2, py + 30, px + 15.2, py - 26, px + 16.8, py - 26, px + 17.8, py + 30]);
      ctx.fillStyle = '#8f949c'; rr(px + 11, py + 26, 10, 4, 1.5);
      ctx.fillStyle = '#c3c8cf'; rr(px + 12.5, py - 29, 7, 6, 2.5);
    });
    case 'batt': if (PACK) return packObj(`batt-${n}`, 0, -2, 32, 32, 16, 30, (px, py) => { shadow(px + 16, py + 30, 11, 3); pgrid(PX_BATT[Math.max(0, Math.min(4, n))], px, py - 1); });
    return objTex(`batt-${n}`, 0, 0, 32, 32, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 11, 3);
      ctx.fillStyle = '#46584a'; rr(px + 7, py + 9, 18, 21, 3); ctx.fillStyle = 'rgba(0,0,0,.15)'; rr(px + 18, py + 10, 6, 19, 2);
      ctx.fillStyle = '#2e3a31'; ctx.fillRect(px + 11, py + 6, 4, 4); ctx.fillRect(px + 18, py + 6, 4, 4);
      ctx.fillStyle = '#1d251f'; ctx.fillRect(px + 10, py + 13, 12, 14);
      const f = n / 4; ctx.fillStyle = f > 0.3 ? '#7fd44a' : '#e0a03a'; if (f > 0) ctx.fillRect(px + 10, py + 27 - 14 * f, 12, 14 * f);
      ctx.fillStyle = '#ffe08a'; poly([px + 17, py + 15, px + 13, py + 21, px + 16, py + 21, px + 15, py + 25, px + 19, py + 19, px + 16, py + 19]);
    });
    // a narrow outhouse from Tiny Town: gable roof over a plank door
    case 'toilet': if (hasSheet('t')) return packObj('toilet', 0, -30, 32, 32, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 12, 3);
      pt('t67', px, py - 28);
      pt('t85', px, py - 2);
      px2('#fdbe53', [[px + 14, py + 4]]);
    });
    return objTex('toilet', 0, -2, 32, 32, 16, 30, (px, py) => {
      shadow(px + 16, py + 30, 12, 3);
      ctx.fillStyle = '#a37c52'; ctx.fillRect(px + 7, py + 7, 18, 23); ctx.fillStyle = 'rgba(60,35,15,.3)'; ctx.fillRect(px + 15.3, py + 7, 1.3, 23);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px + 19, py + 7, 6, 23);
      ctx.fillStyle = '#6b4a2a'; poly([px + 4, py + 9, px + 16, py - 1, px + 28, py + 9]);
      ctx.fillStyle = '#ffe08a'; circ(px + 16, py + 14, 3); ctx.fillStyle = '#a37c52'; circ(px + 17.6, py + 13.2, 2.6);
      ctx.fillStyle = '#e8c35a'; circ(px + 22, py + 21, 1.2);
    });
  }
  return null;
}


/* ---------- the city (Tiny City and Tiny Town tiles in both art styles, plus a few hand-made pieces) ---------- */
/** A stack of city tiles, bottom one on the object's tile, e.g. a lamp post ['c85', 'c97'] or a tree ['c68', 'c80']. */
export function ctileTex(n: string[]) {
  const h = n.length * 32;
  return crisp(objTex('ct-' + n.join('-'), 0, 32 - h, 32, 32, 16, 32, (px, py) => {
    n.forEach((r, k) => { if (SHEETS[r[0]]) pt(r, px, py + 32 - h + k * 32); });
  }));
}
const BROOF = [0, 1, 2, 24, 25, 26], GROOF = [6, 7, 8, 30, 31, 32];
const RED = [36, 40, 37, 41, 48, 49, 52, 53, 50, 51], BROWN = [42, 46, 43, 47, 54, 55, 58, 59, 56, 57];
/** A city building, 4 tiles tall and w wide, drawn from its top-left tile: two rows of roof, windows, then doors. */
export function cityBldTex(v: string, w: number) {
  return crisp(objTex('bld-' + v + '-' + w, 0, 0, w * 32, 128, 0, 0, (px, py) => {
    if (!SHEETS.c) { ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px, py, w * 32, 128); return; }
    const grey = v == 'grey' || v == 'station' || v == 'flats', roof = grey ? GROOF : BROOF;
    const f = v == 'red' || v == 'cafe' ? RED : BROWN, wide = w >= 4, door = wide ? Math.floor((w - 2) / 2) : Math.floor(w / 2);
    for (let i = 0; i < w; i++) {
      const c = i == 0 ? 0 : i == w - 1 ? 2 : 1;
      pt('c' + roof[c], px + i * 32, py); pt('c' + roof[3 + c], px + i * 32, py + 32);
      pt('c' + (i == 0 ? f[0] : i == w - 1 ? f[3] : i % 2 ? f[1] : f[2]), px + i * 32, py + 64);
      let d = i == 0 ? f[4] : i == w - 1 ? f[7] : f[5];
      if (wide) { if (i == door) d = f[8]; else if (i == door + 1) d = f[9]; } else if (i == door) d = f[6];
      pt('c' + d, px + i * 32, py + 96);
    }
    const sign = (txt: string, cx: number, y: number, bg: string) => {
      ctx.font = '700 9px ui-rounded,system-ui,sans-serif';
      const tw = Math.ceil(ctx.measureText(txt).width) + 12;
      ctx.fillStyle = KP.out; ctx.fillRect(cx - tw / 2 - 2, y - 2, tw + 4, 16); ctx.fillStyle = bg; ctx.fillRect(cx - tw / 2, y, tw, 12);
      label(txt, cx, y + 10, 9, '#ffe08a');
    };
    if (v == 'station') sign('STATION', px + w * 16, py + 50, '#2f3f6b');
    if (v == 'cafe') {
      // a striped awning over the shopfront, and a sign above it
      const aw = (w - 2) * 32 + 8, ax = px + 28;
      ctx.fillStyle = KP.out; ctx.fillRect(ax - 2, py + 92, aw + 4, 14);
      for (let k = 0; k * 8 < aw; k++) { ctx.fillStyle = k % 2 ? '#f2e3c2' : '#3f6b4a'; ctx.fillRect(ax + k * 8, py + 94, Math.min(8, aw - k * 8), 8); }
      for (let k = 0; k * 8 < aw; k++) { ctx.fillStyle = k % 2 ? '#f2e3c2' : '#3f6b4a'; ctx.beginPath(); ctx.arc(ax + k * 8 + 4, py + 102, 4, 0, Math.PI); ctx.fill(); }
      sign('☕ CAFÉ', px + w * 16, py + 48, '#5a3127');
    }
  }));
}
/** Market stall, 2 tiles wide, drawn from its top-left tile. */
export function stallTex() {
  return crisp(objTex('stall', 0, -8, 64, 64, 0, 0, (px, py) => { shadow(px + 32, py + 58, 30, 4, 0.2); pgrid(PX_STALL, px, py - 4); }));
}
/** A café chair, side on, facing right (flip it to face left). */
export function chairTex() {
  return crisp(objTex('chair', 0, 0, 32, 32, 16, 32, (px, py) => {
    shadow(px + 16, py + 30, 9, 2.5, 0.18);
    ctx.fillStyle = KP.out;
    ctx.fillRect(px + 6, py + 2, 6, 28); ctx.fillRect(px + 6, py + 14, 22, 6); ctx.fillRect(px + 22, py + 14, 6, 16);
    ctx.fillStyle = '#5a3127'; ctx.fillRect(px + 8, py + 4, 2, 24); ctx.fillRect(px + 24, py + 18, 2, 10);
    ctx.fillStyle = KP.dirtM; ctx.fillRect(px + 8, py + 16, 18, 2);
  }));
}
/** A café table under a green parasol, with c cups of coffee on it. */
export function ctabTex(c: number) {
  return crisp(objTex('ctab-' + c, -14, -46, 46, 32, 16, 32, (px, py) => {
    shadow(px + 16, py + 30, 12, 3, 0.2);
    // pole and pedestal
    ctx.fillStyle = KP.out; ctx.fillRect(px + 14, py - 24, 4, 46); ctx.fillRect(px + 8, py + 26, 16, 4);
    ctx.fillStyle = '#c0cbdc'; ctx.fillRect(px + 15, py - 22, 2, 44);
    // table top
    ctx.fillStyle = KP.out; ctx.fillRect(px + 2, py + 10, 28, 8);
    ctx.fillStyle = '#f2e3c2'; ctx.fillRect(px + 4, py + 12, 24, 2); ctx.fillStyle = '#d9c49a'; ctx.fillRect(px + 4, py + 14, 24, 2);
    for (let k = 0; k < c; k++) {
      const x = px + (c == 1 ? 13 : 6 + k * 14);
      ctx.fillStyle = KP.out; ctx.fillRect(x - 1, py + 3, 8, 8);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, py + 4, 6, 6); ctx.fillStyle = '#6b3a1f'; ctx.fillRect(x + 1, py + 4, 4, 2);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 1, py - 1, 1, 3); ctx.fillRect(x + 4, py - 3, 1, 3);
    }
    // the parasol: a striped dome
    for (let r = 0; r < 7; r++) {
      const hw = Math.min(28, 8 + r * 4), y = py - 40 + r * 2;
      ctx.fillStyle = KP.out; ctx.fillRect(px + 16 - hw - 2, y, hw * 2 + 4, 4);
    }
    for (let r = 0; r < 6; r++) {
      const hw = Math.min(26, 6 + r * 4), y = py - 38 + r * 2;
      for (let x = -hw; x < hw; x += 2) { ctx.fillStyle = Math.floor((x + 32) / 8) % 2 ? '#f2e3c2' : '#3f6b4a'; ctx.fillRect(px + 16 + x, y, 2, 2); }
    }
    ctx.fillStyle = KP.out; ctx.fillRect(px + 14, py - 44, 4, 4);
  }));
}
/** City traffic, 2 tiles wide: car or van, facing left. */
export function carTex(van: number) {
  return crisp(objTex('car-' + van, 0, -32, 64, 32, 32, 32, (px, py) => {
    if (!SHEETS.c) return;
    const b = 110 + van * 2;
    pt('c' + b, px, py - 32); pt('c' + (b + 1), px + 32, py - 32); pt('c' + (b + 12), px, py); pt('c' + (b + 13), px + 32, py);
  }));
}

/* ---------- characters ---------- */

/* ---------- the lake: rowing boat, pot buoys and bottles (hand-made) ---------- */
/** Rowing boat hull, side on, facing right; it sits low in the water with the anchor at the waterline. */
export function boatTex() {
  return crisp(objTex('boat', -10, 0, 42, 32, 16, 26, (px, py) => {
    const x0 = px - 8, y0 = py + 12, inset = [0, 0, 1, 1, 2, 3, 5];
    ctx.fillStyle = 'rgba(30,70,110,.25)'; ctx.fillRect(x0 + 2, y0 + 14, 44, 4);
    for (let r = 0; r < 7; r++) for (let c = inset[r]; c <= 23 - inset[r]; c++) {
      const edge = r == 0 || r == 6 || c == inset[r] || c == 23 - inset[r];
      ctx.fillStyle = edge ? KP.out : r == 1 ? KP.dirt : r == 3 ? '#5a7fc9' : KP.dirtD;
      ctx.fillRect(x0 + c * 2, y0 + r * 2, 2, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x0 + 2, y0 + 12, 6, 2); ctx.fillRect(x0 + 38, y0 + 12, 6, 2);
  }));
}
/** A pot's marker float; with a yellow flag once there may be something in it. */
export function potTex(ready: boolean) {
  return crisp(objTex('pot-' + (ready ? 1 : 0), 0, -16, 32, 32, 16, 24, (px, py) => {
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(px + 6, py + 24, 20, 2);
    ctx.fillStyle = KP.out; ctx.fillRect(px + 10, py + 12, 12, 13);
    ctx.fillStyle = '#c34b35'; ctx.fillRect(px + 12, py + 14, 8, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 12, py + 18, 8, 5);
    if (ready) {
      ctx.fillStyle = KP.out; ctx.fillRect(px + 15, py - 6, 3, 19); ctx.fillRect(px + 17, py - 7, 10, 9);
      ctx.fillStyle = '#ffd24a'; ctx.fillRect(px + 18, py - 6, 8, 7);
    }
  }));
}
/** A message in a bottle, washed up on the sand. */
export function bottleTex() {
  return crisp(objTex('bottle', 0, 0, 32, 32, 16, 24, (px, py) => {
    shadow(px + 16, py + 24, 10, 2.5, 0.2);
    const G = ['....oooooo..', '.oogggggggoo', 'okgqqggggggoooo', 'ogeeeeeeeggoWWo', 'okgggggggggoooo', '.oogggggggoo', '....oooooo..'];
    const col: Record<string, string> = { o: KP.out, g: '#7fbf8a', q: '#d9f2dc', e: '#fff7df', k: '#5c9a6a', W: '#b86542' };
    G.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] != '.') { ctx.fillStyle = col[r[i]]; ctx.fillRect(px + 2 + i * 2, py + 10 + j * 2, 2, 2); } });
  }));
}

export const WALK_FRAMES = 8;
/** Sprite sheet for a person: frame 'idle' plus 'w0'..'w7'. Anchor at the feet. */
export function charTexture(skin: string, shirt: string, hat: string) {
  const key = `char-${skin}-${shirt}-${hat}`;
  if (scene.textures.exists(key)) return key;
  const FW = 32, FH = 44, n = WALK_FRAMES + 1, tex = canvasTex(key, FW * n, FH);
  if (PACK) {
    // Kenney's farmer, recoloured to the player's choices: hat, skin and shirt
    const body = recol(109, {
      '#cf8254': hat, '#fec99c': shade(hat, 0.35), '#f7c282': skin, '#e19a65': shade(skin, -0.15),
      '#52607c': shirt, '#8c9cb5': shade(shirt, 0.45), '#f28462': shade(shirt, 0.3), '#c34b35': shade(shirt, -0.3)
    });
    const step = document.createElement('canvas'); step.width = step.height = 16;
    const sg = step.getContext('2d')!; sg.drawImage(body, 0, 0); sg.clearRect(0, 14, 8, 2); sg.drawImage(body, 0, 14, 8, 2, 0, 13, 8, 2); // one foot lifted
    for (let f = 0; f < n; f++) {
      const ox = f * FW, walk = f > 0, ph = walk ? (f - 1) % 4 : 0, bob = walk && ph % 2 == 1 ? -2 : 0;
      shadow(ox + 16, 38, 8.5, 3, 0.24);
      if (walk && ph == 1) pt(step, ox, 7 + bob);
      else if (walk && ph == 3) { ctx.save(); ctx.translate(ox + 32, 0); ctx.scale(-1, 1); pt(step, 0, 7 + bob); ctx.restore(); }
      else pt(body, ox, 7 + bob);
      tex.add(f == 0 ? 'idle' : 'w' + (f - 1), 0, ox * R, 0, FW * R, FH * R);
    }
    tex.refresh();
    return crisp(key);
  }
  for (let f = 0; f < n; f++) {
    const ph = f == 0 ? 0 : ((f - 1) / WALK_FRAMES) * Math.PI * 2;
    const bob = f == 0 ? 0 : -Math.abs(Math.sin(ph)) * 2, l = f == 0 ? 0 : Math.sin(ph) * 2.5;
    const ox = f * FW, cx = ox + 16, cy = 10 + 14 + bob;
    shadow(ox + 16, 10 + 28, 8.5, 3.2, 0.24);
    ctx.fillStyle = '#4a3b2a'; ctx.fillRect(cx - 5, cy + 7, 4, 6 + l); ctx.fillRect(cx + 1, cy + 7, 4, 6 - l);
    ctx.fillStyle = shirt; rr(cx - 7, cy - 4, 14, 13, 3.5);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; rr(cx + 1, cy - 4, 6, 13, 3);
    ctx.fillStyle = skin; circ(cx, cy - 9, 6.2);
    ctx.fillStyle = hat; rr(cx - 9.5, cy - 13.5, 19, 3.4, 1.5); rr(cx - 5.5, cy - 19, 11, 7, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(cx - 4.5, cy - 18, 4, 2.5, 1);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(cx - 3 + 1.5, cy - 9, 1.6, 2.2); ctx.fillRect(cx + 1.4 + 1.5, cy - 9, 1.6, 2.2);
    ctx.fillStyle = 'rgba(220,110,100,.35)'; circ(cx + 4.5, cy - 6.5, 1.3);
    tex.add(f == 0 ? 'idle' : 'w' + (f - 1), 0, ox * R, 0, FW * R, FH * R);
  }
  tex.refresh();
  return key;
}
export const CHAR_ORIGIN = [16 / 32, 38 / 44];

/** Dog sheet: 'w0'..'w7' running, 'i0'..'i5' idle tail wag. */
/** Pixel dog in the Tiny Farm style (not in the pack). o outline, c coat, d shade, p patch, E ear, n nose. Faces right. */
const PDOG = [
  '..........ooo...',
  '.........occcoo.',
  '........oEccecoo',
  '........oEcccccn',
  '....ooooocccccoo',
  '..occpppccccco..',
  '..occcppccccco..',
  '..odccccccccdo..',
  '...oddddddddo...'
];
const PDOG_POINTY = ['........o.o.....', '........oEoEcoo.', '........occcecoo', '........occccccn'];
const PDOG_LEGS = [['...oc.oc.oc.oc..', '...oo.oo.oo.oo..'], ['..oc...oc.oc..oc', '..oo...oo.oo..oo'], ['....oc.oc..oc.oc', '....oo.oo..oo.oo']];
function pixelDog(x: number, y: number, coat: string, patch: string, ears: number, legs: number, tail: number) {
  const rows = (ears ? [...PDOG_POINTY, ...PDOG.slice(4)] : PDOG).concat(PDOG_LEGS[legs]);
  const col: Record<string, string> = { o: KP.out, n: KP.out, e: KP.out, c: coat, d: shade(coat, -0.18), p: patch || coat, E: patch || shade(coat, -0.3) };
  rows.forEach((r, j) => { for (let i = 0; i < 16; i++) { const ch = r[i]; if (ch != '.') { ctx.fillStyle = col[ch]; ctx.fillRect(x + i * 2, y + j * 2, 2, 2); } } });
  // tail: three pixels from the rump, wagging between two positions
  const t = tail ? [[0, 2, 'o'], [0, 3, 'c'], [1, 3, 'o'], [1, 4, 'c'], [2, 4, 'o']] : [[0, 4, 'o'], [1, 4, 'c'], [1, 5, 'o'], [2, 4, 'o']];
  for (const [i, j, ch] of t as [number, number, string][]) { ctx.fillStyle = col[ch]; ctx.fillRect(x + i * 2, y + j * 2, 2, 2); }
}
export function dogTexture(coat: string, patch: string, ears: number) {
  const key = `dog-${coat}-${patch}-${ears}`;
  if (scene.textures.exists(key)) return key;
  const FW = 38, FH = 36, n = WALK_FRAMES + 6, tex = canvasTex(key, FW * n, FH);
  if (PACK) {
    for (let f = 0; f < n; f++) {
      const moving = f < WALK_FRAMES, ox = f * FW;
      shadow(ox + 19, 33, 10, 2.6, 0.2);
      const legs = moving ? [0, 1, 0, 2][f % 4] : 0, bob = moving && f % 2 ? -2 : 0, tail = moving ? f % 2 : (f - WALK_FRAMES) % 2;
      pixelDog(ox + 3, 11 + bob, coat, patch, ears, legs, tail);
      tex.add(moving ? 'w' + f : 'i' + (f - WALK_FRAMES), 0, ox * R, 0, FW * R, FH * R);
    }
    tex.refresh();
    return crisp(key);
  }
  for (let f = 0; f < n; f++) {
    const moving = f < WALK_FRAMES, ph = moving ? (f / WALK_FRAMES) * Math.PI * 2 : ((f - WALK_FRAMES) / 6) * Math.PI * 2;
    const ox = f * FW, cx = ox + 19, cy = 4 + 20 + (moving ? -Math.abs(Math.sin(ph)) * 1.5 : 0), s = 1, l = moving ? Math.sin(ph) * 1.5 : 0;
    shadow(ox + 19, 4 + 29, 9.5, 2.6, 0.2);
    ctx.strokeStyle = coat; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - s * 7, cy - 2);
    ctx.lineTo(cx - s * 11, cy - 8 + Math.sin(ph * (moving ? 1.1 : 1)) * 2.5); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = coat; ctx.fillRect(cx - 6, cy + 2, 2.8, 6 + l); ctx.fillRect(cx + 3.4, cy + 2, 2.8, 6 - l);
    rr(cx - 8, cy - 4, 16, 9, 4.5);
    if (patch) { ctx.fillStyle = patch; circ(cx - s * 2, cy - 1, 3); circ(cx + s * 3, cy + 2, 2); }
    ctx.fillStyle = coat; circ(cx + s * 8, cy - 6, 5.2); rr(cx + s * 11.5 - 2.8, cy - 6, 5.6, 4.2, 2);
    ctx.fillStyle = patch || 'rgba(0,0,0,.28)';
    if (ears) poly([cx + s * 5, cy - 9, cx + s * 7, cy - 15, cx + s * 9.5, cy - 10]); else ell(cx + s * 5.2, cy - 5.5, 2.4, 4.6);
    ctx.fillStyle = '#1f1a17'; circ(cx + s * 14, cy - 4.6, 1.3); ctx.fillRect(cx + s * 9 - 0.7, cy - 8, 1.5, 1.8);
    tex.add(moving ? 'w' + f : 'i' + (f - WALK_FRAMES), 0, ox * R, 0, FW * R, FH * R);
  }
  tex.refresh();
  return key;
}
export const DOG_ORIGIN = [19 / 38, 33 / 36];

/* ---------- small effect textures ---------- */
export function buildFxTextures() {
  const radial = (key: string, r: number, stops: [number, string][]) => {
    const t = canvasTex(key, r * 2, r * 2);
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, r * 2, r * 2);
    t.refresh();
  };
  radial('glow', 46, [[0, 'rgba(255,205,110,.9)'], [0.35, 'rgba(255,190,90,.35)'], [1, 'rgba(255,180,80,0)']]);
  radial('lamp', 64, [[0, 'rgba(255,230,170,.55)'], [0.5, 'rgba(255,210,140,.18)'], [1, 'rgba(255,200,120,0)']]);
  radial('dot', 4, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
  radial('smoke', 8, [[0, 'rgba(255,255,255,.9)'], [0.6, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
  const shape = (key: string, w: number, h: number, fn: () => void) => { const t = canvasTex(key, w, h); fn(); t.refresh(); };
  shape('rain', 2, 14, () => { const g = ctx.createLinearGradient(0, 0, 0, 14); g.addColorStop(0, 'rgba(215,232,250,0)'); g.addColorStop(1, 'rgba(215,232,250,.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 2, 14); });
  shape('flake', 6, 6, () => { ctx.fillStyle = '#fff'; circ(3, 3, 2.2); });
  shape('leaf', 8, 6, () => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(4, 3, 3.6, 2, 0.4, 0, 7); ctx.fill(); });
  shape('petal', 5, 4, () => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(2.5, 2, 2.2, 1.4, 0, 0, 7); ctx.fill(); });
  shape('chip', 4, 3, () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 4, 3); });
  shape('spark', 9, 9, () => { ctx.fillStyle = '#fff'; poly([4.5, 0, 5.5, 3.5, 9, 4.5, 5.5, 5.5, 4.5, 9, 3.5, 5.5, 0, 4.5, 3.5, 3.5]); });
  // speech bubble behind emoji
  shape('bubble', 24, 22, () => {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(2, 2, 22, 16, 7);
    ctx.fillStyle = '#fffaf0'; rr(1, 1, 22, 16, 7); poly([9, 16, 15, 16, 12, 21]);
  });
  // bees buzzing around a hive: 48 frames of three bees on looping paths
  const BF = 48, bt = canvasTex('bees', 32 * BF, 32);
  for (let f = 0; f < BF; f++) {
    const t = (f / BF) * Math.PI * 2;
    for (let k = 0; k < 3; k++) {
      const x = f * 32 + 16 + Math.sin(3 * t + k * 2) * 11, y = 8 + Math.cos(4 * t + k * 2.3) * 7;
      ctx.fillStyle = 'rgba(255,255,255,.7)'; circ(x - 0.8, y - 1.3, 1); circ(x + 0.8, y - 1.3, 1);
      ctx.fillStyle = '#3c2f22'; circ(x, y, 1.3); ctx.fillStyle = '#f2c03a'; ctx.fillRect(x - 0.4, y - 1, 0.8, 2);
    }
    bt.add('b' + f, 0, f * 32 * R, 0, 32 * R, 32 * R);
  }
  bt.refresh();
}

/* ---------- animals (idle + 8 walk frames, facing right; flip for left) ---------- */
function animalSheet(key: string, l: number, t: number, r: number, b: number, draw: (cx: number, cy: number, ph: number, moving: boolean) => void) {
  if (scene.textures.exists(key)) return key;
  const FW = r - l, FH = b - t, n = WALK_FRAMES + 1, tex = canvasTex(key, FW * n, FH);
  for (let f = 0; f < n; f++) {
    const ox = f * FW - l, oy = -t;
    draw(ox, oy, f == 0 ? 0 : ((f - 1) / WALK_FRAMES) * Math.PI * 2, f > 0);
    tex.add(f == 0 ? 'idle' : 'w' + (f - 1), 0, f * FW * R, 0, FW * R, FH * R);
  }
  tex.refresh();
  return key;
}
/** Anchor (in art units within one frame) and frame box for each animal. */
export const ANIMAL_BOX: Record<string, { l: number; t: number; r: number; b: number; ax: number; ay: number }> = {
  sheep: { l: 0, t: 0, r: 34, b: 32, ax: 16, ay: 27 },
  cow: { l: -2, t: -4, r: 36, b: 33, ax: 16, ay: 28 },
  horse: { l: -4, t: -14, r: 38, b: 34, ax: 16, ay: 29 }
};
/** Pack animal: one tile, with a little hop for the walk frames. */
function packAnimal(key: string, k: string, tile: number | HTMLCanvasElement) {
  const B = ANIMAL_BOX[k];
  return crisp(animalSheet(key, B.l, B.t, B.r, B.b, (px, py, ph, mv) => {
    shadow(px + 16, py + B.ay, 11, 3);
    pt(tile, px, py + B.ay - 30 + (mv && Math.sin(ph * 2) > 0 ? -2 : 0));
  }));
}
export function sheepTexture(wool: number) {
  const B = ANIMAL_BOX.sheep;
  if (PACK) return packAnimal(`sheep-${wool}`, 'sheep', wool > 0 ? 120 : recol(120, { '#ffffff': '#e2d8c6', '#c0cbdc': '#c9b9a2' }));
  return animalSheet(`sheep-${wool}`, B.l, B.t, B.r, B.b, (px, py, ph, mv) => {
    const cx = px + 16, cy = py + 17 + (mv ? -Math.abs(Math.sin(ph)) * 1.2 : 0), d = 1, f = wool / 3;
    shadow(cx, py + 27, 11, 3);
    const l = mv ? Math.sin(ph) * 1.5 : 0;
    ctx.fillStyle = '#3b3430'; ctx.fillRect(cx - 6, cy + 4, 2.6, 7 + l); ctx.fillRect(cx + 3.5, cy + 4, 2.6, 7 - l);
    ctx.fillStyle = f > 0 ? '#f7f4ec' : '#e6dccb';
    const r = 5 + f * 2.6;
    circ(cx - 4.5, cy, r); circ(cx + 4.5, cy, r); circ(cx, cy - 3 - f * 2, r); circ(cx, cy + 2, r);
    ctx.fillStyle = 'rgba(0,0,0,.07)'; circ(cx + 3, cy + 3, r * 0.8);
    if (f >= 1) { ctx.fillStyle = '#fffdf7'; circ(cx - 2, cy - 4, 3.5); circ(cx + 4, cy - 1, 3); }
    ctx.fillStyle = '#3b3430'; rr(cx + d * 9 - 4, cy - 7, 8, 8.5, 3.5); ctx.fillRect(cx + d * 9 - 6, cy - 7, 3, 2.4);
    ctx.fillStyle = '#fff'; ctx.fillRect(cx + d * 10.5 - 0.8, cy - 4.5, 1.6, 1.8);
  });
}
export function cowTexture(milk: number) {
  const B = ANIMAL_BOX.cow;
  if (PACK) return packAnimal(`cow-${milk}`, 'cow', 121);
  return animalSheet(`cow-${milk}`, B.l, B.t, B.r, B.b, (px, py, ph, mv) => {
    const cx = px + 16, cy = py + 15 + (mv ? -Math.abs(Math.sin(ph)) : 0), d = 1, l = mv ? Math.sin(ph) * 1.6 : 0;
    shadow(cx, py + 28, 15, 3.5);
    ctx.fillStyle = '#4a3b2a'; ctx.fillRect(cx - 10, cy + 5, 3.2, 8 + l); ctx.fillRect(cx + 7, cy + 5, 3.2, 8 - l);
    if (milk) { ctx.fillStyle = '#f3b6bd'; circ(cx - d * 4, cy + 8, 3.4); }
    ctx.fillStyle = '#fbf8f1'; rr(cx - 13, cy - 8, 26, 16, 6);
    ctx.fillStyle = 'rgba(0,0,0,.06)'; rr(cx - 13, cy + 2, 26, 6, 3);
    ctx.fillStyle = '#6b4630'; circ(cx - 5, cy - 3, 4.5); circ(cx + 5, cy + 2, 3.6); rr(cx - d * 13 - 0, cy - 7, 3, 6, 1.5);
    ctx.fillStyle = '#fbf8f1'; rr(cx + d * 12 - 6, cy - 14, 12, 12, 4);
    ctx.fillStyle = '#6b4630'; rr(cx + d * 12 - 6, cy - 14, 5, 6, 2);
    ctx.fillStyle = '#f3b6bd'; rr(cx + d * 12 - 4.5, cy - 6.5, 9, 5, 2.5);
    ctx.fillStyle = '#e9dfc9'; ctx.fillRect(cx + d * 12 - 6.5, cy - 16.5, 2.2, 3.6); ctx.fillRect(cx + d * 12 + 4.3, cy - 16.5, 2.2, 3.6);
    ctx.fillStyle = '#2e241c'; ctx.fillRect(cx + d * 12 - 3, cy - 10.5, 1.7, 2); ctx.fillRect(cx + d * 12 + 1.5, cy - 10.5, 1.7, 2);
  });
}
export function horseTexture() {
  const B = ANIMAL_BOX.horse;
  if (PACK) return crisp(animalSheet('horse', B.l, B.t, B.r, B.b, (px, py, ph, mv) => {
    shadow(px + 16, py + B.ay, 15, 3.5);
    pgrid(PX_HORSE[mv ? Math.floor((ph / (Math.PI * 2)) * 4) % 4 : 0], px + B.l, py + B.t);
  }));
  return animalSheet('horse', B.l, B.t, B.r, B.b, (px, py, ph, mv) => {
    const cx = px + 16, cy = py + 13 + (mv ? -Math.abs(Math.sin(ph)) * 1.6 : 0), d = 1, l = mv ? Math.sin(ph) * 2 : 0;
    shadow(cx, py + 29, 16, 3.5);
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(cx - 10, cy + 5, 3.4, 10 + l); ctx.fillRect(cx + 7, cy + 5, 3.4, 10 - l); ctx.fillRect(cx - 5, cy + 5, 3.2, 9 - l); ctx.fillRect(cx + 2.5, cy + 5, 3.2, 9 + l);
    ctx.fillStyle = '#3b2a1a'; rr(cx - d * 15 - 1.7, cy - 5, 3.6, 12, 1.7);
    ctx.fillStyle = '#8f5e36'; rr(cx - 13, cy - 7, 26, 14, 6); rr(cx + d * 9 - 4, cy - 18, 8, 15, 3.5); rr(cx + d * 13 - 5.5, cy - 20, 11, 7.5, 3);
    ctx.fillStyle = 'rgba(255,255,255,.1)'; rr(cx - 10, cy - 6, 18, 4, 2);
    ctx.fillStyle = '#3b2a1a'; ctx.fillRect(cx + d * 6 - 1.5, cy - 17, 3, 11); poly([cx + d * 10 - 2, cy - 20, cx + d * 10 + 2, cy - 20, cx + d * 10, cy - 24]);
    ctx.fillStyle = '#fff'; ctx.fillRect(cx + d * 14 - 0.8, cy - 18, 1.7, 1.9); ctx.fillStyle = '#2e241c'; ctx.fillRect(cx + d * 14 - 0.3, cy - 17.6, 1, 1.2);
  });
}

/** Three-bladed rotor for the wind turbine, spun by the scene. Centre is the texture centre. */
export function rotorTex() {
  const key = 'rotor';
  if (scene.textures.exists(key)) return key;
  if (PACK) { const t = canvasTex(key, 38, 38); pgrid(PX_ROTOR, 0, 0); t.refresh(); return crisp(key); }
  const t = canvasTex(key, 40, 40);
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(20, 20.6); ctx.lineTo(20 + Math.cos(a) * 17, 20.6 + Math.sin(a) * 17); ctx.stroke();
    ctx.strokeStyle = '#f4f6f8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20, 20); ctx.lineTo(20 + Math.cos(a) * 17, 20 + Math.sin(a) * 17); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#6d727a'; circ(20, 20, 3);
  t.refresh();
  return key;
}

/** Returns where a texture frame lives on its source canvas, for drawing previews in HTML. */
export function framePreview(key: string, frame: string) {
  const f = scene.textures.getFrame(key, frame);
  return { img: f.source.image as CanvasImageSource, x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight };
}
