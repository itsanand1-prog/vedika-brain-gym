// Build projects (Prasad, 27 Dec 2026): what she predicts, what she records, and how the result
// is worked out for each build. Drawings and step texts are in data.js.
// Loads are groups of coins/pebbles: 10 groups of 5, always added in the same order.

export const GROUPS = 10;
export const BRIDGE_IDS = ['beam', 'truss', 'arch', 'cantilever', 'suspension'];
export const MACHINE_IDS = ['balance', 'boom', 'catapult', 'crane', 'grabber', 'windmill', 'car', 'boat'];
export const SOUND_SHAPE_IDS = ['harmonica', 'shapes', 'puzzles', 'chain'];

const num = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
/** Sag after group g (1-based): the value typed for g, or null. */
export const sagAt = (arr, g) => num((arr || [])[g - 1]);
const filled = (arr) => (arr || []).filter((v) => num(v) !== null).length;
/** The largest group where every series given has a value. */
export function commonGroup(list) {
  for (let g = GROUPS; g >= 1; g--) if (list.every((a) => sagAt(a, g) !== null)) return g;
  return 0;
}
const mm = (v) => `${v} mm`;

/** A series of 10 sag readings (mm), one after each group of coins/pebbles. */
const series = (key, label) => ({ type: 'series', key, label });
const number = (key, label, unit = '') => ({ type: 'number', key, label, unit });
const choice = (key, label, options) => ({ type: 'choice', key, label, options });

/** Bridge compared with the week 1 flat deck. */
function vsFlat(id, key, name) {
  return (rec, all) => {
    const mine = rec[key], flat = all.beam && all.beam.res && all.beam.res.flat;
    if (!flat || !filled(flat)) return { text: `Your ${name} readings are saved. The week 1 flat deck has no readings to compare with.`, verdict: null };
    const g = commonGroup([mine, flat]);
    if (!g) return { text: 'Add readings for the same groups to compare.', verdict: null };
    const a = sagAt(mine, g), b = sagAt(flat, g);
    const less = a < b ? 'Less than the flat deck' : a > b ? 'More than the flat deck' : 'The same';
    const text = `After group ${g}: the ${name} sagged ${mm(a)}, the flat deck from week 1 sagged ${mm(b)}.` + (a < b && a > 0 ? ` That is ${Math.round((b / a) * 10) / 10} times less.` : '');
    return { text, verdict: less };
  };
}

