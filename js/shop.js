// The pet shop catalogue. The first 8 items are the originals (same ids and prices,
// so anything already bought stays). New items come in batches of 6: batch 1 at
// launch, then one batch every 10 completed sessions. Toys belong to one animal
// and show once she has that animal (now or in the Friends garden).
//
// Prices: a daily session earns about 9 stars on most days (1 per block, 3 at the
// end) and about 13 on Logic Grid or Beaver Lab days, so about 10 a session on
// average before extras (Learn, treasure, mocks). New items cost 30 to 60 stars,
// about 39 on average: one item every 3 to 4 sessions.

export const BATCH_EVERY = 10;
export const KIND_NAMES = { hat: 'Hats', glasses: 'Glasses', nest: 'Home', bg: 'Backgrounds', toy: 'Toys' };

const B = (batch, list) => list.map(([id, kind, name, cost]) => ({ id, kind, name, cost, batch }));

export const SHOP = [
  // originals
  ...B(0, [
    ['hat-party', 'hat', 'Party hat', 15], ['hat-cap', 'hat', 'Cricket cap', 25], ['hat-flower', 'hat', 'Flower crown', 35], ['hat-crown', 'hat', 'Gold crown', 80],
    ['nest-flowers', 'nest', 'Flowers', 20], ['nest-bunting', 'nest', 'Bunting', 30], ['nest-lantern', 'nest', 'Lantern', 45], ['nest-stars', 'nest', 'Star lights', 60],
  ]),
  ...B(1, [['hat-wizard', 'hat', 'Wizard hat', 40], ['glasses-round', 'glasses', 'Round glasses', 30], ['bg-sunrise', 'bg', 'Sunrise', 35], ['home-balloons', 'nest', 'Balloons', 30], ['hat-beanie', 'hat', 'Woolly cap', 30], ['bg-night', 'bg', 'Night sky', 45]]),
  ...B(2, [['glasses-star', 'glasses', 'Star glasses', 40], ['home-plant', 'nest', 'Potted plant', 30], ['bg-rainbow', 'bg', 'Rainbow', 50], ['hat-tophat', 'hat', 'Top hat', 45], ['home-kite', 'nest', 'Kite', 35], ['bg-beach', 'bg', 'Beach', 40]]),
  ...B(3, [['hat-chef', 'hat', 'Chef hat', 35], ['glasses-heart', 'glasses', 'Heart glasses', 40], ['bg-forest', 'bg', 'Forest', 40], ['home-pinwheel', 'nest', 'Pinwheel', 30], ['hat-pirate', 'hat', 'Pirate hat', 50], ['bg-snow', 'bg', 'Snowy day', 40]]),
  ...B(4, [['glasses-sun', 'glasses', 'Sunglasses', 45], ['home-fairylights', 'nest', 'Fairy lights', 50], ['bg-desert', 'bg', 'Desert', 40], ['hat-sunhat', 'hat', 'Sun hat', 35], ['bg-underwater', 'bg', 'Under the sea', 55], ['home-mushrooms', 'nest', 'Mushrooms', 35]]),
  ...B(5, [['hat-gradcap', 'hat', 'Graduation cap', 55], ['glasses-goggles', 'glasses', 'Swim goggles', 40], ['bg-space', 'bg', 'Outer space', 60], ['home-fence', 'nest', 'Little fence', 35], ['hat-bow', 'hat', 'Big bow', 30], ['bg-hills', 'bg', 'Green hills', 35]]),
  ...B(6, [['hat-tiara', 'hat', 'Tiara', 60], ['glasses-square', 'glasses', 'Square glasses', 35], ['bg-garden', 'bg', 'Flower garden', 45], ['home-flag', 'nest', 'Little flag', 30], ['hat-helmet', 'hat', 'Space helmet', 60], ['bg-clouds', 'bg', 'Clouds', 35]]),
  // toys, one set per animal
  ...[
    ['bird', [['toy-seedbell', 'Seed bell', 30], ['toy-mirror', 'Little mirror', 35], ['toy-feather', 'Feather', 30]]],
    ['puppy', [['toy-bone', 'Bone', 30], ['toy-ball', 'Ball', 30], ['toy-rope', 'Rope toy', 35]]],
    ['kitten', [['toy-yarn', 'Ball of wool', 30], ['toy-mouse', 'Toy mouse', 35], ['toy-fish', 'Toy fish', 30]]],
    ['turtle', [['toy-lettuce', 'Lettuce leaf', 30], ['toy-pebbles', 'Pebble tower', 35], ['toy-boat', 'Toy boat', 40]]],
    ['elephant', [['toy-bucket', 'Water bucket', 35], ['toy-peanuts', 'Peanut bag', 30], ['toy-drum', 'Drum', 40]]],
  ].flatMap(([animal, list]) => list.map(([id, name, cost]) => ({ id, kind: 'toy', name, cost, batch: 0, animal }))),
];
export const ITEM = Object.fromEntries(SHOP.map((it) => [it.id, it]));
export const LAST_BATCH = Math.max(...SHOP.map((it) => it.batch));

/** Batches open now: batch 1 at once, then one more every 10 sessions. */
export function openBatches(sessionsDone) {
  return Math.min(LAST_BATCH, 1 + Math.floor((sessionsDone || 0) / BATCH_EVERY));
}
/** Animals she has had: the current pet and everyone in the Friends garden. */
export function animalsHad(r) {
  return new Set([(r.pet && r.pet.kind) || 'bird', ...(r.garden || []).map((g) => g.kind)]);
}
/** Items she can see in the shop now. */
export function shopItems(r) {
  const open = openBatches(r.sessionsDone);
  const had = animalsHad(r);
  return SHOP.filter((it) => (it.animal ? had.has(it.animal) : it.batch <= open));
}
/** Items she has not seen in the shop yet. Older saved states have seen the 8 originals. */
export function newItems(r) {
  if (!Array.isArray(r.seenItems)) r.seenItems = SHOP.filter((it) => it.batch === 0 && !it.animal).map((it) => it.id);
  const seen = new Set(r.seenItems);
  return shopItems(r).filter((it) => !seen.has(it.id));
}
export function markSeen(r) {
  r.seenItems = shopItems(r).map((it) => it.id);
}
/** Sessions until the next batch opens, or null when all are open. */
export function nextBatchIn(r) {
  const open = openBatches(r.sessionsDone);
  if (open >= LAST_BATCH) return null;
  return open * BATCH_EVERY - (r.sessionsDone || 0);
}
