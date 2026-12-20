// 4. Star Catcher: position n-back. A star appears in a 3x3 sky; press
// "Catch!" when it is in the same place as n steps back.
import { h, sleep, R } from '../util.js';
import { verdict, readyButton } from './engine.js';

const LEVELS = [null,
  { n: 1, ms: 2600 }, { n: 1, ms: 2200 }, { n: 1, ms: 1900 },
  { n: 2, ms: 2800 }, { n: 2, ms: 2400 }, { n: 2, ms: 2100 },
  { n: 3, ms: 3000 }, { n: 3, ms: 2600 }, { n: 3, ms: 2300 },
];

export default {
  id: 'starcatcher', name: 'Star Catcher', icon: '⭐', skill: 'Updating and steady attention (n-back)',
  maxLevel: LEVELS.length - 1,
  intro: 'A star jumps around the sky. Press Catch when the star lands where it was 1 step ago. Later: 2 steps ago, then 3.',
  describe: (lv) => `Catch when it matches ${LEVELS[lv].n} step${LEVELS[lv].n > 1 ? 's' : ''} back`,
  async trial(level, area) {
    const { n, ms } = LEVELS[level];
    const len = 10 + n;
    // build a stream with about 30% targets
    const seq = [];
    for (let i = 0; i < len; i++) {
      if (i >= n && R() < 0.32) seq.push(seq[i - n]);
      else { let p; do p = R.int(0, 8); while (i >= n && p === seq[i - n]); seq.push(p); }
    }
    const grid = h('div.nb-grid');
    const cells = Array.from({ length: 9 }, () => { const c = h('div.nb-cell'); grid.appendChild(c); return c; });
    const msg = h('div.game-msg', `Catch the star when it is where it was ${n} step${n > 1 ? 's' : ''} ago.`);
    const btn = h('button.btn.btn-sun.btn-lg.catch', { type: 'button' }, 'Catch!');
    area.append(msg, grid, btn);
    await readyButton(area, 'Ready');
    let hits = 0, miss = 0, fa = 0, cr = 0;
    const rts = [];
    for (let i = 0; i < len; i++) {
      const isT = i >= n && seq[i] === seq[i - n];
      cells[seq[i]].classList.add('star');
      const shown = performance.now();
      let pressed = false;
      const onPress = () => { if (!pressed) { pressed = true; rts.push(performance.now() - shown); btn.classList.add(isT ? 'good' : 'oops'); } };
      btn.addEventListener('click', onPress);
      await sleep(ms * 0.7);
      cells[seq[i]].classList.remove('star');
      await sleep(ms * 0.3);
      btn.removeEventListener('click', onPress);
      btn.classList.remove('good', 'oops');
      if (i < n) continue;
      if (isT) pressed ? hits++ : miss++; else pressed ? fa++ : cr++;
    }
    const total = hits + miss + fa + cr;
    const acc = total ? (hits + cr) / total : 0;
    const correct = acc >= 0.8 && hits >= Math.max(1, Math.ceil((hits + miss) / 2));
    msg.textContent = `Caught ${hits} of ${hits + miss}. Extra catches: ${fa}.`;
    await verdict(area, correct, 900);
    return { correct, rt: rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0 };
  },
};
