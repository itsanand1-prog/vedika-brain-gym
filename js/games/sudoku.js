// Mini Sudoku: 4 x 4 (boxes 2 x 2) and 6 x 6 (boxes 2 x 3), each with exactly
// one solution. Tap a box, then a number. Numbers that clash in a row, column
// or box turn red. Hint fills the easiest empty box.
import { h, rng, newSeed } from '../util.js';
import { verdict } from './engine.js';
import { say } from '../speech.js';

// n: size; bw x bh: box width and height; givens: numbers shown at the start (fewer = harder)
export const SD_LEVELS = [null,
  { n: 4, bw: 2, bh: 2, givens: 10, label: '4 x 4, many numbers given' },
  { n: 4, bw: 2, bh: 2, givens: 8, label: '4 x 4' },
  { n: 4, bw: 2, bh: 2, givens: 6, label: '4 x 4, few numbers given' },
  { n: 6, bw: 3, bh: 2, givens: 22, label: '6 x 6, many numbers given' },
  { n: 6, bw: 3, bh: 2, givens: 18, label: '6 x 6' },
  { n: 6, bw: 3, bh: 2, givens: 14, label: '6 x 6, few numbers given' },
];

const boxOf = (L, r, c) => Math.floor(r / L.bh) * (L.n / L.bw) + Math.floor(c / L.bw);
function ok(L, g, r, c, v) {
  for (let i = 0; i < L.n; i++) if (g[r][i] === v || g[i][c] === v) return false;
  const r0 = r - (r % L.bh), c0 = c - (c % L.bw);
  for (let y = r0; y < r0 + L.bh; y++) for (let x = c0; x < c0 + L.bw; x++) if (g[y][x] === v) return false;
  return true;
}
/** Count solutions, stopping at `limit`. */
function countSol(L, g, limit = 2) {
  let found = 0;
  const rec = () => {
    let best = null, bestC = null;
    for (let r = 0; r < L.n && found < limit; r++) for (let c = 0; c < L.n; c++) if (!g[r][c]) {
      const cand = []; for (let v = 1; v <= L.n; v++) if (ok(L, g, r, c, v)) cand.push(v);
      if (!best || cand.length < bestC.length) { best = [r, c]; bestC = cand; }
    }
    if (!best) { found++; return; }
    for (const v of bestC) { g[best[0]][best[1]] = v; rec(); g[best[0]][best[1]] = 0; if (found >= limit) return; }
  };
  rec();
  return found;
}

export function makeSudoku(level, r) {
  const L = SD_LEVELS[level];
  const g = Array.from({ length: L.n }, () => Array(L.n).fill(0));
  const fill = (k) => {
    if (k === L.n * L.n) return true;
    const y = Math.floor(k / L.n), x = k % L.n;
    for (const v of r.shuffle(Array.from({ length: L.n }, (_, i) => i + 1))) if (ok(L, g, y, x, v)) { g[y][x] = v; if (fill(k + 1)) return true; g[y][x] = 0; }
    return false;
  };
  fill(0);
  const sol = g.map((row) => row.slice());
  const puz = g.map((row) => row.slice());
  let shown = L.n * L.n;
  for (const k of r.shuffle(Array.from({ length: L.n * L.n }, (_, i) => i))) {
    if (shown <= L.givens) break;
    const y = Math.floor(k / L.n), x = k % L.n, keep = puz[y][x];
    puz[y][x] = 0;
    if (countSol(L, puz.map((row) => row.slice())) !== 1) puz[y][x] = keep; else shown--;
  }
  return { L, level, sol, puz };
}

export default {
  id: 'sudoku', name: 'Mini Sudoku', icon: '🔢', skill: 'Logic with numbers (deduction)',
  maxLevel: SD_LEVELS.length - 1,
  upAfter: 1,
  keepLevel: true,
  noOffRamp: true,
  intro: 'Fill the grid so every row, every column and every thick box has each number once. Tap a box, then tap a number.',
  describe: (lv) => SD_LEVELS[lv].label,
  trial(level, area) { return playSudoku(makeSudoku(level, rng(newSeed())), area); },
};

