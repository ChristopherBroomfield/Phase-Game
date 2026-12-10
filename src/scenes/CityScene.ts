import Phaser from 'phaser';
import { S } from '../game';
import { sheetImg, drawGridPx, STALL } from '../art/art';
import { openMarket, askTrainHome } from '../ui';
import { dpr } from '../util';

/**
 * The city: a still street scene built from Kenney's Tiny City and Tiny Town tiles, laid out to fill the screen.
 * Rooftops and shopfronts along the top (the station on the left), a road, then the farmers' market on a green.
 * Tap the station to go home, or the market stalls to trade. Farm time stands still while you are here.
 */
export class CityScene extends Phaser.Scene {
  private img?: Phaser.GameObjects.Image;
  private labels: Phaser.GameObjects.Text[] = [];
  private dusk?: Phaser.GameObjects.Rectangle;
  private zones: { r: number[]; go: () => void }[] = [];
  private k = 1;

  constructor() { super('City'); }

  create() {
    this.draw();
    this.scale.on('resize', () => { if (this.sys.isActive()) this.draw(); });
    this.events.on('wake', () => this.draw());
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const x = p.x / (16 * this.k), y = p.y / (16 * this.k);
      const z = this.zones.find(z => x >= z.r[0] && x < z.r[2] && y >= z.r[1] && y < z.r[3]);
      if (z && document.getElementById('modal')!.hidden) z.go();
    });
  }

  private draw() {
    const W = this.scale.width, H = this.scale.height;
    this.zones = [];
    // pack pixels per screen pixel: at least 12 rows tall and 8 columns wide
    const k = (this.k = Math.max(2, Math.floor(Math.min(H / 12, W / 8) / 16)));
    const cols = Math.ceil(W / (16 * k)), rows = Math.max(13, Math.ceil(H / (16 * k)));
    const city = sheetImg('c'), town = sheetImg('t');
    if (this.textures.exists('citymap')) this.textures.remove('citymap');
    const tex = this.textures.createCanvas('citymap', cols * 16, rows * 16)!;
    const c = tex.getContext();
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#8b9bb4'; c.fillRect(0, 0, cols * 16, rows * 16);
    const t = (img: HTMLImageElement | undefined, i: number, x: number, y: number) => {
      if (img) c.drawImage(img, (i % 12) * 16, Math.floor(i / 12) * 16, 16, 16, x * 16, y * 16, 16, 16);
    };
    const C = (i: number, x: number, y: number) => t(city, i, x, y), T = (i: number, x: number, y: number) => t(town, i, x, y);
    const h = (x: number, y: number) => { let v = (x * 73856093) ^ (y * 19349663); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

    // rows: roofs, facade (windows, doors), pavement, road x2, pavement, market (pavement + 2 green), 2 pavement under the buttons
    const fy = rows - 11, pv = fy + 2, rd = pv + 1, pv2 = rd + 2, mk = pv2 + 1, bt = rows - 2;
    // A strip of buildings: roofs from row r0 down to the facade at fy (windows) and fy + 1 (doors).
    // The main strip's first building is the station; taller screens get more streets behind it.
    let stationW = 4;
    const strip = (r0: number, fy: number, seed: number, main: boolean) => {
      const widths: number[] = [];
      for (let x = 0, n = seed; x < cols; n++) { let w = [4, 3, 5, 3, 4][n % 5]; if (cols - x - w < 3) w = cols - x; widths.push(w); x += w; }
      let bx = 0;
      widths.forEach((w, j) => {
        const n = j + seed, grey = n % 2 == 0, brick = (main && j == 0) || n % 3 == 1 ? 1 : 0; // brick: 1 = brown, 0 = red
        const R = grey ? [6, 7, 8, 18, 19, 20, 30, 31, 32] : [0, 1, 2, 12, 13, 14, 24, 25, 26];
        for (let y = Math.max(0, r0); y < fy; y++) {
          const band = y == r0 ? 0 : y == fy - 1 ? 2 : 1;
          for (let i = 0; i < w; i++) {
            const edge = i == 0 || i == w - 1 || band != 1, sp = h(bx + i, y);
            C(!edge && sp < 0.35 ? (grey ? (sp < 0.12 ? 34 : 35) : sp < 0.12 ? 28 : 29) : R[band * 3 + (i == 0 ? 0 : i == w - 1 ? 2 : 1)], bx + i, y);
          }
        }
        const up = brick ? [42, 46, 43, 47] : [36, 40, 37, 41], dn = brick ? [54, 55, 58, 59, 56, 57] : [48, 49, 52, 53, 50, 51];
        const wide = (main && j == 0) || w >= 4, door = wide ? Math.floor((w - 2) / 2) : Math.floor(w / 2);
        for (let i = 0; i < w; i++) {
          if (fy >= 0) C(i == 0 ? up[0] : i == w - 1 ? up[3] : i % 2 ? up[1] : up[2], bx + i, fy);
          let g = i == 0 ? dn[0] : i == w - 1 ? dn[3] : dn[1];
          if (wide) { if (i == door) g = dn[4]; else if (i == door + 1) g = dn[5]; } // double doors / shopfront
          else if (i == door) g = dn[2];
          if (fy + 1 >= 0) C(g, bx + i, fy + 1);
        }
        if (main && j == 0) { stationW = w; this.zone([bx, r0, bx + w, pv + 1], () => askTrainHome()); }
        bx += w;
      });
    };
    const top = Math.max(0, fy - 3);
    strip(top, fy, 0, true);
    // streets behind: a pavement row, then another strip (2 rows of roof, 2 of facade), until the top is filled
    for (let y = top, seed = 2; y > 0; seed += 2) {
      y--; for (let x = 0; x < cols; x++) C(88, x, y);
      const f = y - 2, r0 = f - 2;
      strip(r0, f, seed, false);
      y = r0;
    }
    // pavements, lamps and a road with a crossing and parked traffic
    for (let x = 0; x < cols; x++) {
      C(88, x, pv); C(88, x, pv2); C(88, x, mk); C(88, x, bt); C(88, x, bt + 1);
      const cross = x == 1 || x == 2;
      C(cross ? 64 : 63, x, rd); C(cross ? 76 : 75, x, rd + 1);
    }
    for (let x = 4, n = 0; x < cols; x += 5, n++) C([102, 109, 96][n % 3], x, pv);
    const car = (x: number, van: number) => { if (x + 1 < cols) { C(110 + van, x, rd); C(111 + van, x + 1, rd); C(122 + van, x, rd + 1); C(123 + van, x + 1, rd + 1); } };
    car(Math.max(5, Math.floor(cols * 0.62)), 0);
    if (cols > 10) car(4, 2);
    // the market green with stalls, shoppers and planters
    for (let y = mk + 1; y < bt; y++) for (let x = 0; x < cols; x++) T(h(x, y) < 0.12 ? 2 : h(x, y) < 0.3 ? 1 : 0, x, y);
    const n = cols >= 15 ? 4 : cols >= 11 ? 3 : 2, span = n * 3 - 1, m0 = Math.floor((cols - span) / 2);
    for (let s = 0; s < n; s++) drawGridPx(c, STALL, (m0 + s * 3) * 16, (mk + 1) * 16 - 4);
    for (let s = 0; s < n - 1; s++) C([108, 120, 121][s % 3], m0 + s * 3 + 2, mk);
    C(121, m0 - 1, mk + 1);
    if (m0 >= 3) { C(81, 0, mk); C(82, 1, mk); C(83, 2, mk); }
    if (cols - (m0 + span) >= 2) { C(68, cols - 1, mk); C(80, cols - 1, mk + 1); }
    this.zone([m0 - 1, mk, m0 + span + 1, bt + 1], () => openMarket());
    tex.refresh();
    this.textures.get('citymap').setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.img?.destroy();
    this.img = this.add.image(0, 0, 'citymap').setOrigin(0).setScale(k);
    this.labels.forEach(l => l.destroy());
    const label = (txt: string, x: number, y: number) => this.labels.push(this.add.text(x * 16 * k, y * 16 * k, txt, {
      fontFamily: 'ui-rounded,system-ui,sans-serif', fontStyle: '800', fontSize: 15 * dpr() + 'px', color: '#fff6dd', stroke: '#3f2631', strokeThickness: 5 * dpr()
    }).setOrigin(0.5, 1).setDepth(3));
    label('🚉 Station', stationW / 2, fy + 0.2);
    label("🧺 Farmers' market", m0 + span / 2, mk + 0.9);
    // evening light after six
    const hr = S ? S.min / 60 : 12, a = hr >= 18 ? Math.min(0.45, (hr - 17) * 0.12) : 0;
    this.dusk?.destroy();
    this.dusk = this.add.rectangle(0, 0, W, H, 0x23305a, a).setOrigin(0).setDepth(2);
  }
  private zone(r: number[], go: () => void) { this.zones.push({ r, go }); }
}
