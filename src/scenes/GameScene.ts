import Phaser from 'phaser';
import { TILE, T, SOLID_TILES } from '../config';

const MAP_W = 60;
const MAP_H = 40;
const SPEED = 140;
const GEM_COUNT = 12;

type Dir = 'down' | 'left' | 'right' | 'up';

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private facing: Dir = 'down';
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('Game');
  }

  create() {
    const data = this.generateMap();

    // --- Tilemap ---
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0)!;
    const ground = map.createLayer(0, tileset, 0, 0)!;
    ground.setCollision(SOLID_TILES);

    // --- Player ---
    const spawn = { x: 6 * TILE + TILE / 2, y: 20 * TILE + TILE / 2 };
    this.player = this.physics.add.sprite(spawn.x, spawn.y, 'player', 'down-0');
    this.player.setDepth(10);
    // Collide using only the feet so the head can overlap walls above — feels better in top-down games.
    this.player.body!.setSize(14, 8).setOffset(5, 23);
    this.physics.add.collider(this.player, ground);
    this.createAnimations();

    // --- Gems ---
    // The glow is baked into the texture (see BootScene) because a live glow filter is
    // expensive on machines without a decent GPU. See README for the filter version.
    const gems = this.physics.add.staticGroup();
    const rng = new Phaser.Math.RandomDataGenerator(['gems']);
    let placed = 0;
    while (placed < GEM_COUNT) {
      const tx = rng.between(2, MAP_W - 3);
      const ty = rng.between(2, MAP_H - 3);
      if (SOLID_TILES.includes(data[ty][tx]) || Math.abs(tx - 6) + Math.abs(ty - 20) < 5) continue;
      const gem = gems.create(tx * TILE + TILE / 2, ty * TILE + TILE / 2, 'gem') as Phaser.Physics.Arcade.Sprite;
      gem.setDepth(5).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: gem, y: gem.y - 4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: placed * 70 });
      placed++;
    }
    this.physics.add.overlap(this.player, gems, (_p, g) => this.collect(g as Phaser.Physics.Arcade.Sprite));

    // --- Particles for pickups ---
    this.sparks = this.add.particles(0, 0, 'spark', {
      speed: { min: 40, max: 140 },
      lifespan: 500,
      scale: { start: 1.2, end: 0 },
      tint: [0x4fe3ff, 0xffffff, 0xc8f8ff],
      blendMode: 'ADD',
      emitting: false
    }).setDepth(20);

    // --- Camera ---
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setZoom(2);
    cam.setRoundPixels(true);
    cam.filters.external.addVignette(0.5, 0.5, 0.9, 0.35); // subtle screen-edge darkening
    cam.fadeIn(600);

    // --- Input ---
    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.wasd = kb.addKeys('W,A,S,D') as typeof this.wasd;

    // --- UI ---
    this.registry.set('score', 0);
    this.registry.set('total', GEM_COUNT);
    this.scene.launch('UI');
  }

  update() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let vx = 0, vy = 0;

    if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;

    // Touch / mouse: hold to walk towards the pointer
    const p = this.input.activePointer;
    if (p.isDown && vx === 0 && vy === 0) {
      const world = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const dx = world.x - this.player.x, dy = world.y - this.player.y;
      if (Math.hypot(dx, dy) > 6) { vx = dx; vy = dy; }
    }

    const v = new Phaser.Math.Vector2(vx, vy);
    if (v.lengthSq() > 0) v.normalize().scale(SPEED);
    body.setVelocity(v.x, v.y);

    if (v.lengthSq() > 0) {
      this.facing = Math.abs(v.x) > Math.abs(v.y) ? (v.x < 0 ? 'left' : 'right') : (v.y < 0 ? 'up' : 'down');
      this.player.anims.play(`walk-${this.facing}`, true);
    } else {
      this.player.anims.stop();
      this.player.setFrame(`${this.facing}-0`);
    }
  }

  private collect(gem: Phaser.Physics.Arcade.Sprite) {
    if (!gem.active) return;
    this.sparks.explode(18, gem.x, gem.y);
    this.cameras.main.shake(80, 0.002);
    gem.destroy();
    const score = this.registry.get('score') + 1;
    this.registry.set('score', score);
  }

  private createAnimations() {
    for (const dir of ['down', 'left', 'right', 'up'] as Dir[]) {
      this.anims.create({
        key: `walk-${dir}`,
        frames: [1, 0, 2, 0].map(f => ({ key: 'player', frame: `${dir}-${f}` })),
        frameRate: 8,
        repeat: -1
      });
    }
  }

  /** Builds a simple seeded overworld: border walls, a river with bridges, a road, trees and a ruin. */
  private generateMap(): number[][] {
    const rng = new Phaser.Math.RandomDataGenerator(['overworld']);
    const map: number[][] = [];

    for (let y = 0; y < MAP_H; y++) {
      const row: number[] = [];
      for (let x = 0; x < MAP_W; x++) {
        const edge = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
        row.push(edge ? T.WALL : rng.frac() < 0.15 ? T.GRASS_ALT : T.GRASS);
      }
      map.push(row);
    }

    // Meandering river
    let rx = 32;
    for (let y = 1; y < MAP_H - 1; y++) {
      rx = Phaser.Math.Clamp(rx + rng.between(-1, 1), 28, 36);
      map[y][rx] = T.WATER;
      map[y][rx + 1] = T.WATER;
    }

    // East–west road with bridges over the river
    for (let x = 1; x < MAP_W - 1; x++) {
      map[20][x] = T.PATH;
      map[21][x] = T.PATH;
    }
    // North–south road on the east bank, with its own bridge row
    for (let y = 5; y < MAP_H - 1; y++) map[y][46] = T.PATH;
    for (let x = 20; x < 46; x++) map[8][x] = T.PATH;

    // Ruined stone enclosure (north-west), with a gap for a doorway
    for (let x = 6; x <= 16; x++) { map[4][x] = T.WALL; map[12][x] = T.WALL; }
    for (let y = 4; y <= 12; y++) { map[y][6] = T.WALL; map[y][16] = T.WALL; }
    map[12][10] = map[12][11] = T.PATH;
    map[7][16] = T.GRASS; // a broken section

    // Trees on plain grass, keeping the spawn area clear
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        const nearSpawn = Math.abs(x - 6) < 4 && Math.abs(y - 20) < 4;
        if (!nearSpawn && (map[y][x] === T.GRASS || map[y][x] === T.GRASS_ALT) && rng.frac() < 0.1) {
          map[y][x] = T.TREE;
        }
      }
    }
    return map;
  }
}
