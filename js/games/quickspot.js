// 5. Quick Spot: visual search for processing speed and selective attention.
// Find the target among look-alikes before the time bar runs out.
import { h, sleep, R } from '../util.js';
import { verdict } from './engine.js';

const COLORS = ['#f0562b', '#0c8f8f', '#3657c9', '#e5477d', '#3e9b3a'];
const SHAPES = ['●', '▲', '■', '◆', '★'];
const LOOKALIKE = [['b', 'd', 'p', 'q'], ['↑', '↓', '←', '→'], ['6', '9'], ['M', 'W'], ['E', 'F'], ['◐', '◑', '◓', '◒']];

// set: number of items; mode: how distractors differ; ms: time to find
const LEVELS = [null,
  { set: 6, mode: 'both', ms: 6000 }, { set: 9, mode: 'both', ms: 5500 }, { set: 9, mode: 'shape', ms: 5000 },
  { set: 12, mode: 'conj', ms: 5000 }, { set: 16, mode: 'conj', ms: 5000 }, { set: 12, mode: 'look', ms: 5000 },
  { set: 16, mode: 'look', ms: 4800 }, { set: 20, mode: 'conj', ms: 4500 }, { set: 25, mode: 'look', ms: 4500 },
  { set: 30, mode: 'conj', ms: 4200 }, { set: 30, mode: 'look', ms: 3800 },
];

function makeItems(L) {
  let target, distract;
  if (L.mode === 'look') {
    const fam = R.pick(LOOKALIKE);
    const col = R.pick(COLORS);
    const t = R.pick(fam);
    target = { s: t, c: col };
    distract = () => ({ s: R.pick(fam.filter((x) => x !== t)), c: col });
  } else {
    const ts = R.pick(SHAPES), tc = R.pick(COLORS);
    target = { s: ts, c: tc };
    if (L.mode === 'both') distract = () => ({ s: R.pick(SHAPES.filter((x) => x !== ts)), c: R.pick(COLORS.filter((x) => x !== tc)) });
    else if (L.mode === 'shape') distract = () => ({ s: R.pick(SHAPES.filter((x) => x !== ts)), c: tc });
    else distract = () => (R() < 0.5 ? { s: ts, c: R.pick(COLORS.filter((x) => x !== tc)) } : { s: R.pick(SHAPES.filter((x) => x !== ts)), c: tc });
  }
  const items = [target];
  while (items.length < L.set) items.push(distract());
  return { target, items };
}

export default {
  id: 'quickspot', name: 'Quick Spot', icon: '🔍', skill: 'Speed and spotting (processing speed)',
  maxLevel: LEVELS.length - 1,
  intro: 'Look at the shape at the top. Find the same one in the box and tap it before the bar runs out.',
  describe: (lv) => `${LEVELS[lv].set} things to search`,
  async trial(level, area) {
    const L = LEVELS[level];
    const { target, items } = makeItems(L);
    const cols = Math.ceil(Math.sqrt(L.set * 1.3));
    const cells = cols * Math.ceil((L.set * 1.3) / cols);
    const slots = R.shuffle(Array.from({ length: cells }, (_, i) => i)).slice(0, L.set);
    const grid = h('div.qs-grid', { style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } });
    const btns = [];
    for (let i = 0; i < cells; i++) {
      const k = slots.indexOf(i);
      if (k < 0) { grid.appendChild(h('span.qs-empty')); continue; }
      const it = items[k];
      const b = h('button.qs-item', { type: 'button', 'data-v': k === 0 ? 'T' : 'D', style: { color: it.c } }, it.s);
      btns.push(b); grid.appendChild(b);
    }
    const tbar = h('i');
    area.append(h('div.qs-target', 'Find: ', h('span', { style: { color: target.c } }, target.s)), h('div.bar.qs-bar', tbar), grid);
    tbar.style.transition = 'none'; tbar.style.width = '100%';
    await sleep(30);
    tbar.style.transition = `width ${L.ms}ms linear`; tbar.style.width = '0%';
    const t0 = performance.now();
    const res = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), L.ms);
      btns.forEach((b) => b.addEventListener('click', () => { clearTimeout(timer); resolve(b); }, { once: true }));
    });
    const rt = performance.now() - t0;
    const correct = !!res && res.dataset.v === 'T';
    btns.forEach((b) => { b.disabled = true; if (b.dataset.v === 'T') b.classList.add('right'); });
    if (res && !correct) res.classList.add('wrong');
    await verdict(area, correct, correct ? 350 : 900);
    return { correct, rt: correct ? rt : 0 };
  },
};
