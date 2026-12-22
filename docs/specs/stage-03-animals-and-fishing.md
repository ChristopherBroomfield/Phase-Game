# Stage 3: Animals and fishing

## Summary

Paddocks of sheep, cows and horses, a coop and a beehive; riding the horse; fishing the **Pond** with a rod; and the foods that come from them.

## What the player can do

- Build a sheep, cow or horse **Paddock**, a chicken coop and a beehive from the home menu.
- Tap an animal to feed it, shear a sheep, milk a cow or collect manure.
- Feed the horse, then tap it to ride; tap yourself to get down.
- Build a fishing rod, turn on 🎣 Fish, tap the pond to cast, and tap again when ❗ shows to **Catch** what's biting.
- Make cheese and fish pie at the stove.

## Rules and numbers

**Builds**

| Build | Cost | Comes with | Room for |
|---|---|---|---|
| Sheep paddock | 12 wood, 🪙25 | 2 sheep | 4 (🪙18 each) |
| Cow paddock | 16 wood, 6 stone, 🪙40 | 1 cow | 3 (🪙35 each) |
| Horse paddock | 20 wood, 8 stone, 🪙50 | 1 horse | 2 (🪙45 each) |
| Chicken coop | 10 wood, 4 wheat, 🪙15 | | |
| Beehive | 8 wood, 🪙12 | | |
| Fishing rod | 4 wood, 🪙4 | | |

**Animals**
- Feed takes the first of wheat, carrots, potatoes or berries from the bag. An animal must be fed each day to produce the next morning.
- Sheep grow 1 wool a day, up to 3; shear at 3 in spring or summer for 3 wool (3 Energy).
- A fed cow gives 1 milk and 1 manure each morning.
- A fed horse gives 2 manure a morning, up to 4, and can be ridden. Riding ends at night or on boarding the train.
- The coop lays 1 egg each morning, up to 3 waiting. The beehive makes 1 honey every other day from spring to autumn, up to 2 waiting.

**Fishing at the pond**
- A bite comes 1.5–4.5 seconds after casting (60% longer in winter). Tap within 1.1 seconds to catch it; pike get 0.85 seconds and the golden carp 0.7.
- Odds per bite: perch 45%, crayfish 18%, trout 18%, pike 9%, golden carp 3%, an old boot 7%.
- After 18:00 pike and golden carp are twice as likely. Trout are half as likely again in spring and autumn.
- Every catch is added to the **Fish book** in the Bag.

**Cooking**: cheese (2 milk); fish pie (1 perch, 1 potato, 1 water).

## What's saved

The animals (kind, place, fed today, wool, milk, manure), which animal is being ridden, the rod, the Fish book counts, eggs and honey waiting.

## Art

Sheep, cows and farmers come from Tiny Farm. The horse, coop and kennel are hand-made pixel sprites; the beehive is from Tiny Town (ADR 0003).

## Tests

`animals-riding-fishing.cjs`, `yard-horse-pond.cjs`, `pond.cjs`.

## Known gaps

- The perch is called `fish` in the code, which clashes with fish in general.
- Stage 10 replaces the single tap with a reeling game.
