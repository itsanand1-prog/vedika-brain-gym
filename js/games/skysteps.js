// 1. Sky Steps: Corsi block task. Squares light up in sequence; tap them back
// in order, or backwards at higher levels.
import { h, sleep, R } from '../util.js';
import { SPAN_LEVELS, SPAN_MAX, spanText } from './spans.js';
import { verdict, readyButton } from './engine.js';
import { say } from '../speech.js';

export default {
  id: 'skysteps', name: 'Sky Steps', icon: '☁️', skill: 'Picture memory (visuospatial working memory)',
  maxLevel: SPAN_MAX,
  intro: 'Clouds light up one by one. Watch, then tap the same clouds in the same order. Later you tap them backwards.',
  describe: spanText,
  async trial(level, area) {
    const { n, back } = SPAN_LEVELS[level];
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
