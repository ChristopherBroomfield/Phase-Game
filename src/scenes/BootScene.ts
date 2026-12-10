import Phaser from 'phaser';
import { initArt, buildGroundTileset, buildFxTextures, wantPack, setPack } from '../art/art';

/** Loads the art pack (if chosen), generates the shared textures, then starts the world and effects layer. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    // Kenney's Tiny Farm (CC0). If it fails to load, the game falls back to the drawn style.
    if (wantPack()) this.load.image('tinyfarm', 'assets/tiny-farm/tilemap_packed.png');
  }
  create() {
    initArt(this);
    setPack(this.textures.exists('tinyfarm') ? (this.textures.get('tinyfarm').getSourceImage() as HTMLImageElement) : null);
    buildGroundTileset();
    buildFxTextures();
    this.scene.start('World');
    this.scene.launch('Fx');
  }
}
