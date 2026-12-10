export const TILE = 32;

// Tile indices in the generated tileset
export const T = {
  GRASS: 0,
  GRASS_ALT: 1,
  PATH: 2,
  WATER: 3,
  WALL: 4,
  TREE: 5
} as const;

export const SOLID_TILES: number[] = [T.WATER, T.WALL, T.TREE];
