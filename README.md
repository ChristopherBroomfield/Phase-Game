# Cosy Smallholding (Phaser 4)

A cosy top-down smallholding game: grow crops, build up your home, make friends with the neighbours and keep animals.
It's a port of the original single-file HTML game to **Phaser 4**, **TypeScript** and **Vite**.

**Play:** https://christopherbroomfield.github.io/Phase-Game/

| Day | Night | Winter |
|---|---|---|
| ![Day](docs/day.png) | ![Night](docs/night.png) | ![Winter](docs/winter.png) |

## Roadmap

| Stage | Contents | Status |
|---|---|---|
| [1](docs/specs/stage-01-the-smallholding.md) | World, farming, stats, day/night, seasons, weather, home building, cooking, store, dog | ✅ Done |
| [2](docs/specs/stage-02-neighbours.md) | Neighbours: routines, friendship, trading, requests, rescue when you faint | ✅ Done |
| [3](docs/specs/stage-03-animals-and-fishing.md) | Animals (sheep, cow, horse), riding, fishing, wool and milk, cheese and fish pie, bed and blankets | ✅ Done |
| [4](docs/specs/stage-04-power-and-characters.md) | Solar, wind and battery power; toilet and water filter; character creator | ✅ Done |
| [5](docs/specs/stage-05-railway-and-market.md) | Railway to the city: station and conductor, train ride, farmers' market, jars, cookbook and finished goods | ✅ Done |
| [6](docs/specs/stage-06-the-bay.md) | The bay: salt water off the right of the map with a beach and jetty; row the boat out to fish for sea fish; crab and lobster pots to set and haul two days later (sometimes empty); messages in bottles that wash up, each with an unreadable note to throw back | ✅ Done |
| [7](docs/specs/stage-07-walkable-city.md) | A walkable city: streets, traffic, a river and park; a market vendor; a café terrace where you sit, order coffee and phone a neighbour to come and join you | ✅ Done |
| [8](docs/specs/stage-08-pause.md) | Pause: a ⏸️ button on screen and the P key stop the clock, hunger and thirst; the game also pauses when you switch away from the tab or app | ✅ Done |
| [9](docs/specs/stage-09-trophies.md) | Trophies: milestones such as first harvest, cosy cottage, every fish in the book, a lobster, coffee with every neighbour and ten bottles thrown back; a toast when one unlocks and a trophy page in the Bag | ✅ Done |
| [10](docs/specs/stage-10-fishing-skill.md) | Fishing skill: reeling, a timing game when a fish bites. Strike when the sweeping marker is on the target; rarer fish need more hits, with a faster marker and a smaller target, and three misses lose the fish | ✅ Done |
| [11](docs/specs/stage-11-more-fish.md) | More fish: different fish by season and time of day (night-only and winter-only kinds), fish in the city river, and one legendary fish for each of the pond, the bay and the river | 📝 Planned |
| [12](docs/specs/stage-12-nodding-off.md) | Nodding off: when the player falls asleep from tiredness, the screen goes wavy and dreamy before they wake up at home, instead of jumping straight to the next morning | 📝 Planned |

Each stage number links to its spec, which describes how that part of the game works today.

## How to play

- Tap or click a tile to walk there and act on it: chop trees, break rocks, harvest, water, talk.
- **Till**, then tap grass inside your fence to make a plot. **Seed** plants the selected seed.
- **Fish**: once you've built a rod, tap the pond to cast. When a fish bites, **reel** it in: tap (or press Space) each time the sweeping marker is on the green target. Rarer fish need more hits, with a faster marker and a smaller target; three misses and it gets away.
- Build a sheep, cow or horse paddock from your home menu. Tap animals to feed, shear or milk them, and tap the horse to ride.
- The **general store** sells solar panels, a wind turbine, batteries, a composting toilet and a water filter. A powered home (⚡ by the clock) needs no firewood and keeps food fresh for longer.
- The **bay** lies off the right of the map. Tap the boat at the jetty to row out: tap the water to row, tap the shore to land. With 🎣 Fish on you catch
  sea fish out there (mackerel, prawns, sea bass, squid and, rarely, an octopus). **🦀 Pots** drops a crab or lobster pot (from the general store)
  over the side; a flag shows when it's been down two days, then tap it to haul it up. Bottles wash up on the sand now and then.
  The bay never freezes. Older saves get the bay too: the map grows to the right.
- The **station** at the bottom of the map runs trains to the **city** from 07:00 to 19:00. Buy a 🪙6 return ticket from the conductor and board.
  The city is a small map you walk around like the farm. Tap the station building to go home; the last train leaves at 22:00 and takes you whether you're ready or not.
