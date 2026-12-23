// Beaver Lab: short computational-thinking puzzles (paths, codes, robot arms,
// picture codes, networks, light buttons). Original tasks on Bebras-style
// mechanics, sized for Class 4. One star for each puzzle solved.
import { h, rng, newSeed } from '../util.js';
import { verdict } from './engine.js';
import { say } from '../speech.js';
import { BL_LEVELS, genTask } from './beaverlab-core.js';

let taskNo = 0;

export default {
  id: 'beaverlab', name: 'Beaver Lab', icon: '🦫', skill: 'Thinking like a computer scientist (computational thinking)',
  maxLevel: BL_LEVELS.length - 1,
  upAfter: 2,
  keepLevel: true,
  noOffRamp: true,
  intro: 'Busy beavers need your help with paths, codes, robots and lights. Read carefully, think step by step, then choose the answer.',
  describe: (lv) => BL_LEVELS[lv].label,
  async trial(level, area) {
    const item = genTask(level, rng(newSeed()), taskNo++);
    return runTask(item, area);
  },
};

/** Show one task; resolves { correct, hold, stars, solved, rt }. */
export async function runTask(item, area) {
  const t0 = performance.now();
  let hinted = false;
  const hintP = h('p.exp', item.hint); hintP.hidden = true;
  const hintBtn = h('button.link', { type: 'button', onclick: () => { hinted = true; hintP.hidden = false; hintBtn.hidden = true; } }, '💡 Show a hint');
  const opts = h('div.opt-grid' + (item.svgOpts ? '.svg' : ''), item.opts.map((o, i) =>
    h('button.opt' + (item.svgOpts ? '.opt-fig' : ''), { type: 'button', 'data-v': i, html: item.svgOpts ? o : undefined }, item.svgOpts ? null : o)));
  area.append(h('div.bl-title', h('span.pill', item.title)), h('div.bl-q', item.q), item.fig ? h('div.bl-fig', { html: item.fig }) : null, opts, hintBtn, hintP);
  say(item.q);
  const pick = await new Promise((res) => opts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => res(b), { once: true })));
  const correct = Number(pick.dataset.v) === item.ans;
  opts.querySelectorAll('button').forEach((b, i) => { b.disabled = true; if (i === item.ans) b.classList.add('right'); });
  if (!correct) pick.classList.add('wrong');
  hintBtn.hidden = true;
  area.appendChild(h('div.fb' + (correct ? '.ok' : '.bad'), h('b', correct ? 'Correct!' : 'Not this time.'), h('p', item.exp)));
  await verdict(area, correct, correct ? 500 : 900);
  const next = h('button.btn.btn-primary', { type: 'button' }, 'Next');
  area.appendChild(next);
  await new Promise((r) => next.addEventListener('click', r, { once: true }));
  return { correct: correct && !hinted, hold: correct && hinted, stars: correct ? 1 : 0, solved: correct, rt: performance.now() - t0 };
}
