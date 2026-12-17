// Static game data, ported from the original HTML version of Cosy Smallholding.

export const T = 32; // logical units per tile (the original's drawing units)
export const TS = 64; // world pixels per tile: art is rendered at 2x for crisp hi-DPI screens
export const SAVE_KEY = 'cosy-smallholding-phaser-v1';
export const CW = 20, CH = 15; // map cell size used by world generation
export const SEAS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const RAINP = [0.35, 0.15, 0.4, 0.3];
export const DAYLEN = 160; // real seconds per in-game day

export interface Item { n: string; i: string; v?: number; food?: number; drink?: number; seed?: string }
export const IT: Record<string, Item> = {
  potato: { n: 'Potato', i: '🥔', v: 3, food: 14 }, carrot: { n: 'Carrot', i: '🥕', v: 2, food: 10 }, wheat: { n: 'Wheat', i: '🌾', v: 2 },
  berry: { n: 'Berries', i: '🫐', v: 1, food: 5, drink: 3 }, egg: { n: 'Egg', i: '🥚', v: 4, food: 12 },
  bread: { n: 'Bread', i: '🍞', v: 9, food: 35 }, stew: { n: 'Stew', i: '🍲', v: 12, food: 50, drink: 15 },
  wood: { n: 'Wood', i: '🪵', v: 2 }, stone: { n: 'Stone', i: '🪨', v: 3 },
  potato_seed: { n: 'Potato seed', i: '🌱', v: 2, seed: 'potato' }, carrot_seed: { n: 'Carrot seed', i: '🌱', v: 2, seed: 'carrot' }, wheat_seed: { n: 'Wheat seed', i: '🌱', v: 2, seed: 'wheat' },
  wool: { n: 'Wool', i: '🧶', v: 7 }, milk: { n: 'Milk', i: '🥛', v: 5, food: 10, drink: 20 }, cheese: { n: 'Cheese', i: '🧀', v: 13, food: 40 },
  fish: { n: 'Perch', i: '🐟', v: 4, food: 12 }, crayfish: { n: 'Crayfish', i: '🦞', v: 6, food: 10 }, trout: { n: 'Trout', i: '🐠', v: 9, food: 18 }, pike: { n: 'Pike', i: '🦈', v: 18, food: 26 }, goldcarp: { n: 'Golden carp', i: '🐡', v: 45, food: 30 },
  fishpie: { n: 'Fish pie', i: '🥧', v: 14, food: 55 },
  manure: { n: 'Manure', i: '💩', v: 1 }, honey: { n: 'Honey', i: '🍯', v: 8, food: 15 },
  // from the city: jars, tickets, and the finished goods the farmers' market pays well for
  jar: { n: 'Empty jar', i: '🫙', v: 2 }, ticket: { n: 'Return ticket', i: '🎫' },
  honeyjar: { n: 'Jar of honey', i: '🍯', v: 22, food: 30 }, jam: { n: 'Bramble jam', i: '🫐', v: 18, food: 25 },
  pickle: { n: 'Pickled carrots', i: '🥕', v: 15, food: 18 }, pie: { n: 'Berry pie', i: '🥧', v: 24, food: 45 },
  cake: { n: 'Honey cake', i: '🍰', v: 34, food: 55 }, pasty: { n: 'Cheese pasty', i: '🥟', v: 28, food: 60 },
  // from the lake: sea fish caught from the boat, and the pots for crabs and lobsters
  mackerel: { n: 'Mackerel', i: '🐟', v: 6, food: 14 }, prawn: { n: 'Prawns', i: '🦐', v: 7, food: 8 }, seabass: { n: 'Sea bass', i: '🐠', v: 14, food: 20 },
  squid: { n: 'Squid', i: '🦑', v: 16, food: 16 }, octopus: { n: 'Octopus', i: '🐙', v: 40, food: 24 }, seaweed: { n: 'Seaweed', i: '🌿', v: 1, food: 3 },
  crab: { n: 'Crab', i: '🦀', v: 9, food: 12 }, lobster: { n: 'Lobster', i: '🦞', v: 26, food: 22 },
  crabpot: { n: 'Crab pot', i: '🧺', v: 5 }, lobsterpot: { n: 'Lobster pot', i: '🪤', v: 9 },
  coins: { n: 'Coins', i: '🪙' }
};

