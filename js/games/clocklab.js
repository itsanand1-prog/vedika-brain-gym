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

export default {
  id: 'clocklab', name: 'Clock and Mirror Lab', icon: '🕰️', skill: 'Relating symbols and space (clocks, mirrors)',
  maxLevel: LEVELS.length - 1,
  intro: 'Read the clocks, find mirror and water images, and spot hidden shapes.',
  describe: (lv) => LEVELS[lv].label,
  async trial(level, area) {
    const L = LEVELS[level];
    const item = L.g(rng(newSeed()));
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
