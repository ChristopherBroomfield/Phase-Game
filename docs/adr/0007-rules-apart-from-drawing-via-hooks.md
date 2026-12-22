# Game rules are kept apart from drawing, joined by hooks

`src/game.ts` holds the state and rules and never touches Phaser or the page. It tells the rest of the game what happened through a small set of `hooks` (show a message, a tile changed, the world changed, play a burst, open a menu, run the train, switch to the city, pause). `src/scenes/WorldScene.ts` and `src/ui.ts` fill those hooks in. This keeps the rules readable and testable from the browser console (the dev build exposes them as `window.G`), and lets the drawing change without touching the rules.

## Consequences

New features should add a hook rather than import Phaser or touch the page from `game.ts`.
