# Stage 5: Railway and farmers' market

## Summary

A station at the bottom of the map with a conductor and trains to the **City**, the **Farmers' market**, empty jars and a cookbook of finished goods worth more than raw produce.

## What the player can do

- Tap the conductor to buy a return ticket, then board the train.
- In the city, sell finished food at the farmers' market and buy empty jars and the cookbook.
- Turn 2 honey into a jar of honey in the pantry (home menu).
- With the cookbook, cook five more dishes at the stove.

## Rules and numbers

- A return ticket costs 🪙6. Trains run from 07:00 to 19:00; each ride takes an hour.
- The farmers' market buys only finished food: bread, stew, cheese, fish pie, jar of honey, bramble jam, pickled carrots, berry pie, honey cake and cheese pasty.
- It pays 1.5 × the item's value, 8% less for each of the same thing already sold that day, never below half.
- It sells empty jars (🪙3) and the Country cookbook (🪙35, once).

**Pantry and cookbook recipes**

| Dish | Ingredients | Needs |
|---|---|---|
| Jar of honey | 2 honey, 1 jar | Pantry |
| Bramble jam | 4 berries, 1 honey, 1 jar | Cookbook |
| Pickled carrots | 3 carrots, 1 jar, 1 water | Cookbook |
| Berry pie | 1 wheat, 3 berries, 1 egg | Cookbook |
| Honey cake | 2 wheat, 2 eggs, 1 honey, 1 milk | Cookbook |
| Cheese pasty | 1 wheat, 1 potato, 1 cheese | Cookbook |

## What's saved

The station's place, a return ticket held, today's market sales and whether the cookbook is owned.

## How old saves are handled

The station is placed into maps made before it existed (ADR 0005).

## Art

The station is built from Tiny Town tiles. The train and the railway track are hand-made (ADR 0003).

## Tests

`railway.cjs`, `railway-drawn.cjs`.

## Known gaps

- Stage 7 replaced this stage's city screen with a walkable city; the market's rules are unchanged.