export const SEEDS = ['potato_seed', 'carrot_seed', 'wheat_seed'];
export const CROPS: Record<string, { days: number; y: number }> = { potato: { days: 4, y: 3 }, carrot: { days: 3, y: 3 }, wheat: { days: 5, y: 4 } };
export const GOODS: [string, number][] = [['potato_seed', 4], ['carrot_seed', 4], ['wheat_seed', 4], ['bread', 16], ['wood', 5], ['stone', 7], ['crabpot', 10], ['lobsterpot', 18]];
export const DIFF = [
  { n: 'Easy', dr: 0.7, en: 0.8, dry: 5, rain: 0.1, lose: 0 },
  { n: 'Medium', dr: 1, en: 1, dry: 3, rain: 0, lose: 0.5 },
  { n: 'Hard', dr: 1.35, en: 1.2, dry: 2, rain: -0.05, lose: 1 }
];
export const HOUSES = ['', 'Leaky shack', 'Patched shack', 'Log cabin', 'Cosy cottage'];

export interface Role { title: string; crop: string; task: string; sells: Record<string, number[]>; wants: string[]; asks: string[] }
export const ROLES: Record<string, Role> = {
  woodcutter: { title: 'Woodcutter', crop: 'carrot', task: 'chop', sells: { wood: [8, 14, 4], carrot_seed: [2, 4, 1], carrot: [2, 6, 0] }, wants: ['potato', 'bread', 'stew', 'egg', 'fish', 'fishpie', 'trout'], asks: ['potato', 'berry'] },
  baker: { title: 'Baker', crop: 'wheat', task: '', sells: { bread: [3, 5, 2], wheat_seed: [3, 4, 1], potato_seed: [3, 4, 1], wheat: [2, 6, 0] }, wants: ['carrot', 'egg', 'berry', 'wood', 'wool', 'milk', 'honey'], asks: ['carrot', 'berry', 'wood'] },
  mason: { title: 'Stonemason', crop: 'potato', task: 'mine', sells: { stone: [6, 10, 3], potato: [3, 6, 0], carrot_seed: [1, 3, 1] }, wants: ['carrot', 'bread', 'stew', 'wheat', 'fish', 'cheese', 'pike'], asks: ['wood', 'carrot', 'berry'] },
  shepherd: { title: 'Shepherd', crop: 'wheat', task: '', sells: { wool: [2, 4, 1], milk: [1, 3, 1], cheese: [1, 2, 1] }, wants: ['wheat', 'carrot', 'bread', 'potato', 'honey', 'trout', 'crayfish'], asks: ['wheat', 'carrot'] },
  fisher: { title: 'Fisher', crop: 'potato', task: 'fishn', sells: { fish: [3, 6, 2], crayfish: [1, 3, 1], fishpie: [1, 2, 1] }, wants: ['bread', 'wood', 'wool', 'cheese', 'egg'], asks: ['wood', 'potato'] },
  gardener: { title: 'Gardener', crop: 'carrot', task: '', sells: { potato_seed: [2, 4, 1], carrot_seed: [2, 4, 1], wheat_seed: [2, 4, 1], berry: [4, 8, 3], honey: [1, 2, 1] }, wants: ['manure', 'egg', 'milk', 'stone', 'fish', 'goldcarp'], asks: ['stone', 'wood', 'potato'] }
};
export const RK = Object.keys(ROLES);

