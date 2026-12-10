import Phaser from 'phaser';
import { initArt, buildGroundTileset, buildFxTextures } from '../art/art';

/** Generates the shared textures, then starts the world and the screen-space effects layer. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    initArt(this);
    buildGroundTileset();
    buildFxTextures();
    this.scene.start('World');
    this.scene.launch('Fx');
  }
}
