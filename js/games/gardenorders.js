// Garden Orders: following spoken directions. The bird says one instruction;
// tap the garden things it asks for, in the order it asks. The words appear only
// after a miss (or when the device cannot speak). Hearing it again is allowed,
// but then a right answer does not count towards the next level.
// Principle: holding and acting on spoken language (Fast ForWord review, 27 Dec 2026).
import { h, R } from '../util.js';
import { verdict, readyButton } from './engine.js';
import { say, stop, speechAvailable } from '../speech.js';
import { GO_LEVELS, COLS, makeTask, checkTaps } from './gardenorders-core.js';

const FILL = { red: '#e63946', yellow: '#ffc93c', blue: '#3a7bd5', white: '#ffffff' };

/** Original drawings, 40 x 40. */
export function drawItem(it) {
  const f = FILL[it.color], k = '#1b2440';
  const body = {
    flower: `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="20" cy="10" rx="6" ry="8.5" fill="${f}" stroke="${k}" stroke-width="1.6" transform="rotate(${a} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="5" fill="#f4a261" stroke="${k}" stroke-width="1.6"/>`,
    leaf: `<path d="M6 32 C6 14 18 6 34 6 C34 22 26 34 6 32 Z" fill="${f}" stroke="${k}" stroke-width="1.8"/><path d="M8 30 L30 9" stroke="${k}" stroke-width="1.4" fill="none"/>`,
    stone: `<path d="M5 27 C5 17 13 11 22 12 C31 12 36 19 35 26 C34 32 27 34 19 34 C11 34 5 32 5 27 Z" fill="${f}" stroke="${k}" stroke-width="1.8"/><path d="M12 22 C15 19 19 18 22 19" stroke="${k}" stroke-width="1.2" fill="none" opacity=".5"/>`,
    butterfly: `<ellipse cx="12" cy="14" rx="9" ry="8" fill="${f}" stroke="${k}" stroke-width="1.6"/><ellipse cx="28" cy="14" rx="9" ry="8" fill="${f}" stroke="${k}" stroke-width="1.6"/><ellipse cx="13" cy="28" rx="7" ry="6" fill="${f}" stroke="${k}" stroke-width="1.6"/><ellipse cx="27" cy="28" rx="7" ry="6" fill="${f}" stroke="${k}" stroke-width="1.6"/><rect x="18.5" y="9" width="3" height="24" rx="1.5" fill="${k}"/>`,
  }[it.kind];
  const s = it.size === 'big' ? 1 : 0.6;
  return `<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><g transform="translate(${20 - 20 * s} ${20 - 20 * s}) scale(${s})">${body}</g></svg>`;
}
const label = (it) => `${it.size} ${it.color} ${it.kind}`;

export async function gardenTrial(level, area, r = R) {
  const task = makeTask(level, r);
  const voice = speechAvailable();
  const grid = h('div.go-grid', { style: { gridTemplateColumns: `repeat(${COLS}, 1fr)` } });
  const btns = new Map();
  for (let c = 0; c < task.scene.rows * COLS; c++) {
    const it = task.scene.items.find((x) => x.cell === c);
    if (!it) { grid.appendChild(h('div.go-cell.empty')); continue; }
    const b = h('button.go-cell', { type: 'button', 'data-id': it.id, 'aria-label': label(it), html: drawItem(it) });
    btns.set(it.id, b); grid.appendChild(b);
  }
  const text = h('div.go-text', voice ? '' : task.text);
  const again = h('button.btn.btn-sm.go-again', { type: 'button' }, '🔊 Hear it again');
  const msg = h('div.game-msg', voice ? 'Listen to the bird, then tap.' : 'Read, then tap.');
  area.append(msg, text, grid, voice ? again : null);
  grid.classList.add('wait');
  await readyButton(area, 'Ready');
  let replays = 0;
  again.addEventListener('click', () => { replays++; say(task.text, { force: true, rate: 0.9 }); });
  if (voice) await say(task.text, { force: true, rate: 0.9 });
  grid.classList.remove('wait');
  const t0 = performance.now();
  const taps = [];
  const res = await new Promise((done) => {
    for (const [id, b] of btns) b.addEventListener('click', () => {
      if (b.classList.contains('tapped')) return;
      taps.push(id);
      const c = checkTaps(task.steps, taps);
      if (c.wrongAt >= 0) { b.classList.add('wrong'); return done(false); }
      b.classList.add('tapped');
      if (c.done) done(true);
    });
  });
  stop();
  for (const b of btns.values()) b.disabled = true;
  again.disabled = true;
  if (!res) {
    // show the words and the right taps, numbered in order
    text.textContent = '🐦 "' + task.text + '"';
    task.steps.forEach((st, i) => st.forEach((id) => { const b = btns.get(id); b.classList.add('right'); b.appendChild(h('span.go-num', task.steps.length > 1 ? String(i + 1) : '✓')); }));
    say(task.text, { force: true, rate: 0.9 });
  }
  await verdict(area, res, res ? 700 : 2800);
  const rt = performance.now() - t0;
  // a right answer after hearing it again holds the level (neither up nor down)
  if (res && replays) return { correct: false, hold: true, rt };
  return { correct: res, rt };
}

export default {
  id: 'gardenorders', name: 'Garden Orders', icon: '🌼', skill: 'Following spoken directions (listening memory)',
  maxLevel: GO_LEVELS.length - 1,
  review: true,
  firstLevel: 3, upAfter: 2, // a typically developing Class 4 child: start at two-step orders, climb after 2 right in a row
  intro: 'The bird tells you what to tap in the garden. Listen to the whole sentence, then tap the things in the right order.',
  describe: (lv) => GO_LEVELS[lv].label,
  trial: (level, area) => gardenTrial(level, area),
};
