# Browser tests

These scripts drive the game in headless Chromium using Playwright. Each one plays through a feature, prints what happened, saves screenshots and reports any errors.

## Running them

```bash
npm test
```

This starts the dev server, runs every test below except the live-site ones, and prints `ok` or `CHECK` for each. Screenshots and logs go to `tests/output/<test>/`, which isn't committed.

- **Run some tests only:** `npm test -- city lake` runs tests whose names contain those words.
- **Test a server you started:** set `GAME_URL`, e.g. `GAME_URL=http://localhost:4173/ npm test` after `npm run preview`.
- **Run one test by hand:** `node tests/city.cjs tests/output/city`. The city, lake and pause tests also take a width, height, tag and `drawn`, e.g. `node tests/city.cjs out 390 844 -phone drawn`.

Playwright must be installed (`npm i -g playwright`, then `npx playwright install chromium`). Headless runs are slow, so a full run takes a while.

## The tests

| Test | Checks |
|---|---|
| title.cjs | Title screen, starting a new game |
| farming.cjs | Tilling, planting and frame rate |
| trees-store-sleep.cjs | Chopping a tree, the store, sleeping to the next day |
| wood.cjs | Wood from chopping |
| phone-tap-to-move.cjs | Tap-to-move on a phone screen |
| neighbours.cjs | Neighbours working, talking and trading |
| neighbour-bubbles.cjs | Neighbour speech bubbles |
| animals-riding-fishing.cjs | Paddocks, feeding, riding, casting and a bite |
| character-dog-power.cjs | Character creator, dog, neighbours, store, power, editing your character |
| wind-turbine.cjs | Wind turbine |
| art-pack.cjs | Pack art and switching to the drawn style |
| art-pack-neighbour.cjs | A neighbour in pack art |
| pack-houses.cjs | Pack houses at each level, night, store |
| pond.cjs | Home and pond views |
| yard-horse-pond.cjs | Yard, horse, riding and pond |
| railway.cjs | Train to the city and back (pack art) |
| railway-drawn.cjs | The same in the drawn style |
| city.cjs | Market, café, sitting, coffee, phoning a neighbour, going home |
| city-last-train.cjs | Late phone call, reload in the city, last train at 22:00 |
| lake.cjs | Boat, rowing, pots, sea fishing, bottles, winter, old-save migration |
| pause.cjs | Pause button, P key, tap/Esc to resume, pause on tab switch |
| reeling.cjs | Reeling: tiers, hits and misses, getaway, junk, difficulty, pause, Space, Clean catch |
| achievements.cjs | Trophies: old saves unlock what they have, toasts, progress bars, hidden secrets, kept after reload |
| live-site.cjs | The deployed site loads (needs internet; not run by `npm test`) |
| live-site-screenshot.cjs | Screenshot and asset log of the deployed site (needs internet) |

`archive/` holds four scripts written for the original starter game and the first preview builds. They no longer match the game and are kept for reference only.
