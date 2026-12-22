# Stage 2: Neighbours

## Summary

The **Village** has **Neighbours** who live their own days, sell and buy, ask for help and become friends.

## What the player can do

- Tap a neighbour to talk, **Trade**, give a **Gift** or answer a **Request**.
- See every neighbour's **Friendship** (hearts) and any open request in the Bag.
- Be **Rescued** by a neighbour after fainting.

## Rules and numbers

**Routines**: each neighbour has a house, a crop plot and a role, works through the day (chopping, breaking rock, fishing or farming, by role) and goes indoors at night. Each morning they're back outside their house.

**Roles**

| Role | Sells | Asks for |
|---|---|---|
| Woodcutter | wood, carrot seed, carrots | potatoes, berries |
| Baker | bread, wheat and potato seed, wheat | carrots, berries, wood |
| Stonemason | stone, potatoes, carrot seed | wood, carrots, berries |
| Shepherd | wool, milk, cheese | wheat, carrots |
| Fisher | perch, crayfish, fish pie | wood, potatoes |
| Gardener | all seeds, berries, honey | stone, wood, potatoes |

Each role also has a list of things it **wants**, which it pays more for and values more as gifts. Stock refills a little each morning.

**Friendship** runs from 0 to 10, shown as hearts. Once a day each: talking +1, trading +1, a gift +1 (+3 if it's something they want). A finished request +2. Coffee together in the city +1 a day (stage 7). Rescuing you +1.

**Prices**
- Buying from a neighbour: 1.5 × the item's value, 3% cheaper per friendship point.
- Selling to a neighbour: 1.1 × value for things they want, 0.6 × otherwise, 3% more per friendship point.
- A neighbour starts with 🪙40 to spend, gets 🪙10 each morning and holds at most 🪙60.

**Requests**: each morning with no open request, a 30% chance of asking for 2–4 of one item from their "asks" list. A request lapses after 3 days. Finishing one pays (value × quantity × 1.6) + 2 coins, rounded up.

**Fainting**: when Health reaches 0, the player collapses. The neighbour with the highest friendship carries them home. The player wakes the next morning with 50 Health, Food and Drink and 60 Energy, having lost none, half or all of their coins (Easy, Medium, Hard).

## What's saved

Each neighbour's position, friendship, stock, purse, open request and today's talk, gift and trade flags. Their names, roles and looks come from the character setup (stage 4).

## How old saves are handled

Stage 1 saves had neighbours stuck indoors; loading moves them out.

## Tests

`neighbours.cjs`, `neighbour-bubbles.cjs`, `art-pack-neighbour.cjs`.
