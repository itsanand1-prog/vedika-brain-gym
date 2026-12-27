// Ear Spy: listening for one word. The bird says a stream of words; tap the ear
// each time the target word is heard. Look-alike sounds come in step by step:
// unrelated words, then the same first sound, then rhymes, then words that differ
// by one sound. The pace rises within each kind. Principle: sustained listening
// attention and sound discrimination (Fast ForWord review, 27 Dec 2026). All
// word lists are original.
import { h, sleep, R } from '../util.js';
import { verdict, readyButton } from './engine.js';
import { say, stop, speechAvailable } from '../speech.js';

// t: target; first: same first sound; rhyme: same ending; near: one sound different
export const FAMILIES = [
  { t: 'cat', first: ['cup', 'cake', 'kite', 'comb', 'coat'], rhyme: ['hat', 'bat', 'mat', 'rat', 'fat'], near: ['cut', 'cot', 'kit', 'cap', 'cab'] },
  { t: 'pin', first: ['pot', 'park', 'pear', 'purse', 'pillow'], rhyme: ['tin', 'bin', 'win', 'fin', 'thin'], near: ['pen', 'pan', 'pit', 'pig', 'pill'] },
  { t: 'sun', first: ['sock', 'sand', 'salt', 'seal', 'soap'], rhyme: ['bun', 'fun', 'run', 'gun', 'ton'], near: ['sin', 'sub', 'sung', 'sum'] },
  { t: 'fan', first: ['fox', 'fork', 'fish', 'feet', 'fog'], rhyme: ['man', 'can', 'pan', 'van', 'ran'], near: ['fun', 'fin', 'fat', 'fang', 'fad'] },
  { t: 'bed', first: ['ball', 'box', 'bell', 'boat', 'bird'], rhyme: ['red', 'fed', 'led', 'shed', 'sled'], near: ['bad', 'bid', 'bud', 'bet', 'beg'] },
  { t: 'dog', first: ['duck', 'door', 'doll', 'desk', 'drum'], rhyme: ['log', 'fog', 'frog', 'hog', 'jog'], near: ['dig', 'dug', 'dot', 'dock'] },
  { t: 'map', first: ['milk', 'moon', 'mouse', 'mango', 'mud'], rhyme: ['cap', 'tap', 'lap', 'nap', 'clap'], near: ['mop', 'man', 'mat', 'mad'] },
  { t: 'ring', first: ['rose', 'rice', 'road', 'rope', 'rain'], rhyme: ['king', 'sing', 'wing', 'swing', 'thing'], near: ['rang', 'rung', 'rich', 'rim'] },
  { t: 'leaf', first: ['lamp', 'lion', 'lock', 'lake', 'leg'], rhyme: ['beef', 'reef', 'chief', 'thief'], near: ['loaf', 'life', 'lease', 'leap'] },
  { t: 'boat', first: ['bag', 'bus', 'bean', 'book', 'bench'], rhyme: ['coat', 'goat', 'note', 'vote', 'float'], near: ['bone', 'boot', 'bait', 'bowl'] },
  { t: 'hen', first: ['hat', 'horse', 'hill', 'hand', 'house'], rhyme: ['ten', 'pen', 'den', 'men', 'when'], near: ['ham', 'him', 'hem', 'head'] },
  { t: 'top', first: ['tent', 'tiger', 'toy', 'tree', 'tooth'], rhyme: ['mop', 'hop', 'shop', 'stop', 'drop'], near: ['tap', 'tip', 'tot', 'toss'] },
];

// kind of look-alike, words per stream, targets per stream, milliseconds per word, false taps allowed
export const ES_LEVELS = [null,
  { kind: 'other', n: 10, k: 2, gap: 1200, fa: 0, label: 'Different words' },
  { kind: 'other', n: 12, k: 3, gap: 950, fa: 0, label: 'Different words, faster' },
  { kind: 'first', n: 12, k: 3, gap: 1100, fa: 0, label: 'Same first sound' },
  { kind: 'first', n: 12, k: 3, gap: 900, fa: 0, label: 'Same first sound, faster' },
  { kind: 'rhyme', n: 12, k: 3, gap: 1100, fa: 0, label: 'Rhyming words' },
  { kind: 'rhyme', n: 14, k: 4, gap: 900, fa: 0, label: 'Rhyming words, faster' },
  { kind: 'near', n: 12, k: 3, gap: 1150, fa: 1, label: 'One sound different' },
  { kind: 'near', n: 14, k: 3, gap: 950, fa: 1, label: 'One sound different, faster' },
  { kind: 'near', n: 16, k: 4, gap: 850, fa: 0, label: 'One sound different, fastest' },
];

const ending = (w) => w.replace(/^[^aeiou]+/, '');
/** Words that share neither the first letter nor the ending with the target. */
function otherWords(f) {
  const all = FAMILIES.filter((g) => g !== f).flatMap((g) => [g.t, ...g.first, ...g.rhyme]);
  return [...new Set(all)].filter((w) => w[0] !== f.t[0] && ending(w) !== ending(f.t));
}

