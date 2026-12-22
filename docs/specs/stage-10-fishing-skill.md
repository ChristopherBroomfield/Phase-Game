# Stage 10: Fishing skill (agreed, not yet built)

## Summary

**Reeling** replaces the single tap when a fish bites: a timing game where the **Player** strikes as a sweeping marker crosses a target. Rarer fish fight harder. There is no fishing level.

## What the player can do

- Cast as now, at the **Pond** with the rod or from the boat on the **Bay**.
- When a fish bites, a bar appears just above the bottom buttons with a green target and a marker sweeping back and forth.
- **Strike** with a tap anywhere on the screen, or Space, when the marker is on the target.
- Land the fish with enough hits; three misses and it gets away. The fish's name stays hidden until it's landed.

## Rules and numbers

| Fish | Hits to land | Marker | Target |
|---|---|---|---|
| Junk (old boot, seaweed) | 1 | Very slow | Very wide |
| Common (perch, mackerel) | 2 | Slow | Wide |
| Uncommon (crayfish, trout, prawns, sea bass) | 3 | Medium | Medium |
| Rare (pike, squid) | 4 | Quick | Narrow |
| Very rare (golden carp, octopus) | 5 | Fast | Very narrow |

- A miss lets the fish pull back one step; the third miss loses it.
- A common fish takes about 3–5 seconds to land, the rarest about 10–15.
- Difficulty changes the marker and target, not the hits: Easy is wider and slower, Hard narrower and faster.
- Losing a fish costs only that fish. The 2 Energy for the cast is spent either way. No lines snap or rods break.
- The world keeps running while reeling, but pausing (stage 8) freezes the bar too.
- Bite timing and the odds of each fish stay as in stages 3 and 6. Pots aren't reeled.
- A new secret trophy, **Clean catch**: land a golden carp or an octopus without a single miss. It brings the total to 21. Existing saves can't qualify until they land one.
- Fisher neighbours get a couple of new chat lines with reeling tips.

## Considered and dropped

- **A fishing level** (from the roadmap) that sped up bites and improved rare odds: dropped when the stage was grilled. It could return as a later stage.
- **A zone bar** (hold to keep a zone on a darting fish) and **a tension meter**: the timing game was chosen instead.

## What's saved

Nothing new beyond the trophy. A fight in progress isn't saved; reloading mid-fight loses that fish.

## Tests

To be added: a reeling test (hits, misses, getaway, junk, difficulty, pause freezing the bar, Clean catch). The tests that fish now (`animals-riding-fishing.cjs`, `lake.cjs`) will be updated for reeling.
