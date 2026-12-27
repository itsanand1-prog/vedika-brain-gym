// 2. Number Echo: verbal span. Digits, letters or picture-words are spoken and
// shown one at a time; tap them back in order, or backwards at higher levels.
// Every fourth trial on forward levels is "Pack the bag": the list grows by
// one item each round and is repeated whole each time.
import { h, sleep, R } from '../util.js';
import { SPAN_LEVELS, SPAN_MAX, spanText } from './spans.js';
import { verdict, readyButton } from './engine.js';
import { say, voiceOn } from '../speech.js';

// Letters chosen to sound different when spoken; words are short picture words.
const KINDS = {
  digit: { keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], noun: 'numbers' },
  letter: { keys: ['F', 'H', 'J', 'K', 'L', 'M', 'Q', 'R', 'S'], noun: 'letters' },
  word: { keys: ['sun', 'cup', 'kite', 'fish', 'book', 'tree', 'ball', 'star', 'drum'], noun: 'words',
    pic: { sun: '☀️', cup: '☕', kite: '🪁', fish: '🐟', book: '📕', tree: '🌳', ball: '⚽', star: '⭐', drum: '🥁' } },
};
const BAG = { keys: ['shirt', 'cap', 'shoes', 'book', 'teddy', 'torch', 'umbrella', 'apple', 'brush'],
  pic: { shirt: '👕', cap: '🧢', shoes: '👟', book: '📕', teddy: '🧸', torch: '🔦', umbrella: '☂️', apple: '🍎', brush: '🪥' } };
const PLACES = ['the beach', 'the hills', 'Grandma\'s house', 'a picnic', 'the zoo', 'a camp'];
const face = (K, x) => (K.pic ? `${K.pic[x]} ${x}` : x);

export async function spanTrial(n, back, area, { rate = 1, kind = 'digit' } = {}) {
  const K = KINDS[kind];
  const msg = h('div.game-msg', back ? `Listen. Then tap the ${K.noun} BACKWARDS.` : 'Listen and watch.');
  const show = h('div.echo-show', '');
  const typed = h('div.echo-typed', '');
  const pad = h('div.keypad');
  area.append(msg, show, typed, pad);
  await readyButton(area, 'Ready');
  const seq = [];
  while (seq.length < n) { const d = R.pick(K.keys); if (d !== seq[seq.length - 1]) seq.push(d); }
  await sleep(300);
  for (const d of seq) {
    show.textContent = face(K, d);
    show.classList.add('pop');
    const t = performance.now();
    if (voiceOn()) await say(String(d), { rate: 1.1 * rate });
    const left = 900 / rate - (performance.now() - t);
    if (left > 0) await sleep(left);
    show.textContent = ''; show.classList.remove('pop');
    await sleep(220);
  }
  msg.textContent = back ? 'Tap them backwards.' : 'Tap them in order.';
  const want = back ? seq.slice().reverse() : seq;
  const got = [];
  const t0 = performance.now();
  await new Promise((res) => {
    const render = () => { typed.textContent = got.map((x) => face(K, x)).join(' ') || ' '; ok.disabled = got.length !== n; };
    if (K.pic) pad.classList.add('keypad-words');
    for (const d of K.keys) pad.appendChild(h('button.key', { type: 'button', onclick: () => { if (got.length < n) { got.push(d); render(); } } }, face(K, d)));
    pad.appendChild(h('button.key.key-del', { type: 'button', 'aria-label': 'delete', onclick: () => { got.pop(); render(); } }, '⌫'));
    const ok = h('button.key.key-ok', { type: 'button', onclick: () => res() }, 'OK');
    pad.appendChild(ok);
    render();
  });
  const correct = got.every((d, i) => d === want[i]) && got.length === want.length;
  if (!correct) show.textContent = want.map((x) => face(K, x)).join(' ');
  await verdict(area, correct, correct ? 500 : 1300);
  return { correct, rt: (performance.now() - t0) / n };
}

/** Pack the bag: the list grows by one each round; tap the whole list each time. Correct if all n are packed. */
export async function packBag(n, area) {
  const place = R.pick(PLACES);
  const items = R.sample(BAG.keys, Math.min(n, BAG.keys.length));
  const msg = h('div.game-msg', `Pack the bag! We are going to ${place}.`);
  const show = h('div.echo-show', '');
  const typed = h('div.echo-typed', '');
  const pad = h('div.keypad.keypad-words');
  area.append(msg, show, typed, pad);
  await readyButton(area, 'Ready');
  const t0 = performance.now();
  let ok = true, packed = 0;
  for (let len = 2; len <= items.length && ok; len++) {
    const add = len === 2 ? items.slice(0, 2) : [items[len - 1]];
    msg.textContent = len === 2 ? `We are going to ${place}. Pack these:` : 'Add one more:';
    for (const x of add) {
      show.textContent = face(BAG, x); show.classList.add('pop');
      await say((len === 2 ? '' : 'and ') + 'a ' + x, { rate: 1.05 });
      await sleep(700);
      show.textContent = ''; show.classList.remove('pop'); await sleep(200);
    }
    msg.textContent = `Now tap all ${len} things in order.`;
    const got = [];
    await new Promise((res) => {
      pad.replaceChildren();
      typed.textContent = ' ';
      const render = () => { typed.textContent = got.map((x) => face(BAG, x)).join(' ') || ' '; okb.disabled = got.length !== len; };
      for (const d of BAG.keys) pad.appendChild(h('button.key', { type: 'button', onclick: () => { if (got.length < len) { got.push(d); render(); } } }, face(BAG, d)));
      pad.appendChild(h('button.key.key-del', { type: 'button', 'aria-label': 'delete', onclick: () => { got.pop(); render(); } }, '⌫'));
      const okb = h('button.key.key-ok', { type: 'button', onclick: () => res() }, 'OK');
      pad.appendChild(okb);
      render();
    });
    ok = got.length === len && got.every((x, i) => x === items[i]);
    if (ok) packed = len;
    else show.textContent = items.slice(0, len).map((x) => face(BAG, x)).join(' ');
    pad.replaceChildren();
  }
  const correct = ok && packed === items.length;
  msg.textContent = correct ? `All ${packed} things packed!` : `You packed ${packed} things in a row.`;
  await verdict(area, correct, correct ? 600 : 1500);
  return { correct, rt: (performance.now() - t0) / Math.max(1, items.length) };
}

let trialNo = 0;
export default {
  id: 'numberecho', name: 'Number Echo', icon: '🔢', skill: 'Listening memory (verbal working memory)',
  maxLevel: SPAN_MAX,
  review: true, // short trials: can take a Quick review round
  intro: 'You will hear and see numbers, letters or words. Tap them back in the same order. Later you tap them backwards. Sometimes you pack a bag that grows one thing at a time.',
  describe: spanText,
  async trial(level, area) {
    const { n, back } = SPAN_LEVELS[level];
    trialNo++;
    if (!back && level >= 2 && trialNo % 4 === 0) return packBag(n, area);
    const kind = R.pick(back ? ['digit', 'digit', 'letter'] : ['digit', 'letter', 'word']);
    return spanTrial(n, back, area, { kind });
  },
};
