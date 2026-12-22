import Phaser from 'phaser';
import {
  S, P, W, H, HOME, ND, rt, hooks, I, hash, land, season, update as tick, tapWorld, useFacing, Obj, PENS, Animal, inLake
} from '../game';

/** An emoji in a little paper speech bubble. */
class Bubble {
  bg: Phaser.GameObjects.Image;
  tx: Phaser.GameObjects.Text;
  constructor(scene: Phaser.Scene) {
    this.bg = scene.add.image(0, 0, 'bubble').setOrigin(0.5, 1).setDepth(BIG + 2);
    this.tx = scene.add.text(0, 0, '', { fontSize: '24px' }).setOrigin(0.5, 0.5).setDepth(BIG + 2).setResolution(2);
  }
  show(on: boolean, x = 0, y = 0, t = '') {
    this.bg.setVisible(on); this.tx.setVisible(on);
    if (!on) return;
    this.bg.setPosition(x, y);
    this.tx.setText(t).setPosition(x, y - 25);
    this.tx.setColor(t == '❗' ? '#b5442e' : '#000');
  }
  destroy() { this.bg.destroy(); this.tx.destroy(); }
}
interface AnimalView { img: Phaser.GameObjects.Image; bub: Bubble }
interface NpcView { img: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; bub: Bubble }
import { CROPS, TS, POT_DAYS } from '../data';
import {
  groundIndex, usingShore, shoreCode, WATER_FRAMES, treeTex, rockTex, bushTex, cropTex, houseTex, storeTex, stationTex, trainTex, propTex, TexRef,
  charTexture, CHAR_ORIGIN, dogTexture, DOG_ORIGIN, WALK_FRAMES, sheepTexture, cowTexture, horseTexture, ANIMAL_BOX, rotorTex, usingPack,
  ctileTex, cityBldTex, stallTex, chairTex, ctabTex, carTex, boatTex, potTex, bottleTex
} from '../art/art';
import { initUI, uiState, hud, cityUI, reelUI } from '../ui';
import { dpr } from '../util';
import { checkAch } from '../achieve';

const U = TS / 32; // world pixels per art unit
const BIG = 1_000_000; // depth of overlays above the world

export class WorldScene extends Phaser.Scene {
  private layer?: Phaser.Tilemaps.TilemapLayer;
  private mapSize = '';
  private objs = new Map<number, Phaser.GameObjects.Image>();
  private bees = new Map<number, Phaser.GameObjects.Sprite>();
  private rotors = new Map<number, Phaser.GameObjects.Image>();
  private player!: Phaser.GameObjects.Image;
  private dog!: Phaser.GameObjects.Image;
  private dogBub!: Bubble;
  private npcViews = new Map<string, NpcView>();
  private animalViews: AnimalView[] = [];
  private rideHorse!: Phaser.GameObjects.Image;
  private rowBoat!: Phaser.GameObjects.Image;
  private guest?: NpcView & { id: string };
  private cars: { img: Phaser.GameObjects.Image; v: number; row: number }[] = [];
  private carT = 0;
  private fishG!: Phaser.GameObjects.Graphics;
  private fishBub!: Bubble;
  private fences!: Phaser.GameObjects.Graphics;
  private marks!: Phaser.GameObjects.Graphics;
  private night!: Phaser.GameObjects.Rectangle;
  private lamp!: Phaser.GameObjects.Image;
  private glows: Phaser.GameObjects.Image[] = [];
  private smoke: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private fireflies!: Phaser.GameObjects.Particles.ParticleEmitter;
  private bursts: Record<string, Phaser.GameObjects.Particles.ParticleEmitter> = {};
  private water: number[] = [];
  private waterT = 0;
  private waterFrame = 0;
  private se = -1;
  private hudT = 0;
  private down: [number, number] | null = null;
  light = 0; // 0 = day, up to ~0.58 = deep night (read by the effects layer)

  constructor() { super('World'); }

