# Old saves get new areas by widening their map

When a stage adds a new area, older saves are given it by growing their map rather than by asking players to start again. The bay (stage 6) adds 12 columns to the right-hand edge of the map. Anything on the old map that would collide, such as neighbours' crop plots, is moved along. The same rule applies to the station and the general store, which are placed into maps made before they existed.

## Considered Options

- **Only new games get the new area**: simpler, but players would lose the feature or their farm.
- **Regenerate the whole map**: would wipe crops, builds and paths the player made.

## Consequences

Map sizes vary between saves made at different times, so code must read the map's width and height rather than assume them.
