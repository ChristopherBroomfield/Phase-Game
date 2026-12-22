# Stage 4: Power and characters

## Summary

Solar, wind and battery **Power** for the home, a composting toilet and a water filter from the **General store**, and a character creator for the player, the dog and the neighbours.

## What the player can do

- Buy power and sanitation kit at the general store and see today's power reading there.
- Create the player (name, skin, shirt, hat), the dog (name, coat, patch, ears) and each neighbour (name, role, look) when starting a game. Choose the difficulty and how many neighbours (1–15, default 3).
- Change everyone's looks later from **🎒 Bag → 🎨 Characters**.

## Rules and numbers

| Item | Price | Most you can own | Effect |
|---|---|---|---|
| Solar panel | 🪙60 | 2 | 3 ⚡ on a dry day (2 in winter), 1 in rain |
| Wind turbine | 🪙75 | 1 | 0, 2 or 4 ⚡ on a calm, breezy or windy day |
| Battery | 🪙50 | 2 | Banks up to 6 ⚡ of spare power each |
| Composting toilet | 🪙45 | 1 | +8 Health each morning (when Health recovers); 1 manure every other day |
| Water filter | 🪙30 | 1 | A drink from the bucket gives 38 Drink instead of 25 |

- The home needs 2 ⚡ a day. Spare power charges the batteries; a short day draws on them.
- Wind is worked out each morning; autumn, winter and rain make windy days more likely.
- A **powered** home (⚡ by the clock) needs no firewood on winter nights, makes Food fall 15% slower, and fills the bucket each morning if there's a well.
- A day with too little power shows "Too dull and still. No power today."

## What's saved

The power kit owned, battery charge, today's wind and power reading, and the full character setup (player, dog and neighbours' looks).

## Art

The solar panel is a re-glazed Tiny City billboard; the outhouse is from Tiny Town. The wind turbine and battery are hand-made pixel sprites (ADR 0003). Characters are recoloured Tiny Farm farmers.

## Tests

`character-dog-power.cjs`, `wind-turbine.cjs`.
