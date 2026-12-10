import Phaser from 'phaser';
import { S, hooks, season } from '../game';
import { dpr } from '../util';

/**
 * Screen-space effects drawn over the world: rain, snow, drifting petals and leaves,
 * and the fade to black when you sleep.
 */
export class FxScene extends Phaser.Scene {
  private rain!: Phaser.GameObjects.Particles.ParticleEmitter;
  private snow!: Phaser.GameObjects.Particles.ParticleEmitter;
  private leaves!: Phaser.GameObjects.Particles.ParticleEmitter;
  private petals!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fade!: Phaser.GameObjects.Rectangle;
  private fadeA = 0;

  constructor() { super('Fx'); }

  create() {
    const k = dpr();
    this.rain = this.add.particles(0, 0, 'rain', {
      speedY: { min: 900 * k, max: 1250 * k }, speedX: -160 * k, rotate: 8, lifespan: 1400,
      scale: { min: 0.8 * k, max: 1.3 * k }, alpha: { min: 0.35, max: 0.75 }, frequency: 12, quantity: 2, emitting: false
    });
    this.snow = this.add.particles(0, 0, 'flake', {
      speedY: { min: 40 * k, max: 95 * k }, speedX: { min: -25 * k, max: 25 * k }, lifespan: 16000,
      scale: { min: 0.6 * k, max: 1.3 * k }, alpha: { min: 0.6, max: 0.95 }, frequency: 45, emitting: false
    });
    this.leaves = this.add.particles(0, 0, 'leaf', {
      speedY: { min: 45 * k, max: 85 * k }, speedX: { min: 30 * k, max: 80 * k }, lifespan: 14000,
      rotate: { start: 0, end: 720 }, scale: { min: 1.2 * k, max: 1.8 * k }, tint: [0xd2872c, 0xb5552d, 0xe8a33c, 0xc9a23a], frequency: 420, emitting: false
    });
    this.petals = this.add.particles(0, 0, 'petal', {
      speedY: { min: 30 * k, max: 60 * k }, speedX: { min: 20 * k, max: 60 * k }, lifespan: 16000,
      rotate: { start: 0, end: 540 }, scale: { min: 1.2 * k, max: 1.7 * k }, tint: [0xf4c1d8, 0xffffff, 0xf8dbe6], alpha: 0.85, frequency: 900, emitting: false
    });
    this.fade = this.add.rectangle(0, 0, 10, 10, 0x0f0c19).setOrigin(0).setAlpha(0);
    hooks.dayFade = () => {
      this.fadeA = 1;
      for (const e of [this.rain, this.snow, this.leaves, this.petals]) e.killAll(); // new day, new weather
    };
    this.scale.on('resize', () => this.layout());
    this.layout();
  }

  private layout() {
    const w = this.scale.width, h = this.scale.height;
    this.cameras.main.setSize(w, h);
    const top = new Phaser.Geom.Rectangle(-w * 0.2, -40, w * 1.4, 10);
    for (const e of [this.rain, this.snow, this.leaves, this.petals]) e.clearEmitZones().addEmitZone({ type: 'random', source: top } as any);
    this.fade.setSize(w, h);
  }

  update(_t: number, delta: number) {
    if (!S) return;
    const se = season(), wide = this.scale.width / (1000 * dpr());
    const want = {
      rain: S.rain && se != 3,
      snow: S.rain && se == 3,
      leaves: se == 2 && !S.rain,
      petals: se == 0 && !S.rain
    };
    const set = (e: Phaser.GameObjects.Particles.ParticleEmitter, on: boolean) => {
      if (on && !e.emitting) e.start(); else if (!on && e.emitting) e.stop();
    };
    set(this.rain, want.rain); set(this.snow, want.snow); set(this.leaves, want.leaves); set(this.petals, want.petals);
    this.rain.quantity = Math.max(1, Math.round(2 * wide)) as any;
    if (this.fadeA > 0) this.fadeA = Math.max(0, this.fadeA - (delta / 1000) * 1.2);
    this.fade.setAlpha(Math.min(1, this.fadeA));
  }
}
