// Plays a step-by-step explanation picture by picture, like a short animation.
// Used after a wrong answer in school revision and in IMO practice (Prasad, 26 Dec 2026).
// His rules (26 Dec): it plays by itself for 5 seconds or less; Next is never held back by it;
// the first miss of a kind of question only offers a "Show me" button, and it plays by itself
// from the second miss of that kind.
import { h } from '../util.js';
import { app, touch } from '../state.js';
import { frames } from './anim.js';

export const AUTO_MS = 5000;
const STEP_MS = 1000;
const AUTO_FRAMES = 1 + Math.floor(AUTO_MS / STEP_MS) - 1; // 5 pictures: 4 changes of 1 second

/**
 * Which pictures the short version shows: the pictures marked key plus the last (and the first when
 * there is room); with none marked, the first, the last and evenly spaced ones between. At most k.
 */
export function shortIdx(fs, k = AUTO_FRAMES) {
  const n = typeof fs === 'number' ? fs : fs.length;
  const even = (idx) => { if (idx.length <= k) return idx; const o = new Set(); for (let j = 0; j < k; j++) o.add(idx[Math.round((j * (idx.length - 1)) / (k - 1))]); return [...o].sort((a, b) => a - b); };
  const keys = typeof fs === 'number' ? [] : fs.map((f, i) => (f.key ? i : -1)).filter((i) => i >= 0);
  if (!keys.length) return even(Array.from({ length: n }, (_, i) => i));
  const pick = [...new Set([...keys, n - 1])].sort((a, b) => a - b);
  if (pick.length < k && pick[0] !== 0) pick.unshift(0);
  return even(pick);
}

/** Plays a step-by-step picture. The short version plays by itself; ◀ ▶ step through every picture. */
export function animPlayer(spec) {
  const fs = frames(spec);
  if (!fs.length) return null;
  const short = shortIdx(fs);
  const pic = h('div.fig.animfig'), cap = h('p.animcap');
  let i = 0, timer = null, finish;
  const done = new Promise((r) => (finish = r));
  const counter = h('span.small.muted');
  const show = () => { pic.innerHTML = fs[i].svg; cap.textContent = fs[i].cap; counter.textContent = `${i + 1} / ${fs.length}`; };
  const stopT = () => { clearInterval(timer); timer = null; };
  const play = () => {
    stopT(); let p = 0; i = short[0]; show();
    playBtn.textContent = '⏸ Pause';
    timer = setInterval(() => {
      p++;
      if (p >= short.length) { stopT(); playBtn.textContent = '↻ Play again'; finish(); return; }
      i = short[p]; show();
      if (p === short.length - 1) { stopT(); playBtn.textContent = '↻ Play again'; finish(); }
    }, STEP_MS);
  };
  const playBtn = h('button.btn.btn-sm.btn-teal', { type: 'button', onclick: () => { if (timer) { stopT(); playBtn.textContent = '▶ Play'; } else play(); } }, '⏸ Pause');
  const step = (d) => { stopT(); playBtn.textContent = '▶ Play'; i = Math.max(0, Math.min(fs.length - 1, i + d)); show(); };
  const prev = h('button.btn.btn-sm', { type: 'button', 'aria-label': 'Previous step', onclick: () => step(-1) }, '◀');
  const next = h('button.btn.btn-sm', { type: 'button', 'aria-label': 'Next step', onclick: () => step(1) }, '▶');
  const el = h('div.animbox', h('b', '🎬 Watch how to do it'), pic, cap,
    h('div.animctl', prev, playBtn, next, counter),
    fs.length > short.length ? h('p.small.muted', 'Use ◀ ▶ to see every step slowly.') : null);
  if (short.length === 1) { show(); finish(); playBtn.textContent = '▶ Play'; } else play();
  return { el, done, stop: stopT };
}

/** Counts misses of one kind of question (kept with her school progress, so it syncs). */
export function noteAnimMiss(kind) {
  const s = app.state.school && typeof app.state.school === 'object' ? app.state.school : (app.state.school = {});
  if (!s.am || typeof s.am !== 'object') s.am = {};
  s.am[kind] = Math.min(99, (s.am[kind] || 0) + 1);
  touch();
  return s.am[kind];
}

/**
 * The help shown under a wrong answer: from the 2nd miss of this kind the animation plays by itself;
 * on the 1st miss only a "Show me" button appears. Never holds back Next.
 */
export function animHelp(spec, kind) {
  if (!spec) return null;
  const misses = noteAnimMiss(kind || spec.kind);
  if (misses >= 2) { const p = animPlayer(spec); return p ? { el: p.el, auto: true, stop: p.stop } : null; }
  const box = h('div.animbox.animoffer');
  let p = null;
  const btn = h('button.btn.btn-teal', { type: 'button', onclick: () => { p = animPlayer(spec); if (p) { box.classList.remove('animoffer'); box.replaceChildren(p.el); } } }, '🎬 Show me');
  box.append(btn);
  return { el: box, auto: false, stop: () => p && p.stop() };
}
