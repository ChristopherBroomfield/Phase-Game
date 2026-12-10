import Phaser from 'phaser';
import { initArt, buildGroundTileset, buildFxTextures, wantPack, setPack, setSheet } from '../art/art';

/** Loads the art pack (if chosen), generates the shared textures, then starts the world and effects layer. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    // Kenney's Tiny Farm (CC0). If it fails to load, the game falls back to the drawn style.
    // Tiny Town, Tiny Battle and Tiny City (also CC0) fill gaps: hive, well, outhouse, pond banks, solar panel.
    if (wantPack()) {
      this.load.image('tinyfarm', 'assets/tiny-farm/tilemap_packed.png');
      this.load.image('tinybattle', 'assets/tiny-battle/tilemap_packed.png');
    }
    // Always loaded: the station and the city screen use them in both styles.
    this.load.image('tinytown', 'assets/tiny-town/tilemap_packed.png');
    this.load.image('tinycity', 'assets/tiny-city/tilemap_packed.png');
  }
  create() {
    initArt(this);
    const img = (k: string) => (this.textures.exists(k) ? (this.textures.get(k).getSourceImage() as HTMLImageElement) : null);
    setPack(img('tinyfarm'));
    setSheet('t', img('tinytown'), 12);
    setSheet('b', img('tinybattle'), 18);
    setSheet('c', img('tinycity'), 12);
    buildGroundTileset();
    buildFxTextures();
    this.scene.start('World');
    this.scene.launch('Fx');
  }
}
