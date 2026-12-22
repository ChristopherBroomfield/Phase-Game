// Trophies (stage 9): each one is a test of the save, so old saves earn what they already have.
import { S, P, rt, hooks, FISH, SEAFISH, stats as st } from './game';
import { RECIPES } from './data';

export interface Ach {
  id: string; g: string; i: string; n: string; d: string; secret?: 1;
  /** Progress towards it as [have, need]. */
  p: () => [number, number];
}

const has = (b: boolean): [number, number] => [b ? 1 : 0, 1];
const n = (o: Record<string, any> | undefined) => Object.keys(o || {}).length;
/** Every fish in the book: pond, sea and pot catches (the boot and seaweed don't count). */
export const BOOK = [...FISH, ...SEAFISH].filter(f => f[2]).map(f => f[0]).concat(['crab', 'lobster']);
const FISHES = [...FISH, ...SEAFISH].filter(f => f[2]).map(f => f[0]);

export const ACH: Ach[] = [
  { id: 'harv1', g: 'Farming', i: '🥔', n: 'First harvest', d: 'Harvest any crop.', p: () => [Math.min(1, st().harv), 1] },
  { id: 'harv100', g: 'Farming', i: '🧺', n: 'Green fingers', d: 'Harvest 100 crops.', p: () => [Math.min(100, st().harv), 100] },
  { id: 'kinds', g: 'Farming', i: '🌾', n: 'Full larder', d: 'Harvest potatoes, carrots and wheat.', p: () => [n(st().kinds), 3] },
  { id: 'dry', g: 'Home', i: '🛖', n: 'Dry at last', d: 'Patch up the leaky shack.', p: () => has(S.home.lvl >= 2) },
  { id: 'cottage', g: 'Home', i: '🏡', n: 'Cosy cottage', d: 'Turn the shack into a cosy cottage.', p: () => [Math.min(4, S.home.lvl) - 1, 3] },
  { id: 'chef', g: 'Home', i: '🍰', n: 'Head chef', d: 'Make every recipe once.', p: () => [RECIPES.filter(r => st().cooked[r.id]).length, RECIPES.length] },
  { id: 'paddock', g: 'Animals', i: '🐄', n: 'Full paddock', d: 'Keep sheep, a cow and a horse.', p: () => [['sheep', 'cow', 'horse'].filter(k => S.animals.some(a => a.k == k)).length, 3] },
  { id: 'ride', g: 'Animals', i: '🐴', n: 'Saddle up', d: 'Ride your horse.', p: () => has(st().rides > 0) },
  { id: 'bff', g: 'Neighbours', i: '💛', n: 'Best friends', d: 'Become best friends with a neighbour.', p: () => [Math.max(0, ...S.npcs.map(x => x.f)), 10] },
  { id: 'help', g: 'Neighbours', i: '🤝', n: 'Helping hand', d: 'Finish 5 neighbour requests.', p: () => [Math.min(5, st().reqs), 5] },
  { id: 'coffee', g: 'Neighbours', i: '☕', n: 'Coffee round', d: 'Have coffee with every neighbour.', p: () => [S.npcs.filter(x => S.met && S.met[x.id]).length, S.npcs.length] },
  { id: 'fish1', g: 'Fishing', i: '🎣', n: 'First bite', d: 'Catch a fish.', p: () => has(FISHES.some(k => S.caught[k])) },
  { id: 'gold', g: 'Fishing', i: '🐡', n: 'Golden carp', d: 'Catch the golden carp.', p: () => has(!!S.caught.goldcarp) },
  { id: 'book', g: 'Fishing', i: '📘', n: 'Every fish in the book', d: 'Catch every fish in the pond and the bay, and both pot catches.', p: () => [BOOK.filter(k => S.caught[k]).length, BOOK.length] },
  { id: 'clean', g: 'Fishing', i: '🎯', n: 'Clean catch', d: 'Land a golden carp or an octopus without a single miss.', secret: 1, p: () => has(!!st().clean) },
  { id: 'lobster', g: 'Fishing', i: '🦞', n: 'Fine dining', d: 'Haul a lobster from a pot.', secret: 1, p: () => has(!!S.caught.lobster) },
  { id: 'bottles', g: 'Bay', i: '🍾', n: 'Message in a bottle', d: 'Throw 10 bottles back.', p: () => [Math.min(10, S.bottles || 0), 10] },
  { id: 'octopus', g: 'Bay', i: '🐙', n: 'Eight arms', d: 'Catch an octopus.', secret: 1, p: () => has(!!S.caught.octopus) },
  { id: 'trip', g: 'City', i: '🚂', n: 'Day tripper', d: 'Take the train to the city.', p: () => has(st().trips > 0) },
  { id: 'last', g: 'City', i: '🌙', n: 'Last orders', d: 'Get sent home on the last train.', secret: 1, p: () => has(st().last > 0) },
  { id: 'grid', g: 'Power', i: '⚡', n: 'Off grid', d: 'Own a solar panel and a wind turbine.', p: () => [(S.home.solar ? 1 : 0) + (S.home.wind ? 1 : 0), 2] }
];

export const earned = () => ACH.filter(a => S.ach && S.ach[a.id]).length;
const done = (a: Ach) => { const [h, need] = a.p(); return h >= need; };

/** Unlock anything newly earned. The first check on a save (an old save, or a new game) is quiet. */
export function checkAch() {
  if (!rt.started || !S) return;
  if (!S.ach) {
    S.ach = {};
    let k = 0;
    for (const a of ACH) if (done(a)) { S.ach[a.id] = S.day; k++; }
    if (k) hooks.toast('🏆 You have already earned ' + k + ' troph' + (k == 1 ? 'y' : 'ies') + '. See them in your 🎒 bag.');
    return;
  }
  for (const a of ACH) {
    if (S.ach[a.id] || !done(a)) continue;
    S.ach[a.id] = S.day;
    hooks.toast('🏆 Trophy: ' + a.n + (a.secret ? ' (a secret one!)' : ''));
    hooks.burst('sparkle', P.x, P.y);
  }
}
