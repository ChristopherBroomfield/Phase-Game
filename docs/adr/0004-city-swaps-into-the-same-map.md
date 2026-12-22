# The city loads into the same map and scene as the smallholding

Going to the city puts the smallholding's map to one side and builds the city's map in its place, in the same game scene. The player, dog, clock, needs, tapping and walking all keep working unchanged. Saving while in the city writes the smallholding's map, not the city's, and a save loaded in the city wakes on the village platform.

## Considered Options

- **A separate city scene**: the first version did this (`CityScene.ts`, since deleted). It meant a second copy of walking, tapping, drawing and the HUD, which drifted out of step with the farm. It was dropped in stage 7 when the city became walkable.

## Consequences

Code that reads the map must not assume it is the smallholding: check whether the player is in the city.