export const SPECS = {
  beam: {
    predict: { q: 'Which deck will sag less with 4 groups of coins/pebbles?', kind: 'choice', options: ['Flat', 'On its edge', 'Both the same'] },
    record: [series('flat', 'Flat deck'), series('edge', 'Deck on its edge')],
    chart: [['beam', 'flat', 'Flat deck'], ['beam', 'edge', 'On its edge']],
    find: (rec) => {
      const g = commonGroup([rec.flat, rec.edge]);
      if (!g) return { text: 'Add readings for the same groups in both decks to compare.', verdict: null };
      const a = sagAt(rec.flat, g), b = sagAt(rec.edge, g);
      return { text: `After group ${g}: flat ${mm(a)}, on its edge ${mm(b)}.`, verdict: b < a ? 'On its edge' : a < b ? 'Flat' : 'Both the same' };
    },
    why: 'A stick standing on its edge is deeper from top to bottom. Its top has to squash and its bottom has to stretch before it can bend, and wood resists both. That is why real bridge beams are tall, not flat.',
  },
  truss: {
    predict: { q: 'Will the truss bridge sag more or less than the flat deck from week 1?', kind: 'choice', options: ['Less than the flat deck', 'More than the flat deck', 'The same'] },
    record: [choice('squish', 'Squish test: which one changed shape?', ['The square', 'The triangle', 'Both', 'Neither']), series('s', 'Truss bridge')],
    chart: [['beam', 'flat', 'Flat deck (week 1)'], ['truss', 's', 'Truss']],
    find: vsFlat('truss', 's', 'truss'),
    why: 'A triangle cannot change shape unless one of its sticks gets longer or shorter. The post and the slanting sticks pass the weight from the middle up and out to the ends, so the bottom stick bends much less.',
  },
  arch: {
    predict: { q: 'Will the deck sag more or less with the arch under it?', kind: 'choice', options: ['Less than the flat deck', 'More than the flat deck', 'The same'] },
    record: [series('s', 'Deck on the arch'), choice('apart', 'When you moved the books apart', ['The arch flattened and dropped', 'Nothing changed'])],
    chart: [['beam', 'flat', 'Flat deck (week 1)'], ['arch', 's', 'Deck on the arch']],
    find: vsFlat('arch', 's', 'deck on the arch'),
    why: 'The arch turns the downward push into a sideways push on its feet. The books push back, so the arch holds its shape. When the books move apart, nothing pushes back and the arch flattens.',
  },
  cantilever: {
    predict: { q: 'How many coins/pebbles can one arm hold at its tip with no book on its back end?', kind: 'number', unit: 'coins/pebbles' },
    record: [number('tipNo', 'Coins/pebbles in the cap when the arm tipped (no book)'), choice('tipBook', 'With the heavy book on', ['It held them all', 'It tipped too']), series('bridge', 'Full bridge, books on')],
    chart: [['beam', 'flat', 'Flat deck (week 1)'], ['cantilever', 'bridge', 'Cantilever']],
    find: (rec, all, pred) => {
      const t = num(rec.tipNo);
      const a = vsFlat('cantilever', 'bridge', 'cantilever bridge')(rec, all).text;
      if (t === null) return { text: a, verdict: null };
      const p = num(pred);
      const close = p !== null && Math.abs(p - t) <= 1;
      return { text: `With no book, the arm tipped with ${t} in the cap. You guessed ${p === null ? 'nothing' : p}. ${a}`, verdict: close ? 'close' : 'far', numeric: true };
    },
    why: 'The arm is like a see-saw on the edge of the book pile. The heavy book on the back end balances the weight at the tip. Howrah Bridge holds its arms out the same way.',
  },
  suspension: {
    predict: { q: 'Will the hung deck sag more or less than the flat deck from week 1?', kind: 'choice', options: ['Less than the flat deck', 'More than the flat deck', 'The same'] },
    record: [series('deck', 'Suspension bridge')],
    chart: [['beam', 'flat', 'Flat'], ['beam', 'edge', 'On edge'], ['truss', 's', 'Truss'], ['arch', 's', 'Arch'], ['cantilever', 'bridge', 'Cantilever'], ['suspension', 'deck', 'Suspension']],
    find: (rec, all) => {
      const base = vsFlat('suspension', 'deck', 'suspension bridge')(rec, all);
      const list = [['beam', 'flat', 'flat deck'], ['beam', 'edge', 'deck on its edge'], ['truss', 's', 'truss'], ['arch', 's', 'arch'], ['cantilever', 'bridge', 'cantilever'], ['suspension', 'deck', 'suspension']]
        .map(([id, k, n]) => [n, id === 'suspension' ? rec[k] : all[id] && all[id].res && all[id].res[k]]).filter(([, a]) => a && filled(a));
      const g = commonGroup(list.map(([, a]) => a));
      if (list.length < 2 || !g) return base;
      const best = list.slice().sort((x, y) => sagAt(x[1], g) - sagAt(y[1], g))[0];
      return { text: `${base.text} Of all your bridges, the ${best[0]} sagged least after group ${g} (${mm(sagAt(best[1], g))}).`, verdict: base.verdict };
    },
    why: 'The weight pulls on the cables. The cables pull on the tower tops, and the towers push the weight down into the table. Strings are very strong when pulled, so the deck needs much less help.',
  },
  tower: {
    predict: { q: 'How tall do you think your tower will be?', kind: 'number', unit: 'cm' },
    record: [number('try1', 'Try 1 height', 'cm'), choice('change', 'The one thing you changed', ['Wider base', 'More slanting braces', 'One more layer', 'Something else']), number('try2', 'Try 2 height', 'cm')],
    bars: [['pred', 'Your guess'], ['try1', 'Try 1'], ['try2', 'Try 2']],
    find: (rec, all, pred) => {
      const a = num(rec.try1), b = num(rec.try2), p = num(pred);
      if (a === null || b === null) return { text: 'Add both heights to compare.', verdict: null };
      const d = b - a;
      const best = Math.max(a, b);
      return { text: `Try 2 was ${d === 0 ? 'the same height as' : `${Math.abs(d)} cm ${d > 0 ? 'taller' : 'shorter'} than`} try 1. You guessed ${p === null ? 'nothing' : p + ' cm'}; your best was ${best} cm.`, verdict: p !== null && Math.abs(p - best) <= 5 ? 'close' : 'far', numeric: true };
    },
    why: 'Triangles stop the tower from leaning, and a wide base keeps the weight inside its feet so it does not tip. Engineers test, change one thing, and test again, exactly as you did.',
  },
};

/** True when she has typed enough to count as "recorded": 3 readings in each series and every other box. */
export function recordComplete(id, res) {
  const sp = SPECS[id];
  if (!sp || !res) return false;
  return sp.record.every((f) => (f.type === 'series' ? filled(res[f.key]) >= 3 : f.type === 'number' ? num(res[f.key]) !== null : !!res[f.key]));
}
