# Phaser 4 Starter

A top-down adventure starter built with **Phaser 4**, **TypeScript** and **Vite**.
Walk around a generated overworld and collect the glowing gems.

![Gameplay](docs/gameplay.png)

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Controls

- Arrow keys or WASD to move
- Hold the mouse button (or your finger) to walk towards the pointer

## Project layout

| File | What it does |
|---|---|
| `src/main.ts` | Game config: WebGL, resize-to-window, arcade physics, scene list |
| `src/config.ts` | Tile size and tile index constants |
| `src/scenes/BootScene.ts` | Generates all placeholder art in code (tiles, player, gem, sparks) |
| `src/scenes/GameScene.ts` | Map generation, player movement and animation, gems, camera, vignette |
| `src/scenes/UIScene.ts` | HUD overlay (gem counter and win message) |

## Deploying to GitHub Pages

Every push to `main` builds the game and publishes it with `.github/workflows/deploy.yml`.
You only need to turn it on once: **Settings → Pages → Source: GitHub Actions**.

## Swapping in real art

All art is currently drawn in code, so there are no asset files. To use real sprites:

1. Put images in `public/assets/` (for example a [Kenney](https://kenney.nl/assets) pack).
2. Load them in a `preload()` method, e.g. `this.load.spritesheet('player', 'assets/hero.png', { frameWidth: 32, frameHeight: 32 })`.
3. Remove the matching `make…()` call in `BootScene`.

To design maps visually, use [Tiled](https://www.mapeditor.org/), export to JSON, and load it with `this.load.tilemapTiledJSON(...)`.

## Phaser 4 filters, and a note on performance

The camera uses a Phaser 4 **vignette filter** (`cam.filters.external.addVignette(...)` in `GameScene`).
Filters can be added to any game object or camera: glow, blur, bloom-style effects, colour matrix, pixelate and more.

Some filters are expensive. A **glow filter on every gem** dropped the frame rate to well under 1 fps
on a machine without a GPU (software rendering, as you'd get on many VDI/AVD sessions). That's why
the gem glow is baked into the texture instead. If you try live filters:

- prefer one filter on a camera or a `Layer` over one filter per sprite
- lower the `quality` and `distance` arguments of `addGlow`
- test on the weakest machine you care about
