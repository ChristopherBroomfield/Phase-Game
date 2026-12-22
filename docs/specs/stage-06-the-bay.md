# Stage 6: The bay

## Summary

The **Bay**: salt water off the right of the map with a beach and a jetty. The player rows out to fish for sea fish, sets crab and lobster pots, and finds messages in bottles on the sand.

## What the player can do

- Tap the boat at the jetty to board. Tap open water to row there; tap the shore to land.
- With 🎣 Fish on, catch sea fish from the boat.
- Buy a **Crab pot** or **Lobster pot** at the general store, drop it over the side from the boat (**🦀 Pots**), and **Haul** it two days later when its flag shows.
- Pick up a **Message in a bottle** from the beach, read the smudged note and **throw it back**.

## Rules and numbers

- Pots cost 🪙10 (crab) and 🪙18 (lobster). A pot can be hauled 2 days after it's set, and comes back to the bag.
- Crab pot: 55% crab (35% of those bring 2), 15% 1–2 seaweed, otherwise empty.
- Lobster pot: 35% lobster, 25% crab, otherwise empty.
- Sea fishing uses the pond's bite timing (squid 0.85 seconds, octopus 0.7). Odds per bite: mackerel 41%, prawns 17%, sea bass 17%, seaweed 11%, squid 10%, octopus 3%.
- One bottle at a time washes up on the sand: always one when the bay first appears, then a 40% chance each morning when none is waiting.
- The bay never freezes. At night, or on fainting, the boat goes back to the jetty.

## What's saved

The bay's position on the map, pots set (kind and day), whether the player is rowing, and how many bottles have been thrown back. Sea catches go into the Fish book.

## How old saves are handled

Older maps grow 12 columns to the right, and neighbours' crop plots in the way are moved along (ADR 0005).

## Art

The rowing boat, pot floats, bottles, jetty and beach are hand-made pixel art (ADR 0003). The sand gets a light frost in winter but stays sandy.

## Tests

`lake.cjs`.

## Known gaps

- The code and the test still call the bay "lake" (`S.lake`, `ensureLake`, `lake.cjs`). They're kept so saves load; only on-screen words changed.
