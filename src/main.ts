import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WorldScene } from './scenes/WorldScene';
import { FxScene } from './scenes/FxScene';
import { CityScene } from './scenes/CityScene';

import { dpr } from './util';
import * as G from './game';

// The canvas renders at the device's real pixel density so the art stays sharp on phones and retina screens.

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  backgroundColor: '#2b3a2b',
  antialias: true,
  scale: {
    mode: Phaser.Scale.NONE,
    width: Math.round(innerWidth * dpr()),
    height: Math.round(innerHeight * dpr()),
    zoom: 1 / dpr()
  },
  scene: [BootScene, WorldScene, FxScene, CityScene]
});

addEventListener('resize', () => {
  game.scale.resize(Math.round(innerWidth * dpr()), Math.round(innerHeight * dpr()));
  game.scale.setZoom(1 / dpr());
});

// Handy for debugging in the browser console during `npm run dev`.
if (import.meta.env.DEV) Object.assign(window, { game, G });