/** A stream: { target, words: [...], isT: [...] }. Targets never come first or back to back. */
export function buildStream(level, r = R) {
  const L = ES_LEVELS[level];
  const f = r.pick(FAMILIES);
  const pool = L.kind === 'other' ? otherWords(f) : f[L.kind].concat(L.kind === 'near' ? r.sample(f.rhyme, 2) : []);
  const slots = [];
  for (let i = 1; i < L.n; i++) slots.push(i);
  let pos = [];
  for (let tries = 0; tries < 50; tries++) {
    pos = r.sample(slots, L.k).sort((a, b) => a - b);
    if (pos.every((p, j) => j === 0 || p - pos[j - 1] > 1)) break;
  }
  const words = [], isT = [];
  let last = '';
  for (let i = 0; i < L.n; i++) {
    if (pos.includes(i)) { words.push(f.t); isT.push(true); last = f.t; continue; }
    let w = r.pick(pool);
    for (let k = 0; k < 5 && w === last; k++) w = r.pick(pool);
    words.push(w); isT.push(false); last = w;
  }
  return { target: f.t, words, isT };
}

/** Score taps (a list of word indexes, one per word at most). */
export function scoreStream(stream, taps, level) {
  const L = ES_LEVELS[level];
  const set = new Set(taps);
  let hits = 0, misses = 0, fa = 0;
  stream.isT.forEach((t, i) => { if (t) { if (set.has(i)) hits++; else misses++; } else if (set.has(i)) fa++; });
  return { hits, misses, fa, correct: misses === 0 && fa <= L.fa };
}

export async function earTrial(level, area, r = R) {
  const L = ES_LEVELS[level];
  const s = buildStream(level, r);
  const voice = speechAvailable();
  const show = h('div.es-word', '');
  const dots = h('div.es-dots', s.words.map(() => h('i')));
  const ear = h('button.btn.btn-teal.btn-lg.es-ear', { type: 'button', 'aria-label': 'I heard it' }, '👂 Heard it!');
  const msg = h('div.game-msg', h('span', 'Listen for: '), h('b.es-target', s.target));
  area.append(msg, show, dots, ear);
  ear.disabled = true;
  say(`Listen for ${s.target}. Tap the ear every time you hear ${s.target}.`, { force: true });
  await readyButton(area, 'Ready');
  stop();
  await sleep(400);
  const taps = [];
  let cur = -1, curAt = 0;
  const onTap = () => {
    // a tap just after a word ends still belongs to it when that word was the target
    let i = cur;
    if (i > 0 && performance.now() - curAt < 300 && s.isT[i - 1] && !taps.includes(i - 1)) i = i - 1;
    if (i >= 0 && !taps.includes(i)) { taps.push(i); ear.classList.add('pressed'); setTimeout(() => ear.classList.remove('pressed'), 180); }
  };
  ear.addEventListener('click', onTap);
  ear.disabled = false;
  const t0 = performance.now();
  for (let i = 0; i < s.words.length; i++) {
    cur = i; curAt = performance.now();
    dots.children[i].classList.add('on');
    if (voice) say(s.words[i], { force: true, rate: 0.95 }); else show.textContent = s.words[i];
    await sleep(L.gap);
    show.textContent = '';
  }
  await sleep(500);
  ear.removeEventListener('click', onTap);
  ear.disabled = true;
  stop();
  const sc = scoreStream(s, taps, level);
  // show what was said: targets in bold, her taps marked
  const list = h('div.es-list', s.words.map((w, i) => h('span' + (s.isT[i] ? '.t' : '') + (taps.includes(i) ? (s.isT[i] ? '.hit' : '.fa') : (s.isT[i] ? '.miss' : '')), w)));
  dots.replaceWith(list);
  area.appendChild(h('div.fb' + (sc.correct ? '.ok' : '.bad'), h('b', sc.correct ? `You caught all ${sc.hits}!` : `Caught ${sc.hits} of ${sc.hits + sc.misses}` + (sc.fa ? `, ${sc.fa} extra tap${sc.fa > 1 ? 's' : ''}` : '') + '.')));
  await verdict(area, sc.correct, sc.correct ? 900 : 2200);
  return { correct: sc.correct, rt: (performance.now() - t0) / s.words.length };
}

export default {
  id: 'earspy', name: 'Ear Spy', icon: '👂', skill: 'Listening carefully (sound attention)',
  maxLevel: ES_LEVELS.length - 1,
  firstLevel: 3, upAfter: 2, // a typically developing Class 4 child: start past the easy levels, climb after 2 right in a row
  intro: 'The bird says many words. Tap the ear each time you hear the secret word. Some words will sound very close!',
  describe: (lv) => ES_LEVELS[lv].label,
  trial: (level, area) => earTrial(level, area),
};
