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
  { len: 4, kind: 'let', q: ['after', 'before', 'pos'] }, { len: 5, kind: 'let', q: ['after', 'before', 'pos'] }, { len: 6, kind: 'let', q: ['after', 'before', 'pos'] },
  { len: 5, kind: 'pic', q: ['after', 'before', 'pos'] }, { len: 6, kind: 'pic', q: ['after', 'before', 'pos'] }, { len: 7, kind: 'mix', q: ['after', 'before', 'pos'] },
];

const spoken = (x) => PIC_NAMES[x] || x;

export default {
  id: 'whichsecond', name: 'Which Came Second?', icon: '🔁', skill: 'Keeping track of order (updating)',
  maxLevel: LEVELS.length - 1,
  intro: 'Things appear one at a time. Remember their order. Then answer a question like "What came after 3?"',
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
