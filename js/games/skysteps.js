// 1. Sky Steps: Corsi block task. Squares light up in sequence; tap them back
// in order, or backwards at higher levels.
import { h, sleep, R } from '../util.js';
import { SPAN_LEVELS, SPAN_MAX, spanText } from './spans.js';
import { verdict, readyButton } from './engine.js';
import { say } from '../speech.js';

// "Spot the gap": pictures sit on the grid for 5 seconds; then one is gone.
// Tap where it was, then say whether it was a food.
const FOOD = ['🍎', '🍌', '🥕', '🍉', '🍇', '🥭', '🌽', '🍪'];
const NOT_FOOD = ['⚽', '🚲', '🎈', '📕', '🔑', '☂️', '🧸', '✏️'];
async function spotGap(n, area) {
  const k = Math.max(4, Math.min(6, n));
  const size = 4;
  const grid = h('div.sky-grid', { style: { gridTemplateColumns: `repeat(${size}, 1fr)` } });
  const cells = Array.from({ length: size * size }, (_, i) => h('button.sky-cell.gap-cell', { type: 'button', 'data-v': i, disabled: true }));
  cells.forEach((c) => grid.appendChild(c));
  const msg = h('div.game-msg', 'Remember where each picture is.');
  area.append(msg, grid);
  await readyButton(area, 'Ready');
  const spots = R.sample(cells.map((_, i) => i), k);
  const pics = R.sample([...FOOD, ...NOT_FOOD], k);
  spots.forEach((s, i) => { cells[s].textContent = pics[i]; });
  await sleep(5000);
  cells.forEach((c) => { c.textContent = ''; });
  msg.textContent = 'Look again…';
  await sleep(1200);
  const gone = R.int(0, k - 1);
  spots.forEach((s, i) => { if (i !== gone) cells[s].textContent = pics[i]; });
  msg.textContent = 'One picture is missing. Tap the box where it was.';
  say('One picture is missing. Tap where it was.');
  cells.forEach((c) => { c.disabled = !!c.textContent; });
  const t0 = performance.now();
  const where = await new Promise((res) => cells.forEach((c) => c.addEventListener('click', () => res(Number(c.dataset.v)), { once: true })));
  cells.forEach((c) => { c.disabled = true; });
  const placeOk = where === spots[gone];
  msg.textContent = 'Was the missing picture a food?';
  const yes = h('button.btn.btn-lg.gap-yes', { type: 'button', 'data-v': 'y' }, '🍽️ Food');
  const no = h('button.btn.btn-lg.gap-no', { type: 'button', 'data-v': 'n' }, '🚫 Not food');
  const row = h('div.sw-row', yes, no);
  area.appendChild(row);
  const ans = await new Promise((res) => [yes, no].forEach((b) => b.addEventListener('click', () => res(b.dataset.v), { once: true })));
  row.remove();
  const foodOk = (ans === 'y') === FOOD.includes(pics[gone]);
  cells[spots[gone]].textContent = pics[gone];
  cells[spots[gone]].classList.add('show');
  const correct = placeOk && foodOk;
  msg.textContent = correct ? 'Right place, right answer!' : `It was ${pics[gone]}, here.`;
  await verdict(area, correct, correct ? 600 : 1500);
  return { correct, rt: performance.now() - t0 };
}

let trialNo = 0;
export default {
  id: 'skysteps', name: 'Sky Steps', icon: '☁️', skill: 'Picture memory (visuospatial working memory)',
  maxLevel: SPAN_MAX,
  review: true, // short trials: can take a Quick review round
  intro: 'Clouds light up one by one. Watch, then tap the same clouds in the same order. Later you tap them backwards. Sometimes you must spot which picture went missing.',
  describe: spanText,
  async trial(level, area) {
    const { n, back } = SPAN_LEVELS[level];
    trialNo++;
    if (level >= 3 && trialNo % 4 === 0) return spotGap(n, area);
    const size = n <= 5 ? 3 : 4;
    const grid = h('div.sky-grid', { style: { gridTemplateColumns: `repeat(${size}, 1fr)` } });
    const cells = [];
    for (let i = 0; i < size * size; i++) {
      const c = h('button.sky-cell', { type: 'button', 'data-v': i, 'aria-label': 'cloud ' + (i + 1), disabled: true });
      cells.push(c); grid.appendChild(c);
    }
    const msg = h('div.game-msg', back ? 'Watch. Then tap them BACKWARDS.' : 'Watch the clouds.');
    area.append(msg, grid);
    await readyButton(area, 'Ready');
    const seq = [];
    while (seq.length < n) { const k = R.int(0, size * size - 1); if (seq[seq.length - 1] !== k) seq.push(k); }
    await sleep(400);
    for (const k of seq) {
      cells[k].classList.add('lit'); await sleep(650);
      cells[k].classList.remove('lit'); await sleep(250);
    }
    const want = back ? seq.slice().reverse() : seq;
    msg.textContent = back ? 'Your turn: backwards!' : 'Your turn!';
    if (back) say('Backwards');
    cells.forEach((c) => (c.disabled = false));
    const t0 = performance.now();
    let i = 0, ok = true;
    await new Promise((res) => {
      const onTap = async (e) => {
        const c = e.currentTarget;
        const v = Number(c.dataset.v);
        c.classList.add('tap'); setTimeout(() => c.classList.remove('tap'), 200);
        if (v !== want[i]) { ok = false; finish(); return; }
        i++;
        if (i >= want.length) finish();
      };
      const finish = () => { cells.forEach((c) => { c.disabled = true; c.removeEventListener('click', onTap); }); res(); };
      cells.forEach((c) => c.addEventListener('click', onTap));
    });
    const rt = (performance.now() - t0) / n;
    if (!ok) { for (const k of want) { cells[k].classList.add('show'); } }
    await verdict(area, ok, ok ? 500 : 1100);
    return { correct: ok, rt };
  },
};
