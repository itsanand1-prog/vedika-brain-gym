// Runs one game block with a 3-up/1-down staircase: three correct trials in a
// row raise the level, one error lowers it. This holds accuracy near 79%.
import { h, clear, median, sleep } from '../util.js';

export async function runBlock(game, root, opts) {
  const { startLevel = 1, durationSec = 240, fixedLevel = null, maxTrials = Infinity, showTimer = true, onLevel } = opts;
  let level = Math.max(1, Math.min(game.maxLevel, fixedLevel || startLevel));
  const first = level;
  let maxLevel = level, run = 0, trials = 0, correct = 0;
  const rts = [];
  const t0 = performance.now();
  const endAt = t0 + durationSec * 1000;

  clear(root);
  const lvl = h('span.pill.pill-lvl', 'Level ' + level);
  const bar = h('i');
  const head = h('div.game-head', h('div.game-title', h('span.gicon', game.icon), h('b', game.name)), lvl,
    showTimer ? h('div.bar.timebar', bar) : null);
  const area = h('div.game-area');
  const note = h('div.game-note');
  root.append(head, area, note);

  let alive = true;
  const tick = setInterval(() => {
    const f = Math.max(0, 1 - (performance.now() - t0) / (durationSec * 1000));
    bar.style.width = (f * 100).toFixed(1) + '%';
  }, 250);

  try {
    while (alive && performance.now() < endAt && trials < maxTrials) {
      lvl.textContent = 'Level ' + level;
      note.textContent = game.describe ? game.describe(level) : '';
      clear(area);
      const r = await game.trial(level, area, { remainingMs: () => endAt - performance.now() });
      if (!r || r.aborted) break;
      trials++;
      if (r.rt) rts.push(r.rt);
      if (r.correct) {
        correct++;
        if (!fixedLevel && ++run >= 3) {
          run = 0;
          if (level < game.maxLevel) { level++; flash(root, 'up'); onLevel && onLevel(level, 'up'); }
        }
      } else {
        run = 0;
        if (!fixedLevel && level > 1) { level--; flash(root, 'down'); }
      }
      maxLevel = Math.max(maxLevel, level);
      await sleep(350);
    }
  } finally {
    clearInterval(tick);
    alive = false;
  }
  return {
    game: game.id, startLevel: first, endLevel: level, maxLevel, trials, correct,
    accuracy: trials ? +(correct / trials).toFixed(3) : 0,
    medianRtMs: Math.round(median(rts)),
    durationSec: Math.round((performance.now() - t0) / 1000),
  };
}

function flash(root, dir) {
  const f = h('div.lvlflash.' + dir, dir === 'up' ? 'Level up!' : 'A little easier');
  root.appendChild(f);
  setTimeout(() => f.remove(), 900);
}

/** Feedback mark on an element for a moment. */
export async function mark(el, ok, ms = 450) {
  el.classList.add(ok ? 'ok' : 'bad');
  await sleep(ms);
  el.classList.remove('ok', 'bad');
}

/** Big tick or cross over the game area. */
export async function verdict(area, ok, ms = 550) {
  const v = h('div.verdict.' + (ok ? 'ok' : 'bad'), ok ? '✓' : '✗');
  area.appendChild(v);
  await sleep(ms);
  v.remove();
}

/** A "Ready? Go" button so each trial starts when the child is looking. */
export function readyButton(area, label = 'Start') {
  return new Promise((res) => {
    const b = h('button.btn.btn-teal.btn-lg.readybtn', { type: 'button', onclick: () => { b.remove(); res(); } }, label);
    area.appendChild(b);
  });
}
