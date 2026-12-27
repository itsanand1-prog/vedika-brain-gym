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
/** Three throws of the same test, averaged. */
const trials = (key, label, unit = '', n = 3) => ({ type: 'trials', key, label, unit, n });
/** Faces, edges and corners of one shape. */
const triple = (key, label) => ({ type: 'triple', key, label, parts: ['Faces', 'Edges', 'Corners'] });
/** Average of the typed values, to one decimal place. */
export function avg(arr) { const v = (arr || []).map(num).filter((x) => x !== null); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; }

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
    unit: 'cm',
    bars: (res, pred) => [['Your guess', num(pred)], ['Try 1', num(res.try1)], ['Try 2', num(res.try2)]],
    find: (rec, all, pred) => {
      const a = num(rec.try1), b = num(rec.try2), p = num(pred);
      if (a === null || b === null) return { text: 'Add both heights to compare.', verdict: null };
      const d = b - a;
      const best = Math.max(a, b);
      return { text: `Try 2 was ${d === 0 ? 'the same height as' : `${Math.abs(d)} cm ${d > 0 ? 'taller' : 'shorter'} than`} try 1. You guessed ${p === null ? 'nothing' : p + ' cm'}; your best was ${best} cm.`, verdict: p !== null && Math.abs(p - best) <= 5 ? 'close' : 'far', numeric: true };
    },
    why: 'Triangles stop the tower from leaning, and a wide base keeps the weight inside its feet so it does not tip. Engineers test, change one thing, and test again, exactly as you did.',
  },
  balance: {
    predict: { q: '2 coins/pebbles on mark 3. On which mark will 1 coin/pebble balance them?', kind: 'number', unit: '' },
    record: [number('r1', 'Try 1: 2 on mark 3. Where did 1 balance?', 'mark'), number('r2', 'Try 2: 3 on mark 2. Where did 1 balance?', 'mark'), number('r3', 'Try 3: 1 on mark 4. Where did 2 balance?', 'mark')],
    unit: '',
    bars: (res) => [['Try 1', num(res.r1)], ['Try 2', num(res.r2)], ['Try 3', num(res.r3)]],
    find: (rec, all, pred) => {
      const r1 = num(rec.r1), r2 = num(rec.r2), r3 = num(rec.r3), p = num(pred);
      if (r1 === null) return { text: 'Add your marks to see the pattern.', verdict: null };
      const t = [`2 × 3 = 6 and 1 × ${r1} = ${r1}`];
      if (r2 !== null) t.push(`3 × 2 = 6 and 1 × ${r2} = ${r2}`);
      if (r3 !== null) t.push(`1 × 4 = 4 and 2 × ${r3} = ${2 * r3}`);
      const ok = r1 === 6 && (r2 === null || r2 === 6) && (r3 === null || r3 === 2);
      return { text: `${t.join('; ')}. ${ok ? 'Both sides make the same number every time.' : 'If a pair is off by a mark, the coins/pebbles may not weigh quite the same; try again.'}`, verdict: p === 6 ? 'close' : 'far', numeric: true };
    },
    why: 'Weight times distance from the middle must be the same on both sides. Half the weight balances at twice the distance. A shopkeeper\'s taraju and a see-saw both work this way.',
  },
  boom: {
    predict: { q: 'If the swing point moves closer to the end, will it need more coins/pebbles or fewer to stay level?', kind: 'choice', options: ['More', 'Fewer', 'The same'] },
    record: [number('p3', 'Swing point 3 cm from the end: coins/pebbles needed'), number('p4', 'Swing point 4 cm from the end: coins/pebbles needed'), number('p6', 'Swing point 6 cm from the end: coins/pebbles needed')],
    unit: '',
    bars: (res) => [['3 cm', num(res.p3)], ['4 cm', num(res.p4)], ['6 cm', num(res.p6)]],
    find: (rec) => {
      const a = num(rec.p3), b = num(rec.p6);
      if (a === null || b === null) return { text: 'Add the counts for 3 cm and 6 cm to compare.', verdict: null };
      return { text: `At 3 cm from the end it needed ${a}; at 6 cm it needed ${b}.`, verdict: a > b ? 'More' : a < b ? 'Fewer' : 'The same' };
    },
    why: 'The long arm is heavy and far from the swing point. With the swing point near the end, the short side is very short, so it needs more weight to balance the long side. Railway gates have a heavy short end so a small push lifts them.',
  },
  catapult: {
    predict: { q: 'Will the 9-stick block throw farther or shorter than the 3-stick block?', kind: 'choice', options: ['Farther', 'Shorter', 'The same'] },
    record: [trials('b3', 'Block of 3 sticks', 'cm'), trials('b6', 'Block of 6 sticks', 'cm'), trials('b9', 'Block of 9 sticks', 'cm')],
    unit: 'cm',
    bars: (res) => [['3 sticks', avg(res.b3)], ['6 sticks', avg(res.b6)], ['9 sticks', avg(res.b9)]],
    find: (rec) => {
      const a = avg(rec.b3), b = avg(rec.b9), c = avg(rec.b6);
      if (a === null || b === null) return { text: 'Add the throws for the 3-stick and 9-stick blocks.', verdict: null };
      return { text: `Average throw: 3 sticks ${a} cm${c !== null ? `, 6 sticks ${c} cm` : ''}, 9 sticks ${b} cm.`, verdict: b > a ? 'Farther' : b < a ? 'Shorter' : 'The same' };
    },
    why: 'A taller block lifts the arm higher, so it bends and stores more push before you let go. The average of three throws is fairer than one throw, because each throw is a little different.',
  },
  crane: {
    predict: { q: 'How many groups of coins/pebbles can the crane lift before it tips?', kind: 'number', unit: 'groups' },
    record: [number('without', 'Groups lifted before it tipped (no counterweight)', 'groups'), number('with', 'Groups lifted with the counterweight on', 'groups')],
    unit: 'groups',
    bars: (res, pred) => [['Your guess', num(pred)], ['No counterweight', num(res.without)], ['Counterweight', num(res.with)]],
    find: (rec, all, pred) => {
      const a = num(rec.without), b = num(rec.with), p = num(pred);
      if (a === null || b === null) return { text: 'Add both counts to compare.', verdict: null };
      return { text: `Without a counterweight it lifted ${a} group${a === 1 ? '' : 's'}; with the counterweight, ${b}. You guessed ${p === null ? 'nothing' : p}.`, verdict: p !== null && Math.abs(p - a) <= 1 ? 'close' : 'far', numeric: true };
    },
    why: 'The load at the tip of the boom tries to tip the crane over its front edge. Weight at the back pulls the other way and balances it, like a see-saw. Building-site cranes carry heavy blocks at the back for the same reason.',
  },
  grabber: {
    predict: { q: 'With 3 X\'s, how many cm longer will it get when you squeeze it?', kind: 'number', unit: 'cm' },
    record: [number('o2', '2 X\'s, open', 'cm'), number('s2', '2 X\'s, squeezed', 'cm'), number('o3', '3 X\'s, open', 'cm'), number('s3', '3 X\'s, squeezed', 'cm')],
    unit: 'cm',
    bars: (res) => [['2 X open', num(res.o2)], ['2 X squeezed', num(res.s2)], ['3 X open', num(res.o3)], ['3 X squeezed', num(res.s3)]],
    find: (rec, all, pred) => {
      const g2 = num(rec.s2) !== null && num(rec.o2) !== null ? num(rec.s2) - num(rec.o2) : null;
      const g3 = num(rec.s3) !== null && num(rec.o3) !== null ? num(rec.s3) - num(rec.o3) : null;
      const p = num(pred);
      if (g3 === null) return { text: 'Add the open and squeezed lengths for 3 X\'s.', verdict: null };
      return { text: `With 3 X's it got ${g3} cm longer${g2 !== null ? `; with 2 X's, ${g2} cm longer` : ''}. You guessed ${p === null ? 'nothing' : p + ' cm'}.`, verdict: p !== null && Math.abs(p - g3) <= 3 ? 'close' : 'far', numeric: true };
    },
    why: 'Each X opens by the same amount when you squeeze, so every X you add adds the same extra reach. A small move at the handles becomes a long move at the jaws, as in a scissor lift.',
  },
  windmill: {
    predict: { q: 'At which fan speed will the windmill lift the clip fastest?', kind: 'choice', options: ['Speed 1', 'Speed 2', 'Speed 3'] },
    record: [number('sp1', 'Speed 1: seconds to lift the clip', 's'), number('sp2', 'Speed 2: seconds to lift the clip', 's'), number('sp3', 'Speed 3: seconds to lift the clip', 's')],
    unit: 's',
    bars: (res) => [['Speed 1', num(res.sp1)], ['Speed 2', num(res.sp2)], ['Speed 3', num(res.sp3)]],
    find: (rec) => {
      const v = [1, 2, 3].map((i) => [i, num(rec['sp' + i])]).filter((x) => x[1] !== null);
      if (v.length < 2) return { text: 'Add at least two speeds to compare.', verdict: null };
      const best = v.slice().sort((a, b) => a[1] - b[1])[0];
      return { text: `${v.map(([i, s]) => `speed ${i}: ${s} s`).join(', ')}. Fastest: speed ${best[0]}.`, verdict: `Speed ${best[0]}` };
    },
    why: 'Faster air pushes harder on the slanted sails, so they turn faster and wind the thread in quicker. Wind turbines make more electricity in stronger wind for the same reason.',
  },
  car: {
    predict: { q: 'How far will the car go after 10 winds?', kind: 'number', unit: 'cm' },
    record: [number('w5', '5 winds: distance', 'cm'), number('w10', '10 winds: distance', 'cm'), number('w15', '15 winds: distance', 'cm')],
    unit: 'cm',
    bars: (res, pred) => [['Guess (10)', num(pred)], ['5 winds', num(res.w5)], ['10 winds', num(res.w10)], ['15 winds', num(res.w15)]],
    find: (rec, all, pred) => {
      const a = num(rec.w5), b = num(rec.w10), c = num(rec.w15), p = num(pred);
      if (b === null) return { text: 'Add the distance for 10 winds.', verdict: null };
      return { text: `5 winds: ${a ?? '–'} cm, 10 winds: ${b} cm, 15 winds: ${c ?? '–'} cm. You guessed ${p === null ? 'nothing' : p + ' cm'} for 10 winds.`, verdict: p !== null && Math.abs(p - b) <= Math.max(10, 0.2 * b) ? 'close' : 'far', numeric: true };
    },
    why: 'Winding twists and stretches the band, storing energy. More winds store more energy, so the car goes farther, until the band is fully stretched or the wheels slip.',
  },
  boat: {
    predict: { q: 'How many seconds will the boat take to cross the tub after 20 winds?', kind: 'number', unit: 's' },
    record: [number('t10', '10 winds: seconds to cross', 's'), number('t20', '20 winds: seconds to cross', 's'), number('t30', '30 winds: seconds to cross', 's')],
    unit: 's',
    bars: (res, pred) => [['Guess (20)', num(pred)], ['10 winds', num(res.t10)], ['20 winds', num(res.t20)], ['30 winds', num(res.t30)]],
    find: (rec, all, pred) => {
      const b = num(rec.t20), p = num(pred);
      if (b === null) return { text: 'Add the time for 20 winds.', verdict: null };
      return { text: `10 winds: ${num(rec.t10) ?? '–'} s, 20 winds: ${b} s, 30 winds: ${num(rec.t30) ?? '–'} s. You guessed ${p === null ? 'nothing' : p + ' s'} for 20 winds.`, verdict: p !== null && Math.abs(p - b) <= Math.max(2, 0.25 * b) ? 'close' : 'far', numeric: true };
    },
    why: 'The paddle pushes water backwards, and the water pushes the boat forwards. More winds keep the paddle turning longer and faster. Wood floats because it is lighter than the same amount of water.',
  },
  harmonica: {
    predict: { q: 'When you squeeze the middle, will the sound go higher or lower?', kind: 'choice', options: ['Higher', 'Lower', 'No change'] },
    record: [choice('squeeze', 'Squeeze the middle', ['Higher', 'Lower', 'No change']), choice('pads', 'Slide the pads closer together', ['Higher', 'Lower', 'No change']), choice('thin', 'Use a thinner band', ['Higher', 'Lower', 'No change'])],
    find: (rec) => {
      if (!rec.squeeze) return { text: 'Choose what you heard for each test.', verdict: null };
      return { text: `Squeezing the middle: ${rec.squeeze.toLowerCase()}. Pads closer: ${(rec.pads || '–').toLowerCase()}. Thinner band: ${(rec.thin || '–').toLowerCase()}.`, verdict: rec.squeeze };
    },
    why: 'Sound is a very fast shake. Squeezing makes the band tighter and the shaking part shorter, so it shakes faster and sounds higher. Sitar and veena players press strings to make them shorter for higher notes.',
  },
  shapes: {
    predict: { q: 'Which frame will stay firm when you push its top sideways?', kind: 'choice', options: ['The cube', 'The pyramid', 'Both', 'Neither'] },
    record: [triple('tet', 'Triangle pyramid'), triple('sqp', 'Square pyramid'), triple('cube', 'Cube'), triple('prism', 'Triangle prism'), choice('firm', 'The push test', ['The cube leaned, the pyramid stayed firm', 'Both stayed firm', 'Both leaned', 'The cube stayed firm, the pyramid leaned'])],
    find: (rec) => {
      const right = { tet: [4, 6, 4], sqp: [5, 8, 5], cube: [6, 12, 8], prism: [5, 9, 6] };
      const names = { tet: 'triangle pyramid', sqp: 'square pyramid', cube: 'cube', prism: 'triangle prism' };
      const ok = Object.keys(right).filter((k) => (rec[k] || []).map(num).join() === right[k].join());
      const wrong = Object.keys(right).filter((k) => (rec[k] || []).some((v) => num(v) !== null) && !ok.includes(k));
      const map = { 'The cube leaned, the pyramid stayed firm': 'The pyramid', 'Both stayed firm': 'Both', 'Both leaned': 'Neither', 'The cube stayed firm, the pyramid leaned': 'The cube' };
      let text = `${ok.length} of 4 shapes counted exactly right.`;
      if (wrong.length) text += ` Count again: ${wrong.map((k) => `${names[k]} has ${right[k][0]} faces, ${right[k][1]} edges and ${right[k][2]} corners`).join('; ')}.`;
      text += ' For every shape, corners + faces − edges = 2.';
      return { text, verdict: rec.firm ? map[rec.firm] : null };
    },
    why: 'A pyramid is made of triangles, and a triangle cannot change shape. A cube\'s faces are squares, which can squash into diamonds, so the cube leans until a slanting stick makes triangles.',
  },
  puzzles: {
    predict: { q: 'How many squares do you think are in the 3 by 3 shape (puzzle 6)?', kind: 'number', unit: 'squares' },
    record: [number('c1', 'Puzzle 1: squares you counted'), choice('p2', 'Puzzle 2', ['Solved', 'Not yet']), choice('p3', 'Puzzle 3', ['Solved', 'Not yet']), choice('p4', 'Puzzle 4', ['Solved', 'Not yet']), choice('p5', 'Puzzle 5', ['Solved', 'Not yet']), number('c6', 'Puzzle 6: squares you counted')],
    find: (rec, all, pred) => {
      const c1 = num(rec.c1), c6 = num(rec.c6), p = num(pred);
      const solved = ['p2', 'p3', 'p4', 'p5'].filter((k) => rec[k] === 'Solved').length;
      const t = [`Puzzle 1 has 5 squares (4 small and 1 big)${c1 === 5 ? ', and you found them all' : c1 !== null ? `; you counted ${c1}` : ''}.`,
        `Puzzle 6 has 14 squares (9 small, 4 middle and 1 big)${c6 === 14 ? ', and you found them all' : c6 !== null ? `; you counted ${c6}` : ''}.`,
        `You solved ${solved} of the 4 stick-move puzzles.`];
      return { text: t.join(' '), verdict: p !== null && Math.abs(p - 14) <= 1 ? 'close' : 'far', numeric: true };
    },
    why: 'Big squares hide inside small ones, so careful counters count by size: all the small squares first, then the middle ones, then the big one. Trying moves with real sticks is a good way to test an idea before deciding.',
  },
  chain: {
    predict: { q: 'How far (in cm) do you think the farthest stick will fly?', kind: 'number', unit: 'cm' },
    record: [number('n', 'Sticks in your chain'), choice('went', 'What happened when you let go?', ['The whole chain went off', 'It stopped part way']), number('far', 'Farthest stick from the chain', 'cm')],
    unit: 'cm',
    bars: (res, pred) => [['Your guess', num(pred)], ['Farthest stick', num(res.far)]],
    find: (rec, all, pred) => {
      const f = num(rec.far), p = num(pred), n = num(rec.n);
      if (f === null) return { text: 'Add how far the farthest stick flew.', verdict: null };
      return { text: `Your chain had ${n ?? '–'} sticks. ${rec.went || ''}. The farthest stick landed ${f} cm away; you guessed ${p === null ? 'nothing' : p + ' cm'}.`.replace(' . ', ' '), verdict: p !== null && Math.abs(p - f) <= Math.max(10, 0.3 * f) ? 'close' : 'far', numeric: true };
    },
    why: 'Every woven stick is bent, like a squeezed spring, and stores energy. When the end is let go, each stick springs straight and frees the next one, so the energy runs down the chain like falling dominoes.',
  },
};

/** True when she has typed enough to count as "recorded": 3 readings in each series, every throw, and every other box. */
export function recordComplete(id, res) {
  const sp = SPECS[id];
  if (!sp || !res) return false;
  return sp.record.every((f) => (f.type === 'series' ? filled(res[f.key]) >= 3 : f.type === 'trials' ? filled(res[f.key]) >= f.n : f.type === 'triple' ? filled(res[f.key]) >= 3 : f.type === 'number' ? num(res[f.key]) !== null : !!res[f.key]));
}
