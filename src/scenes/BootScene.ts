import Phaser from 'phaser';
import { TILE } from '../config';

/**
 * Generates all placeholder art in code, so the starter runs with zero asset files.
 * Swap these for real sprite sheets later with this.load.spritesheet(...) in preload().
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.makeTileset();
    this.makePlayer();
    this.makeGem();
    this.makeSpark();
    this.scene.start('Game');
  }

  private canvas(key: string, w: number, h: number) {
    const tex = this.textures.createCanvas(key, w, h)!;
    return { tex, ctx: tex.getContext() };
  }

  private makeTileset() {
    const count = 6;
    const { tex, ctx } = this.canvas('tiles', TILE * count, TILE);
    const rng = new Phaser.Math.RandomDataGenerator(['tiles']);

    const speckle = (ox: number, base: string, dots: string[], n: number) => {
      ctx.fillStyle = base;
      ctx.fillRect(ox, 0, TILE, TILE);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = rng.pick(dots);
        ctx.fillRect(ox + rng.between(0, TILE - 2), rng.between(0, TILE - 2), 2, 2);
      }
    };

    // 0 grass, 1 grass with flowers
    speckle(0, '#3f7a3a', ['#4b8a44', '#356b31', '#5a9a4f'], 40);
    speckle(TILE, '#3f7a3a', ['#4b8a44', '#356b31'], 30);
    for (const [x, y, c] of [[8, 9, '#f2d14b'], [22, 20, '#e8e8f0'], [14, 25, '#d9608a']] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(TILE + x, y, 3, 3);
    }

    // 2 path
    speckle(TILE * 2, '#a98a5c', ['#b89a6a', '#977a4f', '#8c6f47'], 50);

    // 3 water
    ctx.fillStyle = '#2b5f9e';
    ctx.fillRect(TILE * 3, 0, TILE, TILE);
    ctx.fillStyle = '#3d78bd';
    for (let y = 4; y < TILE; y += 9) ctx.fillRect(TILE * 3 + ((y * 7) % 14), y, 12, 2);

    // 4 stone wall
    const wx = TILE * 4;
    ctx.fillStyle = '#5b5f6b';
    ctx.fillRect(wx, 0, TILE, TILE);
    ctx.fillStyle = '#3c3f48';
    for (let row = 0; row < 4; row++) {
      ctx.fillRect(wx, row * 8 + 7, TILE, 1);
      const off = row % 2 === 0 ? 0 : 8;
      for (let x = off; x < TILE; x += 16) ctx.fillRect(wx + x, row * 8, 1, 8);
    }
    ctx.fillStyle = '#737885';
    ctx.fillRect(wx, 0, TILE, 2);

    // 5 tree on grass
    const tx = TILE * 5;
    speckle(tx, '#3f7a3a', ['#356b31'], 15);
    ctx.fillStyle = '#5a3b22';
    ctx.fillRect(tx + 13, 20, 6, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(tx + 16, 28, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    for (const [r, c, dy] of [[12, '#1f5a2a', 0], [9, '#2e7a37', -2], [5, '#46a04f', -5]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(tx + 16, 14 + dy, r, 0, Math.PI * 2); ctx.fill();
    }

    tex.refresh();
  }

  /** 4 directions (down, left, right, up) x 3 walk frames, 24x32 each. */
  private makePlayer() {
    const W = 24, H = 32;
    const { tex, ctx } = this.canvas('player', W * 3, H * 4);
    const dirs = ['down', 'left', 'right', 'up'] as const;

    dirs.forEach((dir, row) => {
      for (let f = 0; f < 3; f++) {
        const ox = f * W, oy = row * H;
        const step = f === 0 ? 0 : f === 1 ? 2 : -2; // leg swing
        const bob = f === 0 ? 0 : 1;

        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(ox + 12, oy + 30, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        // legs
        ctx.fillStyle = '#2a2f45';
        ctx.fillRect(ox + 8, oy + 22 + Math.max(0, step), 3, 7 - Math.max(0, step));
        ctx.fillRect(ox + 13, oy + 22 + Math.max(0, -step), 3, 7 - Math.max(0, -step));
        // cloak / body
        ctx.fillStyle = '#7a2e3b';
        ctx.fillRect(ox + 6, oy + 12 - bob, 12, 11);
        ctx.fillStyle = '#c9a34a'; // belt
        ctx.fillRect(ox + 6, oy + 19 - bob, 12, 2);
        // head
        ctx.fillStyle = '#f0c8a0';
        ctx.fillRect(ox + 7, oy + 3 - bob, 10, 9);
        // hair / hood
        ctx.fillStyle = '#4a2c1a';
        if (dir === 'up') ctx.fillRect(ox + 7, oy + 3 - bob, 10, 9);
        else ctx.fillRect(ox + 7, oy + 2 - bob, 10, 3);
        // eyes
        ctx.fillStyle = '#1b1b25';
        if (dir === 'down') { ctx.fillRect(ox + 9, oy + 7 - bob, 2, 2); ctx.fillRect(ox + 13, oy + 7 - bob, 2, 2); }
        if (dir === 'left') ctx.fillRect(ox + 8, oy + 7 - bob, 2, 2);
        if (dir === 'right') ctx.fillRect(ox + 14, oy + 7 - bob, 2, 2);

        tex.add(`${dir}-${f}`, 0, ox, oy, W, H);
      }
    });
    tex.refresh();
  }

  /** 32x32 gem with a soft glow baked in via canvas shadowBlur (no runtime cost). */
  private makeGem() {
    const { tex, ctx } = this.canvas('gem', 32, 32);
    const gem = (fill: string, pts: number[][]) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + 8, y + 8) : ctx.moveTo(x + 8, y + 8)));
      ctx.closePath();
      ctx.fill();
    };
    const outline = [[8, 0], [16, 6], [8, 16], [0, 6]];
    ctx.shadowColor = '#4fe3ff';
    ctx.shadowBlur = 8;
    gem('#4fe3ff', outline);
    gem('#4fe3ff', outline); // second pass strengthens the glow
    ctx.shadowBlur = 0;
    gem('#c8f8ff', [[8, 1], [12, 6], [4, 6]]);
    gem('#1e9fc4', [[8, 15], [15, 7], [8, 7]]);
    tex.refresh();
  }

  private makeSpark() {
    const { tex, ctx } = this.canvas('spark', 8, 8);
    const g = ctx.createRadialGradient(4, 4, 0, 4, 4, 4);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 8);
    tex.refresh();
  }
}
