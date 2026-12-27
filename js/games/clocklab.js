// 8. Clock and Mirror Lab: relating symbols and spatial reasoning.
// Clock reading with 2 then 3 hands (after the Arrowsmith clocks exercise),
// mirror and water images, and hidden figures.
import { h, R, rng, newSeed } from '../util.js';
import { verdict } from './engine.js';
import { genClock, genMirrorWord, genMirrorFigure, genEmbedded } from '../olympiad/figures.js';

const LEVELS = [null,
  { g: (r) => genClock(r, { step: 30 }), ms: 25000, label: "Clock: o'clock and half past" },
  { g: (r) => genClock(r, { step: 5 }), ms: 25000, label: 'Clock: 5-minute steps' },
  { g: (r) => genMirrorWord(r), ms: 22000, label: 'Mirror words' },
  { g: (r) => genClock(r, { step: 1 }), ms: 22000, label: 'Clock: every minute' },
  { g: (r) => genMirrorWord(r, { water: true }), ms: 20000, label: 'Water words' },
  { g: (r) => genClock(r, { step: 5, seconds: true }), ms: 22000, label: 'Clock with seconds hand' },
  { g: (r) => genMirrorFigure(r), ms: 20000, label: 'Mirror figures' },
  { g: (r) => genMirrorFigure(r, { water: true }), ms: 18000, label: 'Water figures' },
  { g: (r) => genEmbedded(r), ms: 25000, label: 'Hidden figures' },
  { g: (r) => genClock(r, { step: 1, seconds: true }), ms: 16000, label: 'Three hands, every minute' },
  { g: (r) => R.pick(LEVELS.slice(4, 10)).g(r), ms: 14000, label: 'Mixed, faster' },
];

// "Which way is it facing?": left and right for an animal, then for a child
// who faces you (their right hand is on your left).
function fishSVG(dir) {
  const flip = dir === 'left' ? '' : ' transform="translate(160 0) scale(-1 1)"';
  return `<svg viewBox="0 0 160 100" width="200" height="125" class="facing-fig"><g${flip}><ellipse cx="70" cy="50" rx="46" ry="26" fill="#ffb703" stroke="#1b2440" stroke-width="4"/><polygon points="112,50 146,24 146,76" fill="#f0562b" stroke="#1b2440" stroke-width="4"/><circle cx="46" cy="42" r="6" fill="#1b2440"/></g></svg>`;
}
function kidSVG(raised) {
  // the child faces you, so their right arm is drawn on the viewer's left
  const up = raised === 'right' ? 'L' : 'R';
  const arm = (side) => {
    const x = side === 'L' ? 42 : 78;
    return side === up ? `<line x1="60" y1="56" x2="${side === 'L' ? 30 : 90}" y2="16" stroke="#0c8f8f" stroke-width="6" stroke-linecap="round"/>`
      : `<line x1="60" y1="56" x2="${x - (side === 'L' ? 12 : -12)}" y2="92" stroke="#0c8f8f" stroke-width="6" stroke-linecap="round"/>`;
  };
  return `<svg viewBox="0 0 120 170" width="140" height="200" class="facing-fig"><circle cx="60" cy="30" r="16" fill="#ffd9a8" stroke="#1b2440" stroke-width="4"/><circle cx="54" cy="28" r="2.5" fill="#1b2440"/><circle cx="66" cy="28" r="2.5" fill="#1b2440"/><path d="M53 37 q7 6 14 0" stroke="#1b2440" stroke-width="2.5" fill="none"/><line x1="60" y1="46" x2="60" y2="110" stroke="#1b2440" stroke-width="6" stroke-linecap="round"/>${arm('L')}${arm('R')}<line x1="60" y1="110" x2="44" y2="160" stroke="#3657c9" stroke-width="6" stroke-linecap="round"/><line x1="60" y1="110" x2="76" y2="160" stroke="#3657c9" stroke-width="6" stroke-linecap="round"/></svg>`;
}
export function genFacing(r, level) {
  if (level < 5 || r() < 0.4) {
    const dir = r.pick(['left', 'right']);
    return { q: 'Which way is the fish swimming?', fig: fishSVG(dir), opts: ['⬅️ Left', 'Right ➡️'], ans: dir === 'left' ? 0 : 1,
      exp: `Its head points to the ${dir}, so it swims to the ${dir}.` };
  }
  const raised = r.pick(['left', 'right']);
  return { q: 'This child is facing you. Which hand has the child raised?', fig: kidSVG(raised), opts: ['The child\'s LEFT hand', 'The child\'s RIGHT hand'], ans: raised === 'left' ? 0 : 1,
    exp: `When someone faces you, their right hand is on your left. The child raised their ${raised} hand.` };
}

let trialNo = 0;
export default {
  id: 'clocklab', name: 'Clock and Mirror Lab', icon: '🕰️', skill: 'Relating symbols and space (clocks, mirrors)',
  maxLevel: LEVELS.length - 1,
  review: true, // short trials: can take a Quick review round
  intro: 'Read the clocks, find mirror and water images, spot hidden shapes, and tell left from right.',
  describe: (lv) => LEVELS[lv].label,
  async trial(level, area) {
    const L = LEVELS[level];
    trialNo++;
    const item = level >= 2 && trialNo % 4 === 0 ? genFacing(rng(newSeed()), level) : L.g(rng(newSeed()));
    const tbar = h('i');
    const opts = h('div.opt-grid' + (item.svgOpts ? '.svg' : ''), item.opts.map((o, i) =>
      h('button.opt.opt-fig', { type: 'button', 'data-v': i, html: item.svgOpts ? o : undefined }, item.svgOpts ? null : o)));
    area.append(h('div.game-msg', item.q), h('div.fig', { html: item.fig }), h('div.bar.qs-bar', tbar), opts);
    tbar.style.width = '100%';
    requestAnimationFrame(() => { tbar.style.transition = `width ${L.ms}ms linear`; tbar.style.width = '0%'; });
    const t0 = performance.now();
    const pick = await new Promise((res) => {
      const tm = setTimeout(() => res(null), L.ms);
      opts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { clearTimeout(tm); res(b); }, { once: true }));
    });
    const correct = !!pick && Number(pick.dataset.v) === item.ans;
    opts.querySelectorAll('button').forEach((b, i) => { b.disabled = true; if (i === item.ans) b.classList.add('right'); });
    if (pick && !correct) pick.classList.add('wrong');
    if (!correct) area.appendChild(h('div.game-note.exp', item.exp));
    await verdict(area, correct, correct ? 450 : 2400);
    return { correct, rt: correct ? performance.now() - t0 : 0 };
  },
};
