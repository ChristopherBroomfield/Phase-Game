import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';

const game = new Phaser.Game({
  type: Phaser.WEBGL, // Phaser 4's new features (filters etc.) are WebGL-only
  parent: 'game',
  backgroundColor: '#0b0d14',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  },
  scene: [BootScene, GameScene, UIScene]
});

// Handy for debugging in the browser console during `npm run dev` (e.g. game.scene.getScene('Game')).
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
