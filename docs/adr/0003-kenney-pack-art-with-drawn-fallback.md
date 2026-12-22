# Kenney pack art, with hand-made gaps and a drawn style

The default look uses Kenney's CC0 Tiny packs (Tiny Farm first, then Tiny Town, Tiny Battle and Tiny City to fill gaps). Pieces no pack has, such as the horse, wind turbine, train, café furniture and boat, are hand-made pixel sprites in the same style. The original code-drawn art is kept as a second style the player can switch to from the Bag, and it is used automatically if the pack art fails to load. Every texture comes from a generator in `src/art/art.ts`, baked at twice the size for sharp screens.

## Considered Options

- **Code-drawn art only**: no licensing to track, but it looked rougher than the packs.
- **One art pack for everything**: no single pack covers the game, so gaps had to be filled either way.

## Consequences

Each new object needs art in both styles. Issue #1 lists the hand-made pieces still waiting for pack art.