/** One puzzle. Resolves { correct, hold, stars, solved, rt }. Also used by Treasure puzzles. */
export async function playSudoku(pz, area) {
  const { L, sol, puz } = pz;
  const g = puz.map((row) => row.slice());
  const fixed = puz.map((row) => row.map((v) => v > 0));
  let sel = null, hints = 0, gaveUp = false;
  const t0 = performance.now();
  const cells = [];
  const grid = h('div.sd-grid', { style: { gridTemplateColumns: `repeat(${L.n}, 1fr)` } });
  for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) {
    const b = h('button.sd-cell' + (fixed[y][x] ? '.fixed' : ''), { type: 'button', 'aria-label': `row ${y + 1} column ${x + 1}` });
    if ((x + 1) % L.bw === 0 && x < L.n - 1) b.classList.add('sd-rb');
    if ((y + 1) % L.bh === 0 && y < L.n - 1) b.classList.add('sd-bb');
    b.addEventListener('click', () => { if (fixed[y][x]) return; sel = [y, x]; paint(); });
    cells.push(b); grid.appendChild(b);
  }
  const pad = h('div.sd-pad', Array.from({ length: L.n }, (_, i) => h('button.key.sd-num', { type: 'button', onclick: () => put(i + 1) }, String(i + 1))),
    h('button.key.key-del', { type: 'button', 'aria-label': 'clear', onclick: () => put(0) }, '⌫'));
  const status = h('div.lg-status', 'Tap an empty box, then a number.');
  const hintBtn = h('button.btn.btn-sm.btn-sun', { type: 'button' }, '💡 Hint');
  const giveBtn = h('button.btn.btn-sm', { type: 'button' }, 'Show answer');
  area.append(h('div.game-msg', `Each row, column and thick box has 1 to ${L.n} once.`), grid, pad, status, h('div.row-btns.lg-btns', hintBtn, giveBtn));

  const clash = (y, x) => {
    const v = g[y][x]; if (!v) return false;
    for (let i = 0; i < L.n; i++) { if (i !== x && g[y][i] === v) return true; if (i !== y && g[i][x] === v) return true; }
    for (let yy = 0; yy < L.n; yy++) for (let xx = 0; xx < L.n; xx++) if ((yy !== y || xx !== x) && boxOf(L, yy, xx) === boxOf(L, y, x) && g[yy][xx] === v) return true;
    return false;
  };
  function paint() {
    for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) {
      const b = cells[y * L.n + x];
      b.textContent = g[y][x] ? String(g[y][x]) : '';
      b.classList.toggle('sel', !!sel && sel[0] === y && sel[1] === x);
      b.classList.toggle('clash', !fixed[y][x] && clash(y, x));
    }
  }
  let resolveDone;
  const ended = new Promise((res) => { resolveDone = res; });
  function put(v) {
    if (!sel) { status.textContent = 'First tap an empty box.'; return; }
    g[sel[0]][sel[1]] = v; paint();
    if (g.every((row, y) => row.every((val, x) => val === sol[y][x]))) done();
    else if (g.every((row) => row.every((val) => val))) status.textContent = 'The grid is full, but something does not fit. Look for red numbers.';
    else status.textContent = '';
  }
  hintBtn.addEventListener('click', () => {
    hints++;
    // first fix a wrong number, else fill the empty box with the fewest choices
    for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) if (g[y][x] && g[y][x] !== sol[y][x]) { g[y][x] = 0; sel = [y, x]; paint(); status.textContent = 'That box was not right, so I cleared it.'; return; }
    let best = null, bestN = 99;
    for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) if (!g[y][x]) {
      let c = 0; for (let v = 1; v <= L.n; v++) if (ok(L, g, y, x, v)) c++;
      if (c < bestN) { bestN = c; best = [y, x]; }
    }
    if (!best) return;
    sel = best;
    g[best[0]][best[1]] = sol[best[0]][best[1]];
    paint();
    status.textContent = `This box can only be ${sol[best[0]][best[1]]}. Can you see why?`;
    if (g.every((row, y) => row.every((val, x) => val === sol[y][x]))) done();
  });
  giveBtn.addEventListener('click', () => { gaveUp = true; for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) g[y][x] = sol[y][x]; paint(); done(); });
  let finished = false;
  async function done() {
    if (finished) return; finished = true;
    sel = null; paint();
    [...cells, ...pad.querySelectorAll('button'), hintBtn, giveBtn].forEach((b) => { b.disabled = true; });
    const clean = !gaveUp && hints === 0;
    status.textContent = gaveUp ? 'Here is the answer.' : clean ? 'Solved with no hints! ⭐⭐⭐' : 'Solved! ⭐';
    if (!gaveUp) { say(clean ? 'Solved with no hints. Three stars!' : 'Solved!'); await verdict(area, true, 600); }
    const next = h('button.btn.btn-primary', { type: 'button' }, 'Next');
    area.appendChild(next);
    await new Promise((r) => next.addEventListener('click', r, { once: true }));
    resolveDone({ correct: clean, hold: !gaveUp && !clean, stars: gaveUp ? 0 : clean ? 3 : 1, solved: !gaveUp, rt: performance.now() - t0 });
  }
  paint();
  return ended;
}
