# Stage 9: Trophies

## Summary

Twenty-one **Trophies** mark milestones across the game (twenty from this stage, plus Clean catch from stage 10). Each is earned once per save (ADR 0006).

## What the player can do

- See a "🏆 Trophy: …" message and a sparkle when one is earned.
- Open **🎒 Bag → 🏆 Trophies** to see the total earned, every trophy with what counts, progress bars where there's a count, and the day each was earned.

## Rules and numbers

| Trophy | What counts | Secret |
|---|---|---|
| First harvest | Harvest any crop | |
| Green fingers | Harvest 100 crops | |
| Full larder | Harvest potatoes, carrots and wheat | |
| Dry at last | Reach Home level 2 (Patched shack) | |
| Cosy cottage | Reach Home level 4 | |
| Head chef | Make every recipe once | |
| Full paddock | Keep sheep, a cow and a horse | |
| Saddle up | Ride the horse | |
| Best friends | A neighbour at friendship 10 | |
| Helping hand | Finish 5 neighbour requests | |
| Coffee round | Coffee with every neighbour | |
| First bite | Catch any fish | |
| Golden carp | Catch a golden carp | |
| Every fish in the book | Every pond and sea fish, a crab and a lobster | |
| Clean catch | Land a golden carp or an octopus without a single miss (stage 10) | Yes |
| Fine dining | Haul a lobster | Yes |
| Message in a bottle | Throw 10 bottles back | |
| Eight arms | Catch an octopus | Yes |
| Day tripper | Take the train to the city | |
| Last orders | Get sent home on the 22:00 last train | Yes |
| Off grid | Own a solar panel and a wind turbine | |

- Secret trophies show as 🔒 ??? until earned.
- An earned trophy stays earned, even if fish are added to the book later.
- No rewards beyond the trophy itself, and no sound.

## What's saved

The trophies earned and the day of each. A small set of counts: harvests, kinds harvested, recipes made, rides, city trips, last-train sends and finished requests.

## How old saves are handled

On first load, trophies the save already qualifies for unlock together, with one message ("You have already earned N trophies"). Eight depend on the new counts, so they count only from this stage onwards: First harvest, Green fingers, Full larder, Head chef, Saddle up, Helping hand, Day tripper and Last orders.

## Tests

`achievements.cjs`.
