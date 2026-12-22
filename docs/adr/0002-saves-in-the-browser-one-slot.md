# Saves live in the browser, in one slot

The whole game state is saved as one JSON object in the browser's local storage, under the key `cosy-smallholding-phaser-v1`. There is one save per browser; **New game** replaces it. This follows from having no server (ADR 0001) and keeps the game free of accounts.

## Consequences

- A save doesn't follow the player between devices or browsers, and clearing site data deletes it.
- Every new feature must load older saves. New fields are optional and filled in when the save loads, and new areas are added to old maps (ADR 0005). Renaming a saved field or changing the key would lose players' progress.
