# Stage 1: The smallholding

## Summary

The core game, ported from the original single-file HTML version: a leaky shack, a fenced patch of land and a handful of seeds. The player keeps themselves fed and watered, farms through the seasons and turns the shack into a Cosy cottage.

## What the player can do

- Walk by tapping a tile (or arrow keys/WASD); tap things to use them. Tapping several crops queues the work.
- **Till** grass inside the fence, plant the seed shown on the 🌱 button, water from the bucket, and harvest.
- Chop trees for wood, break grey rocks for stone and pick berries from bushes.
- Fill the bucket at the pond and drink from it; eat from the 🍽️ menu.
- Make **Builds** from the home menu, including the four **Home levels**, and cook at the stove once there is one.
- Buy seeds, bread, wood, stone and pots at the **General store**, and sell produce there.
- Sleep in the shack to end the day. The dog follows the player about.

## Rules and numbers

**Time and weather**
- A day runs from 06:00 to midnight in 160 real seconds. Still up at midnight, the player nods off where they stand and gets half the night's rest.
- Seasons last 5 days each: Spring, Summer, Autumn, Winter. Rain chance by season: 35%, 15%, 40%, 30% (+10% on Easy, −5% on Hard).
- Each morning up to two new saplings and sometimes a rock appear on open grass; bushes regrow berries after 2 days (not in winter).

**Needs**
- **Health** ❤️, **Food** 🍽️, **Drink** 💧 and **Energy** 💪, each 0–100. Food and Drink fall through the day, faster on Hard. At 0 Food or Drink, Health drains.
- Health recovers 12 each morning if Food and Drink are both above 30.
- A drink from the bucket gives 25 Drink. The bucket holds 10 (20 with the Second bucket build).
- Work costs Energy: till 3, chop 5, break rock 6 (×0.8 on Easy, ×1.2 on Hard).
- Sleep restores 55, 75, 90 or 100 Energy by Home level, plus 15 with the Feather bed; it costs 10 Food and 12 Drink. Rain leaks into the Leaky shack (−15).
- Winter nights below the Cosy cottage need firewood: 2 logs (1 in the Log cabin), one fewer with Wool blankets. With none, the night costs 25, 18 or 10 Health by Home level.

**Farming**

| Crop | Days to grow | Harvest |
|---|---|---|
| Potato | 4 | 3 |
| Carrot | 3 | 3 |
| Wheat | 5 | 4 |

- A crop grows one stage for each day it was watered; rain waters every crop. Nothing grows in winter.
- An unwatered crop dies after 5, 3 or 2 dry days (Easy, Medium, Hard).
- Manure adds 2 to a harvest and the Scarecrow adds 1. Each harvest gives back 1 seed, with a 35% chance of a second.

**Difficulty** (chosen at the start)

| | Easy | Medium | Hard |
|---|---|---|---|
| Starting coins | 25 | 12 | 5 |
| Starting Food and Drink | 85 | 75 | 65 |
| Coins lost when you faint | none | half | all |

**Builds** (from the home menu)

| Build | Cost | Effect |
|---|---|---|
| Patch the shack (Home level 2) | 8 wood | Stops the leaks; better sleep |
| Log cabin & stove (Home level 3) | 18 wood, 8 stone | Cook bread and stew; warmer winters |
| Cosy cottage (Home level 4) | 35 wood, 20 stone, 🪙40 | No firewood needed; finishes the game's main goal |
| Feather bed | 4 wood, 3 wool | +15 Energy from sleep |
| Wool blankets | 4 wool | One less log on winter nights |
| Root cellar | 10 stone, 8 wood | Food falls 15% slower |
| Rain barrel | 6 wood | +10 water per rainy day, up to 20 |
| Second bucket | 4 wood, 🪙10 | Bucket holds 20 |
| Well | 12 stone, 4 wood | Unlimited water at home |
| Irrigation ditch | 15 stone, 10 wood, 🪙30 | Waters every crop on your land each morning; needs the Well |
| More land | 🪙30 | A bigger plot |
| Scarecrow | 3 wood, 2 wheat | +1 from every harvest |
| Kennel | 6 wood | The dog brings something every morning |

Without the Kennel the dog digs something up on 35% of mornings: berries, a seed, coins, wood or stone. Animal and fishing builds are in stage 3.

**General store**: potato, carrot and wheat seed 🪙4 each; bread 🪙16; wood 🪙5; stone 🪙7. It buys anything with a value at half its value.

**Cooking** (stove from the Log cabin): bread (2 wheat, 1 water), stew (1 potato, 1 carrot, 1 water).

## What's saved

The whole game state, in the browser (ADR 0002): the map, everything on it, the player, inventory, coins, home and builds, day, time and weather.

## Art

Kenney Tiny Farm by default, with a code-drawn style to switch to from the Bag (ADR 0003). Home levels are recoloured barn tiles.

## Tests

`title.cjs`, `farming.cjs`, `trees-store-sleep.cjs`, `wood.cjs`, `phone-tap-to-move.cjs`, `pack-houses.cjs`.

## Known gaps

- The bucket is called a "can" in the code.