export const SKIN = ['#f8dcc0', '#f1c9a2', '#d9a577', '#a9744f', '#6e4a33'];
export const COL = ['#4f7fb8', '#a8443a', '#5c8a3c', '#c9879a', '#d99a2b', '#7a5aa8', '#3f8f8f', '#6b6b75', '#e9e2d0', '#3c2f22'];
export const HATC = ['#e3c66b', '#5b3a22', '#f0e2b0', '#4a4a52', '#a8443a', '#3f6b8f', '#5c8a3c', '#ffffff'];
export const COAT = ['#c9a26b', '#8a5a34', '#2e2a28', '#f3ede2', '#b7b2ab', '#d98a3d', '#6b4630'];
export const ROOFS = ['#7b4b3a', '#b5654a', '#5d6b7a', '#6b7a4a', '#8a5a7a', '#a8763a'];
export const NAMES = ['Old Tam', 'Maren', 'Bryn', 'Hetty', 'Corwin', 'Isolde', 'Jory', 'Wren', 'Ansel', 'Mabel', 'Perrin', 'Tilda', 'Gideon', 'Nell', 'Osric'];

/** w: water used. pan: made in the pantry (no stove needed). book: needs the cookbook from the city. */
export const RECIPES: { id: string; c: Record<string, number>; w: number; pan?: 1; book?: 1 }[] = [
  { id: 'bread', c: { wheat: 2 }, w: 1 },
  { id: 'stew', c: { potato: 1, carrot: 1 }, w: 1 },
  { id: 'cheese', c: { milk: 2 }, w: 0 },
  { id: 'fishpie', c: { fish: 1, potato: 1 }, w: 1 },
  { id: 'honeyjar', c: { honey: 2, jar: 1 }, w: 0, pan: 1 },
  { id: 'jam', c: { berry: 4, honey: 1, jar: 1 }, w: 0, book: 1 },
  { id: 'pickle', c: { carrot: 3, jar: 1 }, w: 1, book: 1 },
  { id: 'pie', c: { wheat: 1, berry: 3, egg: 1 }, w: 0, book: 1 },
  { id: 'cake', c: { wheat: 2, egg: 2, honey: 1, milk: 1 }, w: 0, book: 1 },
  { id: 'pasty', c: { wheat: 1, potato: 1, cheese: 1 }, w: 0, book: 1 }
];

/* ---------- the railway and the city ---------- */
export const TICKET = 6; // return fare
export const TRAINS = [7, 19]; // first and last train, hours
/** The farmers' market only buys finished goods, at a premium that drops as you flood it. */
export const MARKET_BUYS = ['bread', 'stew', 'cheese', 'fishpie', 'honeyjar', 'jam', 'pickle', 'pie', 'cake', 'pasty'];
export const MARKET_SELLS: [string, number][] = [['jar', 3]];
export const COOKBOOK = 35;
/** The city café: a cup of coffee, and the hour the last train home leaves. */
export const COFFEE = 4, LAST_TRAIN = 22;
/** The lake: extra columns added to the right of the map, and the days a pot takes to fill. */
export const LAKE_W = 12, POT_DAYS = 2;

/** Power and sanitation sold at the general store. */
export const UTIL = [
  { id: 'solar', i: '☀️', n: 'Solar panel', d: '3 ⚡ on a dry day, 1 in rain. Less in winter.', p: 60, max: 2 },
  { id: 'wind', i: '🌬️', n: 'Wind turbine', d: 'Up to 4 ⚡ when it blows, day or night. Windier in autumn and winter.', p: 75, max: 1 },
  { id: 'batt', i: '🔋', n: 'Battery', d: 'Banks 6 ⚡ of spare power for still, dull days.', p: 50, max: 2 },
  { id: 'toilet', i: '🚽', n: 'Composting toilet', d: 'Better health each morning, and compost for the crops every other day.', p: 45, max: 1 },
  { id: 'filter', i: '🚰', n: 'Water filter', d: 'Clean water. Every drink quenches more.', p: 30, max: 1 }
];