  create() {
    this.fences = this.add.graphics().setScale(U).setDepth(1);
    this.marks = this.add.graphics().setScale(U).setDepth(2);
    this.player = this.add.image(0, 0, '__DEFAULT').setOrigin(CHAR_ORIGIN[0], CHAR_ORIGIN[1]);
    this.dog = this.add.image(0, 0, '__DEFAULT').setOrigin(DOG_ORIGIN[0], DOG_ORIGIN[1]);
    this.rideHorse = this.add.image(0, 0, horseTexture(), 'idle').setVisible(false);
    const bt = boatTex();
    this.rowBoat = this.add.image(0, 0, bt.key).setOrigin(bt.fx, bt.fy).setVisible(false);
    this.originFor(this.rideHorse, 'horse');
    this.fishG = this.add.graphics().setScale(U).setDepth(BIG - 3);
    this.fishBub = new Bubble(this);
    this.fishBub.show(false);
    this.dogBub = new Bubble(this);
    this.dogBub.show(false);
    this.night = this.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setDepth(BIG).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.lamp = this.add.image(0, 0, 'lamp').setBlendMode(Phaser.BlendModes.ADD).setDepth(BIG + 1).setScale(2.6).setAlpha(0);
    this.makeBursts();
    this.fireflies = this.add.particles(0, 0, 'dot', {
      lifespan: { min: 2500, max: 4500 }, speed: { min: 6, max: 18 }, scale: { start: 1.6, end: 0.6 },
      alpha: { values: [0, 1, 0.4, 1, 0] } as any, tint: [0xd8ff7a, 0xfff38a], blendMode: 'ADD', frequency: 180, emitting: false
    }).setDepth(BIG + 1);

    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    cam.filters.external.addVignette(0.5, 0.5, 0.95, 0.22);

    hooks.world = () => this.rebuild();
    hooks.tile = i => { this.syncGround(i); this.syncObj(i); };
    hooks.float = (t, x, y) => this.floatText(t, x, y);
    hooks.burst = (k, x, y) => this.burst(k, x, y);
    hooks.train = (dir, done) => this.runTrain(dir, done);
    hooks.city = on => this.toCity(on);
    hooks.pause = on => {
      const sm = this.game.scene;
      for (const k of ['World', 'Fx']) if (on) sm.pause(k); else sm.resume(k);
    };

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.down = [p.x, p.y]; });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onTap(p));
    addEventListener('keydown', e => this.onKey(e, true));
    addEventListener('keyup', e => this.onKey(e, false));
    this.scale.on('resize', () => this.fitCamera());
    this.fitCamera();

    initUI(); // loads the save (or makes a new world), which calls rebuild()
  }

  /* ---------- camera ---------- */
  private fitCamera() {
    const cam = this.cameras.main;
    cam.setSize(this.scale.width, this.scale.height);
    // Same framing as the original: about 10.5 x 8.5 tiles visible
    const css = Phaser.Math.Clamp(Math.min(innerWidth / 10.5, innerHeight / 8.5) / 32, 1, 2.2);
    cam.setZoom((css * dpr()) / U);
  }

  /* ---------- world building ---------- */
  rebuild() {
    const size = W + 'x' + H + (S.city ? 'c' : '');
    if (size != this.mapSize) {
      this.layer?.tilemap.destroy();
      const map = this.make.tilemap({ tileWidth: TS, tileHeight: TS, width: W, height: H });
      const ts = map.addTilesetImage('ground', 'ground', TS, TS, 1, 2)!;
      this.layer = map.createBlankLayer('ground', ts, 0, 0)!.setDepth(0);
      this.mapSize = size;
      this.cameras.main.setBounds(0, 0, W * TS, H * TS);
      this.night.setSize(W * TS + 400, H * TS + 400).setPosition(-200, -200);
      for (const o of this.objs.values()) this.killImg(o);
      for (const b of this.bees.values()) b.destroy();
      for (const r of this.rotors.values()) r.destroy();
      this.bees.clear(); this.rotors.clear();
      this.objs.clear();
    }
    this.se = season();
    this.water = [];
    for (let i = 0; i < W * H; i++) { if (S.g[i] == 2) this.water.push(i); this.syncGround(i); this.syncObj(i); }
    if (S.city) this.fences.clear(); else this.drawFences();
    this.placeLights();
    this.player.setTexture(charTexture(S.look.skin, S.look.shirt, S.look.hat), 'idle');
    if (S.dog) this.dog.setTexture(dogTexture(S.dog.coat, S.dog.patch, S.dog.ears), 'i0');
    this.dog.setVisible(!!S.dog);
    this.buildNpcs();
    this.buildAnimals();
    hud();
  }

  private buildNpcs() {
    for (const v of this.npcViews.values()) { v.img.destroy(); v.label.destroy(); v.bub.destroy(); }
    this.npcViews.clear();
    for (const n of S.npcs) {
      const d = ND[n.id];
      const img = this.add.image(0, 0, charTexture(d.skin, d.shirt, d.hat), 'idle').setOrigin(CHAR_ORIGIN[0], CHAR_ORIGIN[1]);
      const label = this.add.text(0, 0, d.name, {
        fontFamily: 'ui-rounded,system-ui,sans-serif', fontStyle: '700', fontSize: '18px', color: '#ffffff', stroke: '#281c10', strokeThickness: 5
      }).setOrigin(0.5, 1).setDepth(BIG + 2).setResolution(2);
      const bub = new Bubble(this);
      this.npcViews.set(n.id, { img, label, bub });
    }
  }

  private originFor(img: Phaser.GameObjects.Image, k: string) {
    const B = ANIMAL_BOX[k];
    img.setOrigin((B.ax - B.l) / (B.r - B.l), (B.ay - B.t) / (B.b - B.t));
  }
  private animalTex(a: Animal) { return a.k == 'sheep' ? sheepTexture(a.wool) : a.k == 'cow' ? cowTexture(a.milk ? 1 : 0) : horseTexture(); }
  private buildAnimals() {
    for (const v of this.animalViews) { v.img.destroy(); v.bub.destroy(); }
    this.animalViews = S.animals.map(a => {
      const img = this.add.image(0, 0, this.animalTex(a), 'idle');
      this.originFor(img, a.k);
      return { img, bub: new Bubble(this) };
    });
  }

  private groundName(x: number, y: number) {
    const i = I(x, y), g = S.g[i], h = hash(x, y), se = this.se;
    if (g >= 100) return 'ct-' + g;
    if (g == 0) {
      let c = h < 0.5 ? 0 : 1, d = 0;
      if (h > 0.62) d = (h * 97) % 1 > 0.5 ? 1 : 2;
      if (h < 0.05 && se < 2) { d = h < 0.025 ? 3 : 4; c = 0; }
      return `grass-${se}-${c}-${d}`;
    }
    if (g == 1) return `path-${se == 3 ? 1 : 0}-${h < 0.5 ? 0 : 1}-${se}`;
    if (g == 4) return `rail-${se}`;
    if (g == 5) return `sand-${se == 3 ? 1 : 0}-${h < 0.5 ? 0 : 1}`;
    if (g == 6) return `jetty-${se == 3 ? 1 : 0}`;
    if (g == 2 && inLake(x)) {
      // the lake never freezes, and has sandy banks
      const isLand = (dx: number, dy: number) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < W && yy < H && S.g[I(xx, yy)] != 2 && S.g[I(xx, yy)] != 6; };
      if (usingShore()) { const code = shoreCode(isLand); if (code != 'nnnn') return `sshore-${code}`; }
      const e = isLand(0, -1) ? 1 : 0, ph = Math.floor((((x * 0.9 + y * 0.6) / (Math.PI * 2)) * WATER_FRAMES)) % WATER_FRAMES;
      return `water-0-${(this.waterFrame + ph) % WATER_FRAMES}-${e}`;
    }
    if (g == 2) {
      if (usingShore()) {
        const code = shoreCode((dx, dy) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < W && yy < H && S.g[I(xx, yy)] != 2; });
        if (code != 'nnnn') return `shore-${se}-${code}`;
      }
      const e = y > 0 && S.g[i - W] != 2 ? 1 : 0;
      if (se == 3) return `water-1-0-${e}`;
      const ph = Math.floor((((x * 0.9 + y * 0.6) / (Math.PI * 2)) * WATER_FRAMES)) % WATER_FRAMES;
      return `water-0-${(this.waterFrame + ph) % WATER_FRAMES}-${e}`;
    }
    const o = S.o[i], wet = o && o.k == 'crop' && o.w ? 1 : 0, m = o && o.f ? 1 : 0;
    return `soil-${wet}-${m}-${se == 3 ? 1 : 0}`;
  }
  private syncGround(i: number) {
    const x = i % W, y = (i / W) | 0;
    this.layer!.putTileAt(groundIndex(this.groundName(x, y)), x, y);
  }

  private texFor(o: Obj | null): TexRef | null {
    if (!o) return null;
    const se = this.se;
    switch (o.k) {
      case 'crop': return cropTex(o.t, Math.min(o.s, CROPS[o.t].days));
      case 'tree': return treeTex(se, o.g);
      case 'rock': return rockTex(se);
      case 'bush': return bushTex(se, !!o.b);
      case 'h': return o.m ? (o.own == 'p' ? houseTex(S.home.lvl, null, 'p') : houseTex(ND[o.own].hl, ND[o.own].roof, o.own)) : null;
      case 'store': return o.m ? storeTex() : null;
      case 'station': return o.m ? stationTex() : null;
      case 'cond': return { key: charTexture('#d9a577', '#2f3f6b', '#2b2f45'), ox: 16, oy: 28, fx: CHAR_ORIGIN[0], fy: CHAR_ORIGIN[1], frame: 'idle' };
      case 'vendor': return { key: charTexture('#c68a5e', '#5c8a3c', '#d9a441'), ox: 16, oy: 28, fx: CHAR_ORIGIN[0], fy: CHAR_ORIGIN[1], frame: 'idle' };
      case 'barista': return { key: charTexture('#f0c7a0', '#2b2f45', '#5a3127'), ox: 16, oy: 28, fx: CHAR_ORIGIN[0], fy: CHAR_ORIGIN[1], frame: 'idle' };
      case 'bld': return o.m ? cityBldTex(o.v, o.w) : null;
      case 'stall': return o.m ? stallTex() : null;
      case 'ctile': return ctileTex(o.n);
      case 'chair': return chairTex();
      case 'ctab': return ctabTex(o.c || 0);
      case 'boat': return boatTex();
      case 'pot': return potTex(S.day - o.d >= POT_DAYS);
      case 'bottle': return bottleTex();
      case 'barrel': return propTex('barrel', S.home.bw <= 0 ? 0 : Math.min(4, Math.ceil(S.home.bw / 5)));
      case 'coop': return propTex('coop', Math.min(3, S.home.eggs || 0));
      case 'hive': return propTex('hive', S.home.honey > 0 ? 1 : 0);
      case 'solar': return propTex('solar', S.pw && S.pw.sol && !S.rain ? 1 : 0);
      case 'batt': { const cap = (S.home.batt || 1) * 6; return propTex('batt', Math.round(Math.min(1, (S.home.charge || 0) / cap) * 4)); }
      default: return propTex(o.k);
    }
  }
  private killImg(img: Phaser.GameObjects.Image) { this.tweens.killTweensOf(img); img.destroy(); }
  private syncObj(i: number) {
    const o = S.o[i], ref = this.texFor(o), cur = this.objs.get(i);
    const bee = this.bees.get(i);
    if (bee && (!o || o.k != 'hive' || this.se == 3)) { bee.destroy(); this.bees.delete(i); }
    const rot = this.rotors.get(i);
    if (rot && (!o || o.k != 'turbine')) { rot.destroy(); this.rotors.delete(i); }
    if (!ref) { if (cur) { this.killImg(cur); this.objs.delete(i); } return; }
    if (cur && cur.texture.key == ref.key) return;
    if (cur) this.killImg(cur);
    const x = i % W, y = (i / W) | 0;
    const img = this.add.image((x * 32 + ref.ox) * U, (y * 32 + ref.oy) * U, ref.key, ref.frame).setOrigin(ref.fx, ref.fy).setDepth((y + 1) * TS - 1);
    if (o!.k == 'cond' || (o!.k == 'chair' && o!.f < 0)) img.setFlipX(true);
    this.objs.set(i, img);
    // A little life: trees sway, ripe crops bob, bees buzz
    if (o!.k == 'tree' && o!.g >= 3 && this.se != 3) {
      this.tweens.add({ targets: img, angle: { from: -1.2, to: 1.2 }, duration: 2200 + hash(x, y) * 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: hash(y, x) * 2000 });
    } else if (o!.k == 'crop' && o!.s >= CROPS[o!.t].days) {
      this.tweens.add({ targets: img, y: img.y - 2 * U, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: hash(x, y) * 900 });
    } else if (o!.k == 'hive' && this.se != 3 && !this.bees.has(i)) {
      if (!this.anims.exists('bees')) this.anims.create({ key: 'bees', frames: this.anims.generateFrameNames('bees', { prefix: 'b', start: 0, end: 47 }), frameRate: 16, repeat: -1 });
      this.bees.set(i, this.add.sprite(x * TS, y * TS, 'bees').setOrigin(0).setDepth((y + 1) * TS).play('bees'));
    } else if (o!.k == 'turbine' && !this.rotors.has(i)) {
      this.rotors.set(i, this.add.image((x * 32 + 16) * U, (y * 32 - 26) * U, rotorTex()).setDepth((y + 1) * TS - 0.9));
    }
  }

  private drawFences() {
    const g = this.fences;
    g.clear();
    const pack = usingPack();
    const fence = (a: number, b: number, c: number, d: number) => {
      const T = 32;
      const rect = (x: number, y: number) => {
        if (pack) { g.fillStyle(0x3f2631); g.fillRect(x - 1, y - 1, 6, 9); g.fillStyle(0xeaa56c); }
        g.fillRect(x, y, 4, 7);
      };
      if (pack) { g.lineStyle(4, 0x3f2631); g.strokeRect(a * T + 1, b * T + 1, (c - a + 1) * T - 2, (d - b + 1) * T - 2); }
      g.lineStyle(2, pack ? 0xcf8254 : 0x8a6238); g.strokeRect(a * T + 1, b * T + 1, (c - a + 1) * T - 2, (d - b + 1) * T - 2);
      g.fillStyle(0x6d4a28);
      for (let x = a; x <= c + 1; x++) {
        const nx = x * T - 2 + (x == a ? 1 : x == c + 1 ? -1 : 0);
        rect(nx, b * T - 3); rect(nx, (d + 1) * T - 5);
      }
      for (let y = b + 1; y <= d; y++) { rect(a * T - 1, y * T - 3); rect((c + 1) * T - 3, y * T - 3); }
    };
    const l = land();
    fence(l.x0, l.y0, l.x1, l.y1);
    if (S.home.pen) fence(...(PENS.sheep as [number, number, number, number]));
    if (S.home.byre) fence(...(PENS.cow as [number, number, number, number]));
    if (S.home.stable) fence(...(PENS.horse as [number, number, number, number]));
    for (const d of Object.values(ND)) fence(d.hx, d.hy + 4, d.hx + 3, d.hy + 5);
  }

  /** Window glows and chimney smoke for every building. */
  private placeLights() {
    this.glows.forEach(g => g.destroy());
    this.smoke.forEach(e => e.destroy());
    this.glows = []; this.smoke = [];
    const glow = (x: number, y: number, sc: number) => this.glows.push(this.add.image(x * U, y * U, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(BIG + 1).setScale(sc).setAlpha(0));
    if (S.city) {
      // street lamps, shop windows and the café
      S.o.forEach((o, i) => {
        const x = (i % W) * 32, y = ((i / W) | 0) * 32;
        if (o && o.k == 'ctile' && o.n[0] == 'c86') glow(x + 16, y - 18, 1.3);
        if (o && o.k == 'bld' && o.m) for (let k = 0; k < o.w; k += 2) glow(x + k * 32 + 16, y + 80, 0.9);
      });
      return;
    }
    const houses: [number, number, number, boolean][] = [[HOME.x, HOME.y, S.home.lvl, S.home.lvl >= 2]];
    for (const d of Object.values(ND)) houses.push([d.hx, d.hy, d.hl, true]);
    for (const [hx, hy, lvl, win] of houses) {
      const px = hx * 32, py = hy * 32;
      const pk = usingPack();
      if (win) this.glows.push(this.add.image((px + (pk ? 48 : 45)) * U, (py + (pk ? 47 : 42)) * U, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(BIG + 1).setScale(1.1).setAlpha(0));
      if (lvl >= 3) {
        this.smoke.push(this.add.particles((px + (pk ? 47 : 49)) * U, (py + (pk ? -24 : -8)) * U, 'smoke', {
          lifespan: 3200, frequency: 420, speedY: { min: -38, max: -24 }, speedX: { min: 6, max: 18 },
          scale: { start: 0.8, end: 2.6 }, alpha: { start: 0.42, end: 0 }, tint: 0xe9e9ee
        }).setDepth(BIG - 1));
      }
    }
    const st = S.o.findIndex(o => o && o.k == 'store' && o.m);
    if (st >= 0) {
      const px = (st % W) * 32, py = ((st / W) | 0) * 32;
      this.glows.push(this.add.image((px + (usingPack() ? 48 : 44)) * U, (py + (usingPack() ? 47 : 45)) * U, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(BIG + 1).setScale(1.2).setAlpha(0));
    }
    const pd = S.pond;
    this.fireflies.clearEmitZones().addEmitZone({ type: 'random', source: new Phaser.Geom.Rectangle((pd.x - 9) * TS, (pd.y - 6) * TS, 18 * TS, 14 * TS) } as any);
  }

  /* ---------- effects ---------- */
  private makeBursts() {
    const mk = (key: string, tex: string, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) => {
      this.bursts[key] = this.add.particles(0, 0, tex, { emitting: false, ...cfg }).setDepth(BIG - 2);
    };
    mk('chips', 'chip', { speed: { min: 80, max: 220 }, angle: { min: 200, max: 340 }, gravityY: 700, lifespan: 650, rotate: { min: 0, max: 360 }, scale: { start: 1.6, end: 1 }, tint: [0xc9925a, 0x8a5a34, 0xe0b07a] });
    mk('rubble', 'chip', { speed: { min: 70, max: 200 }, angle: { min: 200, max: 340 }, gravityY: 700, lifespan: 600, rotate: { min: 0, max: 360 }, scale: { start: 1.6, end: 1 }, tint: [0x8f9299, 0xb4b7bd, 0x6d6f75] });
    mk('dirt', 'dot', { speed: { min: 40, max: 120 }, angle: { min: 200, max: 340 }, gravityY: 500, lifespan: 450, scale: { start: 2, end: 0.6 }, tint: [0x8a5f40, 0x5e3d28] });
    mk('splash', 'dot', { speed: { min: 60, max: 170 }, angle: { min: 220, max: 320 }, gravityY: 600, lifespan: 500, scale: { start: 2, end: 0.6 }, alpha: { start: 0.9, end: 0 }, tint: [0xbfe6f7, 0x5aa7cc, 0xffffff] });
    mk('wool', 'smoke', { speed: { min: 40, max: 110 }, angle: { min: 200, max: 340 }, gravityY: 120, lifespan: 900, scale: { start: 0.9, end: 0.3 }, alpha: { start: 0.95, end: 0 }, tint: 0xfffdf4 });
    mk('sparkle', 'spark', { speed: { min: 30, max: 130 }, lifespan: 750, scale: { start: 1.3, end: 0 }, rotate: { min: 0, max: 90 }, tint: [0xffe08a, 0xffffff, 0xfff3a8], blendMode: 'ADD' });
  }
  private burst(kind: string, x: number, y: number) {
    const n = ({ chips: 10, rubble: 9, dirt: 8, splash: 10, sparkle: 14, wool: 12 } as Record<string, number>)[kind] || 8;
    this.bursts[kind]?.explode(n, (x * 32 + 16) * U, (y * 32 + 16) * U);
  }
  private floatText(txt: string, x: number, y: number) {
    const t = this.add.text((x * 32 + 16) * U, (y * 32 - 6) * U, txt, {
      fontFamily: 'ui-rounded,system-ui,sans-serif', fontStyle: '700', fontSize: '24px', color: '#ffffff', stroke: '#281c10', strokeThickness: 6
    }).setOrigin(0.5, 1).setDepth(BIG + 3).setResolution(2);
    this.tweens.add({ targets: t, y: t.y - 30 * U, duration: 1300, ease: 'Cubic.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 800, duration: 500, onComplete: () => t.destroy() });
  }

  /* ---------- the train ---------- */
  private aboard = false; // player and dog hidden while on the train
  /** 'out': the train pulls in from the right, takes you, leaves left, then fades. 'in': the reverse, dropping you off. */
  private runTrain(dir: 'out' | 'in', done: () => void) {
    uiState.cine = true;
    const out = dir == 'out', stopX = (S.st!.x * 32 + 16) * U, y = ((H - 2) * 32 + 24) * U;
    const offR = (W * 32 + 120) * U, offL = -120 * U;
    const train = this.add.image(out ? offR : offL, y, trainTex()).setOrigin(0.5, 36 / 40).setDepth((H - 1) * TS - 0.5).setFlipX(!out);
    const smoke = this.add.particles(0, 0, 'smoke', {
      lifespan: 1800, frequency: 90, speedY: { min: -60, max: -40 }, speedX: { min: -10, max: 10 },
      scale: { start: 0.6, end: 2.2 }, alpha: { start: 0.55, end: 0 }, tint: 0xf2f2f6
    }).setDepth(BIG - 1);
    smoke.startFollow(train, (out ? -73 : 73) * U, -28 * U);
    const cam = this.cameras.main, finish = () => { smoke.stop(); this.time.delayedCall(1900, () => smoke.destroy()); };
    if (!out) { this.aboard = true; cam.fadeIn(450); }
    this.tweens.add({
      targets: train, x: stopX, duration: 2600, ease: 'Sine.out',
      onComplete: () => this.time.delayedCall(700, () => {
        this.aboard = out;
        this.time.delayedCall(600, () => this.tweens.add({
          targets: train, x: out ? offL : offR, duration: 2600, ease: 'Sine.in',
          onComplete: () => {
            train.destroy(); finish();
            if (out) { cam.fadeOut(450); cam.once('camerafadeoutcomplete', () => { uiState.cine = false; done(); }); }
            else { uiState.cine = false; done(); }
          }
        }));
      })
    });
  }
  /** Arriving in or leaving the city (the map itself is swapped by the game). */
  private toCity(on: boolean) {
    cityUI(on);
    if (on) { this.aboard = false; this.cameras.main.resetFX(); this.cameras.main.fadeIn(600); }
  }

  /* ---------- input ---------- */
  private onTap(p: Phaser.Input.Pointer) {
    if (!this.down || uiState.modalOpen || uiState.screenOpen || uiState.cine || !S) return;
    const moved = Math.hypot(p.x - this.down[0], p.y - this.down[1]) / dpr();
    this.down = null;
    if (moved > 14) return;
    if ((p as any).downElement && (p as any).downElement !== this.game.canvas) return;
    tapWorld(p.worldX / U, p.worldY / U);
  }
  private onKey(e: KeyboardEvent, down: boolean) {
    if (uiState.screenOpen || uiState.modalOpen || uiState.cine || uiState.paused) return;
    const k = e.key.length == 1 ? e.key.toLowerCase() : e.key;
    rt.keys[k] = down;
    if (down && (e.key == ' ' || e.key == 'e' || e.key == 'Enter')) { e.preventDefault(); useFacing(); }
    if (e.key.startsWith('Arrow')) e.preventDefault();
  }

  /* ---------- per-frame ---------- */
  update(_t: number, delta: number) {
    if (!S) return;
    const dt = Math.min(0.05, delta / 1000);
    if (!uiState.modalOpen && !uiState.screenOpen && !uiState.cine) tick(dt);
    else rt.now += dt; // keep animations alive behind menus

    if (season() != this.se) this.rebuild();
    this.animateWater(dt);
    const spin = [0.25, 2.6, 6.5][S.wind || 0];
    for (const r of this.rotors.values()) r.rotation += spin * dt;
    this.drawActors();
    this.drawTraffic(uiState.modalOpen || uiState.screenOpen ? 0 : dt);
    this.drawMarks();
    this.drawLight();
    const cam = this.cameras.main;
    cam.centerOn((P.x * 32 + 16) * U, (P.y * 32 + 16) * U);
    if ((this.hudT += dt) > 0.25) { this.hudT = 0; hud(); checkAch(); }
  }

  private animateWater(dt: number) {
    if (this.se == 3 || (this.waterT += dt) < 0.3) return;
    this.waterT = 0;
    this.waterFrame = (this.waterFrame + 1) % WATER_FRAMES;
    for (const i of this.water) this.syncGround(i);
  }

  private drawActors() {
    const now = rt.now, a = rt.act;
    const k = a ? 5 * Math.sin((a.t / 0.28) * Math.PI) : 0;
    const ox = a ? (a.x - P.x) * k : 0, oy = a ? (a.y - P.y) * k : 0;
    const moving = rt.path.length > 0;
    const fr = moving ? 'w' + (Math.floor(((now * 14) / (Math.PI * 2)) * WALK_FRAMES) % WALK_FRAMES) : 'idle';
    const riding = S.ride != null, pd = (Math.round(P.y) + 1) * TS - 0.5, rowing = !!S.rowing, seat = rt.sit ? -5 : rowing ? -3 + Math.sin(now * 2.2) * 0.8 : 0;
    const rideBob = riding && moving ? -Math.abs(Math.sin(now * 12)) * 1.6 : 0;
    this.player.setFrame(riding || rowing ? 'idle' : fr).setFlipX(P.dir < 0)
      .setPosition((P.x * 32 + 16 + ox + (rt.sit ? -P.dir * 2 : 0)) * U, (P.y * 32 + 28 + oy + seat + (riding ? (usingPack() ? -17 : -13) + rideBob : 0)) * U)
      .setDepth(pd).setVisible(!this.aboard);
    this.rideHorse.setVisible(riding);
    this.rowBoat.setVisible(rowing);
    if (rowing) this.rowBoat.setFlipX(P.dir < 0).setAngle(moving ? Math.sin(now * 7) * 2 : 0)
      .setPosition((P.x * 32 + 16) * U, (P.y * 32 + 26 + Math.sin(now * 2.2) * 0.8) * U).setDepth(pd + 0.01);
    if (riding) {
      const hf = moving ? 'w' + (Math.floor(((now * 12) / (Math.PI * 2)) * WALK_FRAMES) % WALK_FRAMES) : 'idle';
      this.rideHorse.setFrame(hf).setFlipX(P.dir < 0).setPosition((P.x * 32 + 16) * U, (P.y * 32 + 29) * U).setDepth(pd - 0.01);
    }
    this.drawFishing();
    reelUI();
    const d = S.dog;
    if (d) {
      const DR = rt.DR;
      const df = DR.moving ? 'w' + (Math.floor(((now * 16) / (Math.PI * 2)) * WALK_FRAMES) % WALK_FRAMES) : 'i' + (Math.floor(((now * 6) / (Math.PI * 2)) * 6) % 6);
      this.dog.setVisible(!this.aboard).setFrame(df).setFlipX(d.dir < 0).setPosition((d.x * 32 + 16) * U, (d.y * 32 + 29) * U).setDepth((Math.round(d.y) + 1) * TS - 0.6);
      this.dogBub.show(!!DR.bub, (d.x * 32 + 16) * U, (d.y * 32 + 4) * U, DR.bub?.t);
    }
    const se = this.se;
    this.drawGuest(now);
    S.animals.forEach((a, i) => {
      const v = this.animalViews[i];
      if (!v) return;
      const vis = S.ride !== i && !S.city;
      v.img.setVisible(vis);
      if (!vis) { v.bub.show(false); return; }
      const key = this.animalTex(a);
      if (v.img.texture.key != key) v.img.setTexture(key, 'idle');
      const mv = rt.AR[i]?.moving, rate = a.k == 'sheep' ? 9 : a.k == 'cow' ? 8 : 12;
      v.img.setFrame(mv ? 'w' + (Math.floor(((now * rate) / (Math.PI * 2)) * WALK_FRAMES + i * 2) % WALK_FRAMES) : 'idle')
        .setFlipX(a.dir < 0).setPosition((a.x * 32 + 16) * U, (a.y * 32 + ANIMAL_BOX[a.k].ay) * U).setDepth((Math.round(a.y) + 1) * TS - 0.7);
      const b = a.k == 'sheep' ? (a.wool >= 3 && se < 2 ? '✂️' : a.fed ? '' : '🌾') : (a.milk ? '🥛' : a.manure ? '💩' : a.fed ? '' : '🌾');
      v.bub.show(!!b, (a.x * 32 + 16) * U, (a.y * 32 + (a.k == 'horse' ? -10 : -2)) * U, b);
    });
    for (const n of S.npcs) {
      const v = this.npcViews.get(n.id);
      if (!v) continue;
      const vis = !n.in && !S.city, r = rt.R[n.id];
      v.img.setVisible(vis); v.label.setVisible(vis);
      if (!vis) { v.bub.show(false); continue; }
      const f = r.moving ? 'w' + (Math.floor(((now * 14) / (Math.PI * 2)) * WALK_FRAMES + n.x * 3) % WALK_FRAMES) : 'idle';
      const x = (n.x * 32 + 16) * U;
      v.img.setFrame(f).setFlipX(n.dir < 0).setPosition(x, (n.y * 32 + 28) * U).setDepth((Math.round(n.y) + 1) * TS - 0.5);
      v.label.setPosition(x, (n.y * 32 - 6) * U);
      if (r.bub) v.bub.show(true, x, (n.y * 32 - 17) * U, r.bub.t);
      else if (n.req) v.bub.show(true, x, (n.y * 32 - 17 + Math.sin(now * 4) * 2) * U, '❗');
      else v.bub.show(false);
    }
  }

  /** A friend from the farm who came into town for a coffee. */
  private drawGuest(now: number) {
    const gu = S.city ? rt.guest : null;
    if (this.guest && (!gu || gu.id != this.guest.id)) { this.guest.img.destroy(); this.guest.label.destroy(); this.guest.bub.destroy(); this.guest = undefined; }
    if (!gu || gu.st == 'travel') { if (this.guest) { this.guest.img.setVisible(false); this.guest.label.setVisible(false); this.guest.bub.show(false); } return; }
    if (!this.guest) {
      const d = ND[gu.id];
      this.guest = {
        id: gu.id,
        img: this.add.image(0, 0, charTexture(d.skin, d.shirt, d.hat), 'idle').setOrigin(CHAR_ORIGIN[0], CHAR_ORIGIN[1]),
        label: this.add.text(0, 0, d.name, {
          fontFamily: 'ui-rounded,system-ui,sans-serif', fontStyle: '700', fontSize: '18px', color: '#ffffff', stroke: '#281c10', strokeThickness: 5
        }).setOrigin(0.5, 1).setDepth(BIG + 2).setResolution(2),
        bub: new Bubble(this)
      };
    }
    const v = this.guest, seated = gu.st == 'sit', x = (gu.x * 32 + 16 + (seated ? -gu.dir * 2 : 0)) * U;
    const f = gu.moving ? 'w' + (Math.floor(((now * 14) / (Math.PI * 2)) * WALK_FRAMES) % WALK_FRAMES) : 'idle';
    v.img.setVisible(true).setFrame(f).setFlipX(gu.dir < 0).setPosition(x, (gu.y * 32 + 28 + (seated ? -5 : 0)) * U).setDepth((Math.round(gu.y) + 1) * TS - 0.5);
    v.label.setVisible(true).setPosition(x, (gu.y * 32 - 6 + (seated ? -5 : 0)) * U);
    v.bub.show(!!gu.bub, x, (gu.y * 32 - 17) * U, gu.bub?.t);
  }
  /** Cars and vans along the city road: left on the top lane, right on the bottom one. */
  private drawTraffic(dt: number) {
    if (!S.city) { this.cars.forEach(c => c.img.destroy()); this.cars = []; return; }
    if ((this.carT -= dt) <= 0) {
      this.carT = 3 + Math.random() * 5;
      const row = Math.random() < 0.5 ? 7 : 8, v = Math.random() < 0.3 ? 1 : 0, dir = row == 7 ? -1 : 1;
      const img = this.add.image((dir < 0 ? W * 32 + 40 : -40) * U, ((row + 1) * 32 - 2) * U, carTex(v).key).setOrigin(0.5, 1).setFlipX(dir > 0).setDepth((row + 1) * TS - 0.8);
      this.cars.push({ img, v: dir * (70 + Math.random() * 40), row });
    }
    this.cars = this.cars.filter(c => {
      c.img.x += c.v * dt * U;
      if (c.img.x < -60 * U || c.img.x > (W * 32 + 60) * U) { c.img.destroy(); return false; }
      return true;
    });
  }

  /** Rod, line, float and ripples while fishing. */
  private drawFishing() {
    const g = this.fishG, f = rt.fishing, now = rt.now;
    g.clear();
    if (S.rowing && !f) {
      // oars: sweep while rowing, rest in the water otherwise
      const a = rt.path.length ? Math.sin(now * 7) : 0, cx = P.x * 32 + 16, cy = P.y * 32 + 22;
      for (const side of [-1, 1]) {
        const sx = cx + side * 8, ex = cx + side * (25 + a * 3), ey = cy + 8 - a * 3;
        g.lineStyle(3.4, 0x3f2631); g.lineBetween(sx, cy, ex, ey);
        g.lineStyle(1.6, 0xcf8254); g.lineBetween(sx, cy, ex, ey);
        g.fillStyle(0x3f2631); g.fillRect(ex - 3, ey - 1, 6, 4); g.fillStyle(0xcf8254); g.fillRect(ex - 2, ey, 4, 2);
      }
    }
    if (!f) { this.fishBub.show(false); return; }
    const bx = f.x * 32 + 16, by = f.y * 32 + 16 + (f.ph ? Math.sin(now * 30) * 2.5 : Math.sin(now * 2.5) * 1.2);
    const hx = P.x * 32 + 16 + (P.dir || 1) * 7, hy = P.y * 32 + 8, tx = hx + (bx - hx) * 0.25, ty = hy - 16;
    g.lineStyle(2.2, 0x6d4a28); g.lineBetween(hx, hy, tx, ty);
    const line = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(tx, ty), new Phaser.Math.Vector2((tx + bx) / 2, ty + 6), new Phaser.Math.Vector2(bx, by));
    g.lineStyle(1, 0xffffff, 0.8); g.strokePoints(line.getPoints(14));
    g.lineStyle(1, 0xffffff, 0.6); g.strokeEllipse(bx, by + 2, (6 + (f.ph ? Math.abs(Math.sin(now * 12)) * 5 : 1)) * 2, 5);
    g.fillStyle(0xffffff); g.fillCircle(bx, by, 3.2);
    g.fillStyle(0xd0503f); g.slice(bx, by, 3.2, Math.PI, 0, false); g.fillPath();
    this.fishBub.show(!!f.ph, bx * U, (by - 6) * U, '❗');
  }

  private drawMarks() {
    const g = this.marks, now = rt.now, T = 32;
    g.clear();
    if (S.hoe && this.se != 3) {
      const l = land();
      g.fillStyle(0xffffff, 0.16);
      for (let y = l.y0; y <= l.y1; y++) for (let x = l.x0; x <= l.x1; x++) if (S.g[I(x, y)] == 0 && !S.o[I(x, y)]) g.fillRoundedRect(x * T + 3, y * T + 3, T - 6, T - 6, 5);
    }
    g.lineStyle(2, 0xffffff, 0.85);
    for (const q of rt.Q) if (q.x != null) g.strokeCircle(q.x * T + 16, q.y! * T + 16, 11 + Math.sin(now * 6) * 1.5);
    if (rt.path.length && !rt.Q.length) { const e = rt.path[rt.path.length - 1]; g.strokeCircle(e[0] * T + 16, e[1] * T + 18, 5); }
  }

  /** Time-of-day colour grade, window glows and the lantern around the player. */
  private drawLight() {
    const hr = S.min / 60;
    const a = hr >= 18 ? Math.min(0.58, ((hr - 18) / 4) * 0.58) : hr < 7 ? Math.min(0.58, (7 - hr) * 0.22) : 0;
    this.light = a;
    let r = 1, g = 1, b = 1;
    const gold = Math.max(0, 1 - Math.abs(hr - 18) / 1.6); // warm light around sunset
    g *= 1 - 0.08 * gold; b *= 1 - 0.2 * gold;
    const n = a / 0.58; // deep blue night
    r *= 1 - n * 0.6; g *= 1 - n * 0.55; b *= 1 - n * 0.32;
    if (S.rain) { r *= 0.84; g *= 0.86; b *= 0.92; }
    this.night.setFillStyle(Phaser.Display.Color.GetColor(r * 255, g * 255, b * 255));
    const glow = Math.min(1, Math.max(0, (a - 0.08) * 2.4));
    const flick = 0.92 + Math.sin(rt.now * 7) * 0.04 + Math.sin(rt.now * 13) * 0.03;
    for (const gl of this.glows) gl.setAlpha(glow * flick);
    this.lamp.setAlpha(glow * 0.55).setPosition(this.player.x, this.player.y - 14 * U);
    const ff = this.se == 1 && a > 0.2 && !S.rain && !S.city;
    if (ff && !this.fireflies.emitting) this.fireflies.start(); else if (!ff && this.fireflies.emitting) this.fireflies.stop();
  }
}
