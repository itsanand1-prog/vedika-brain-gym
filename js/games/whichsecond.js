// 3. Which Came Second?: working-memory updating. A list is shown one item at
// a time; then a question asks about order or position.
import { h, sleep, R } from '../util.js';
import { verdict, readyButton } from './engine.js';
import { say } from '../speech.js';

const PICS = ['🍎', '🐘', '🚲', '⭐', '🌵', '🐟', '🎈', '🍌', '🦋', '🚀', '🎸', '🐢', '☂️', '🍉', '🦁', '🏠'];
const PIC_NAMES = { '🍎': 'apple', '🐘': 'elephant', '🚲': 'bicycle', '⭐': 'star', '🌵': 'cactus', '🐟': 'fish', '🎈': 'balloon', '🍌': 'banana', '🦋': 'butterfly', '🚀': 'rocket', '🎸': 'guitar', '🐢': 'turtle', '☂️': 'umbrella', '🍉': 'watermelon', '🦁': 'lion', '🏠': 'house' };
const LETTERS = 'ABDEFGHKLMNPRSTUZ'.split('');
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
const LEVELS = [null,
  { len: 4, kind: 'num', q: ['after'] }, { len: 5, kind: 'num', q: ['after', 'before'] }, { len: 6, kind: 'num', q: ['after', 'before', 'pos'] },
  { len: 4, kind: 'let', q: ['after', 'before', 'pos', 'missing'] }, { len: 5, kind: 'let', q: ['after', 'before', 'pos', 'missing'] }, { len: 6, kind: 'let', q: ['after', 'before', 'pos', 'missing'] },
  { len: 5, kind: 'pic', q: ['after', 'before', 'pos', 'missing'] }, { len: 6, kind: 'pic', q: ['after', 'before', 'pos', 'missing'] }, { len: 7, kind: 'mix', q: ['after', 'before', 'pos', 'missing', 'missing2'] },
];

const spoken = (x) => PIC_NAMES[x] || x;

/** What's missing?: the list comes back shuffled with one (or two) items hidden. */
async function missing(list, pool, k, area, msg, show) {
  const hidden = R.sample(list, k);
  const rest = R.shuffle(list.filter((x) => !hidden.includes(x)));
  msg.textContent = k === 1 ? 'Here they are again, mixed up. Which one is missing?' : 'Here they are again, mixed up. Which TWO are missing?';
  say(k === 1 ? 'Which one is missing?' : 'Which two are missing?');
  show.replaceChildren(h('div.wcs-rest', rest.map((x) => h('span.wcs-chip', x))));
  const decoys = R.sample(pool.filter((x) => !list.includes(x)), k === 1 ? 3 : 4);
  const opts = R.shuffle([...hidden, ...decoys]);
  const row = h('div.opt-row', opts.map((o) => h('button.opt.opt-big', { type: 'button', 'data-v': o }, o)));
  area.appendChild(row);
  const t0 = performance.now();
  const picks = [];
  await new Promise((res) => row.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    if (picks.includes(b) ) return;
    picks.push(b); b.classList.add('sel'); b.disabled = true;
    if (picks.length >= k) res();
  })));
  const correct = picks.every((b) => hidden.includes(b.dataset.v));
  row.querySelectorAll('button').forEach((b) => { b.disabled = true; b.classList.remove('sel'); if (hidden.includes(b.dataset.v)) b.classList.add('right'); });
  picks.forEach((b) => { if (!hidden.includes(b.dataset.v)) b.classList.add('wrong'); });
  await verdict(area, correct, correct ? 450 : 1200);
  return { correct, rt: performance.now() - t0 };
}

export default {
  id: 'whichsecond', name: 'Which Came Second?', icon: '🔁', skill: 'Keeping track of order (updating)',
  maxLevel: LEVELS.length - 1,
  review: true, // short trials: can take a Quick review round
  intro: 'Things appear one at a time. Remember their order. Then answer a question like "What came after 3?" or "Which one is missing?"',
  describe: (lv) => `${LEVELS[lv].len} items`,
  async trial(level, area) {
    const L = LEVELS[level];
    const pool = L.kind === 'num' ? ['1', '2', '3', '4', '5', '6', '7', '8', '9'] : L.kind === 'let' ? LETTERS : L.kind === 'pic' ? PICS : PICS.slice(0, 8).concat(['2', '5', '7', 'K', 'M']);
    const list = R.sample(pool, L.len);
    const show = h('div.wcs-show', '');
    const msg = h('div.game-msg', 'Remember the order.');
    area.append(msg, show);
    await readyButton(area, 'Ready');
    for (const x of list) {
      show.textContent = x; show.classList.add('pop');
      say(spoken(x), { rate: 1.1 });
      await sleep(1000); show.textContent = ''; show.classList.remove('pop'); await sleep(250);
    }
    const kind = R.pick(L.q);
    if (kind === 'missing' || kind === 'missing2') return missing(list, pool, kind === 'missing2' ? 2 : 1, area, msg, show);
    let text, ans, sp;
    if (kind === 'after') { const i = R.int(0, L.len - 2); text = `What came after ${list[i]}?`; sp = `What came after ${spoken(list[i])}?`; ans = list[i + 1]; }
    else if (kind === 'before') { const i = R.int(1, L.len - 1); text = `What came before ${list[i]}?`; sp = `What came before ${spoken(list[i])}?`; ans = list[i - 1]; }
    else { const i = R.int(0, L.len - 1); text = `What came ${ORD[i]}?`; sp = text; ans = list[i]; }
    msg.textContent = text;
    say(sp);
    const others = R.sample(list.filter((x) => x !== ans), 3);
    const opts = R.shuffle([ans, ...others]);
    const row = h('div.opt-row', opts.map((o) => h('button.opt.opt-big', { type: 'button', 'data-v': o }, o)));
    area.appendChild(row);
    const t0 = performance.now();
    const pick = await new Promise((res) => row.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => res(b), { once: true })));
    const correct = pick.dataset.v === ans;
    row.querySelectorAll('button').forEach((b) => { b.disabled = true; if (b.dataset.v === ans) b.classList.add('right'); });
    if (!correct) pick.classList.add('wrong');
    await verdict(area, correct, correct ? 450 : 1100);
    return { correct, rt: performance.now() - t0 };
  },
};