- At the **café**, tap a chair on the terrace to sit. Then **☕ Coffee** (🪙4) quenches thirst and perks you up, and **📱 Phone** lists your neighbours:
  call one and they come in on the next train to join you. Coffee together once a day earns a heart. Tap them for a chat; stand up to say goodbye.
- The city's **farmers' market** (talk to the vendor, or tap a stall) buys only finished food (bread, stew, cheese, fish pie, jars of honey and cookbook dishes), at half as much again
  as it's worth, falling 8% for each one of the same thing you sell that day. It sells empty jars and a cookbook.
- Use jars in your **pantry** (home menu) to turn 2 honey into a jar of honey. The **cookbook** adds bramble jam, pickled carrots, berry pie,
  honey cake and cheese pasties to your stove.
- Change how you, your dog and the neighbours look from **🎒 Bag → 🎨 Characters**.
- Arrow keys or WASD also work, and Space acts on the tile you're facing.
- **⏸️** (top right, by your coins) or the **P** key pauses everything: the clock, hunger, thirst and animations. Tap anywhere, or press P, Space or Esc, to carry on. The game also pauses itself when you switch to another tab or app.
- **🏆 Trophies** mark 21 milestones, from your first harvest to every fish in the book. A toast and a sparkle tell you when one unlocks; the **🏆 Trophies** tab in the 🎒 Bag shows them all with progress bars. Four are secret until you earn them. Older saves get the trophies they've already earned.

## Documentation

| Where | What |
|---|---|
| [docs/specs](docs/specs) | One spec per stage: what the player can do, the rules and numbers, what's saved and which tests cover it |
| [GLOSSARY.md](GLOSSARY.md) | The agreed word for each idea in the game |
| [docs/adr](docs/adr) | Short notes on the big decisions and why they were made |
| [tests/README.md](tests/README.md) | The browser tests and how to run them |

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Project layout

| File | What it does |
|---|---|
| `src/data.ts` | Items, crops, recipes, neighbours, houses and other tables |
| `src/achieve.ts` | Trophies: the list, their checks and unlocking |
| `src/game.ts` | Game state and rules (farm and city); talks to the renderer and UI only through `hooks` |
| `src/ui.ts` | HTML overlay: HUD, menus, home, store, neighbours, bag |
| `src/art/art.ts` | All art, drawn in code and baked into textures |
| `src/scenes/WorldScene.ts` | Tilemap, objects, characters, animals, lighting, camera, input; the city map loads into the same scene |
| `src/scenes/FxScene.ts` | Screen-space weather and the day fade |

## Art

The game has two art styles, switched from **🎒 Bag** (the page reloads):

- **Tiny Farm** (default): [Kenney's Tiny Farm](https://kenney.nl/assets/tiny-farm) pack, CC0, in `public/assets/tiny-farm/`.
  It covers the crops, trees, rocks, bushes, barrel, sheep, cows and farmers (recoloured to match the character creator).
  Houses and the store are built from its barn tiles, recoloured for each home level and each neighbour's roof.
  The dog is a hand-made pixel sprite in the same style.
  Gaps are filled from other Kenney Tiny packs (all CC0): pond banks from [Tiny Battle](https://kenney.nl/assets/tiny-battle),
  the well, beehive and outhouse (composting toilet) from [Tiny Town](https://kenney.nl/assets/tiny-town), and the solar panel
  (a re-glazed billboard) from [Tiny City](https://kenney.nl/assets/tiny-city). None of the packs has a horse, wind turbine,
  battery, coop, kennel or scarecrow, so those are hand-made pixel sprites in the same style (pixel grids in `src/art/art.ts`).
  The station is built from Tiny Town tiles and the city from Tiny City (both are loaded in either art style). The train, the market stalls,
  the café's tables, parasols, chairs and awning, the rowing boat, pot floats, bottles, jetty and beach, and the railway track are hand-made too.
  [Issue #1](https://github.com/ChristopherBroomfield/Phase-Game/issues/1) tracks finding pack art to replace the hand-made pieces.
- **Drawn**: everything drawn in code, as in the original HTML game.

Each texture comes from a generator in `src/art/art.ts` (for example `treeTex`, `charTexture`, `sheepTexture`), which draws
pack tiles when the pack is loaded. To use another 16 px pack, swap the tile numbers in those generators.

## Deploying

Every push to `main` builds the game and publishes it to GitHub Pages with `.github/workflows/deploy.yml`.

## A note on performance

Glows are baked into textures and the only live filter is one camera vignette. A per-sprite glow filter dropped the frame rate
below 1 fps on software rendering (as on many VDI/AVD sessions), so test on the weakest machine you care about.
