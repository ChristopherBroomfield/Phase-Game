# Stage 7: The walkable city

## Summary

The **City** became a small map the player walks around like the farm: streets with traffic, a river with a footbridge, a park, the **Farmers' market** with a vendor, and a café terrace where the player can sit, drink coffee and phone a **Neighbour** to come and join them.

## What the player can do

- Arrive on the platform and walk anywhere on the city map.
- Talk to the market vendor, or tap a stall, to use the farmers' market (rules in stage 5).
- Tap a chair on the café terrace to sit. Then **☕ Coffee** buys a cup and **📱 Phone** lists the neighbours by name and face.
- Call a neighbour: they come in on the next train, walk to the table and sit. Tap them to chat; **stand** to say goodbye and they head home.
- Tap the station building to catch the train home.

## Rules and numbers

- Coffee costs 🪙4 a cup, 🪙8 for two when a guest is sitting. Each cup gives 20 Drink; the first two of the day also give 15 Energy.
- A neighbour won't answer if they've gone indoors, or after 19:00. Only one guest at a time.
- Coffee together earns +1 friendship, once a day per neighbour.
- Time passes in the city as on the farm. At 22:00 the last train takes the player home, ready or not.
- Each train ride takes an hour.

## What's saved

The city map is never saved; it's built fresh each visit (ADR 0004). Saving in the city writes the farm's map. The day each neighbour last had coffee with you and today's coffee count are saved.

## How old saves are handled

A save made in the city loads back on the village platform.

## Art

The city is built from Tiny City tiles, with some Tiny Town pieces. Market stalls, café tables, parasols, chairs, awning and the cars are hand-made (ADR 0003).

## Tests

`city.cjs`, `city-last-train.cjs`, `railway.cjs`.

## Known gaps

- The first version was a separate city screen; it was removed in this stage (ADR 0004).
