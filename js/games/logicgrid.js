// Logic Grid: deduction puzzles. Read the clues; tap a box once for a cross
// (no), twice for a tick (yes). A tick crosses out the rest of its row and
// column. Puzzles are made fresh each time (see logicgrid-core.js).
import { h, sleep, rng, newSeed } from '../util.js';
import { verdict } from './engine.js';
import { say } from '../speech.js';
import { app } from '../state.js';
import { count } from '../rewards.js';
import { LG_LEVELS, generate, emptyMarks, pairKey, label, icon, isSolved, wrongMarks, nextHint, solve } from './logicgrid-core.js';

const SHOW = { 0: '', 1: '✓', '-1': '✗' };

export default {
  id: 'logicgrid', name: 'Logic Grid', icon: '🧩', skill: 'Thinking step by step (deduction)',
  maxLevel: LG_LEVELS.length - 1,
  upAfter: 1,          // one clean solve moves up a level
  keepLevel: true,     // start where she left off, not one below her best
  noOffRamp: true,
  intro: 'Some children each have different things. Use the clues to find out who has what. Tap a box once for ✗ (no) and twice for ✓ (yes).',
  describe: (lv) => LG_LEVELS[lv].label,
  async trial(level, area, opts = {}) {
    const remainingMs = opts.remainingMs || (() => Infinity);
    const wait = h('div.game-msg', 'Making your puzzle…');
    area.appendChild(wait);
    await sleep(30);
    const pz = generate(level, rng(newSeed()));
    wait.remove();
    const first = !(app.state && app.state.levels.logicgrid && app.state.levels.logicgrid.plays);
    return playPuzzle(pz, area, { remainingMs, tip: first && level === 1 });
  },
};

/** Run one puzzle in `area`. Resolves { correct, hold, stars, rt }. Also used by Treasure puzzles. */
export async function playPuzzle(pz, area, { remainingMs = () => Infinity, onDone, tip = false } = {}) {
  const { n, k } = pz;
  const kid = emptyMarks(n, k);
  const truth = solve(n, k, pz.clues).marks;
  let hints = 0, gaveUp = false, finished = false;
  const t0 = performance.now();

  const msg = h('div.game-msg.lg-msg', 'Who has what? Read every clue.');
  const clueList = h('ol.lg-clues', pz.clues.map((c) => h('li', { role: 'button', tabindex: '0', onclick: (e) => e.currentTarget.classList.toggle('used') }, c.text)));
  const cellEls = {};
  const table = buildTable();
  const status = h('div.lg-status', tip ? { 'data-tip': '1' } : null, tip ? `How to start: clue 1 names a child and a thing. Find that child's row and that thing's column, then tap the box twice for ✓.` : '');
  const hintBtn = h('button.btn.btn-sm.btn-sun', { type: 'button' }, '💡 Hint');
  const checkBtn = h('button.btn.btn-sm', { type: 'button' }, 'Check my grid');
  const giveBtn = h('button.btn.btn-sm', { type: 'button' }, 'Show answer');
  area.append(msg, h('div.lg-wrap', h('div.lg-scroll', table), h('div.lg-side', h('b', 'Clues'), clueList, h('p.small.muted', 'Tap a clue to mark it as used.'))), status, h('div.row-btns.lg-btns', hintBtn, checkBtn, giveBtn));
  say('Who has what? Read every clue.');

  let timeNoted = false;
  const timeWatch = setInterval(() => {
    if (!area.isConnected) { clearInterval(timeWatch); return; }
    if (!timeNoted && !finished && remainingMs() <= 0) { timeNoted = true; status.textContent = 'Time is up for games. Finish this grid, or tap Show answer.'; }
  }, 1000);

  function buildTable() {
    // columns: categories 1..k; rows: names, then (when clues link two things) categories k..2
    const t = h('table.lg-grid');
    const head = h('tr', h('th.lg-corner'));
    for (let c = 1; c <= k; c++) for (let v = 0; v < n; v++) {
      head.appendChild(h('th.lg-col' + (v === 0 ? '.lg-gstart' : ''), { title: label(pz, c, v) }, h('span.lg-vt', h('span.lg-ic', icon(pz, c, v)), ' ', label(pz, c, v))));
    }
    t.appendChild(head);
    const linked = pz.clues.some((c) => c.a.c !== 0);
    const bands = [0].concat(linked ? Array.from({ length: k - 1 }, (_, i) => k - i) : []);
    for (const r of bands) {
      for (let vr = 0; vr < n; vr++) {
        const tr = h('tr' + (vr === 0 ? '.lg-rstart' : ''));
        tr.appendChild(h('th.lg-row', r === 0 ? h('b', pz.names[vr]) : [h('span.lg-ic', icon(pz, r, vr)), ' ', label(pz, r, vr)]));
        for (let c = 1; c <= k; c++) for (let vc = 0; vc < n; vc++) {
          if (r !== 0 && c >= r) { tr.appendChild(h('td.lg-none' + (vc === 0 ? '.lg-gstart' : ''))); continue; }
          const key = r === 0 ? pairKey(0, c) : pairKey(c, r);
          const i = r === 0 ? vr : vc, j = r === 0 ? vc : vr;
          const b = h('button.lg-cell', { type: 'button', 'aria-label': `${label(pz, r, vr)} and ${label(pz, c, vc)}` });
          b.addEventListener('click', () => tap(key, i, j));
          cellEls[`${key}:${i}:${j}`] = b;
          tr.appendChild(h('td' + (vc === 0 ? '.lg-gstart' : ''), b));
        }
        t.appendChild(tr);
      }
    }
    return t;
  }

  const paint = () => {
    for (const [id, el] of Object.entries(cellEls)) {
      const [key, i, j] = id.split(':');
      const x = kid[key][+i][+j];
      el.textContent = SHOW[x];
      el.classList.toggle('yes', x === 1); el.classList.toggle('no', x === -1);
    }
  };
  const clearGlow = () => {
    if (status.dataset.tip && Object.values(kid).some((b) => b.some((r) => r.includes(1)))) delete status.dataset.tip; Object.values(cellEls).forEach((e) => e.classList.remove('glow', 'bad')); clueList.querySelectorAll('li').forEach((li) => li.classList.remove('glow')); };

  function tap(key, i, j) {
    if (finished) return;
    clearGlow();
    const cur = kid[key][i][j];
    const nxt = cur === 0 ? -1 : cur === -1 ? 1 : 0;
    kid[key][i][j] = nxt;
    if (nxt === 1) for (let x = 0; x < n; x++) { if (x !== j && kid[key][i][x] === 0) kid[key][i][x] = -1; if (x !== i && kid[key][x][j] === 0) kid[key][x][j] = -1; }
    paint();
    if (isSolved(kid, n, k)) {
      const wrong = wrongMarks(pz, kid).filter((w) => w.key.startsWith('0-'));
      if (!wrong.length) done(); else status.textContent = 'Every name has a tick in each part, but something does not fit. Tap Check my grid.';
    } else if (!status.dataset.tip) status.textContent = '';
  }

  hintBtn.addEventListener('click', () => {
    if (finished) return;
    clearGlow(); hints++;
    const wrong = wrongMarks(pz, kid);
    if (wrong.length) {
      wrong.forEach((w) => cellEls[`${w.key}:${w.i}:${w.j}`]?.classList.add('bad'));
      status.textContent = `${wrong.length === 1 ? 'One box does' : wrong.length + ' boxes do'} not fit the clues. Tap ${wrong.length === 1 ? 'it' : 'them'} to change.`;
      return;
    }
    const hnt = nextHint(pz, kid);
    if (!hnt) { status.textContent = 'Your grid is complete!'; return; }
    cellEls[`${hnt.key}:${hnt.i}:${hnt.j}`]?.classList.add('glow');
    if (hnt.clue !== undefined) {
      clueList.children[hnt.clue].classList.add('glow');
      status.textContent = `Read clue ${hnt.clue + 1} again. It tells you what goes in the glowing box.`;
    } else if (hnt.rule === 'row') status.textContent = 'Look at the glowing box. Its row or its column has only one place left.';
    else status.textContent = 'Look at the glowing box. Join two facts you already know.';
  });

  checkBtn.addEventListener('click', () => {
    if (finished) return;
    clearGlow(); hints++;
    const wrong = wrongMarks(pz, kid);
    wrong.forEach((w) => cellEls[`${w.key}:${w.i}:${w.j}`]?.classList.add('bad'));
    status.textContent = wrong.length ? `${wrong.length} box${wrong.length === 1 ? '' : 'es'} to fix. They are shown in red.` : 'Everything so far is right. Keep going!';
  });

  let resolveDone;
  const ended = new Promise((r) => { resolveDone = r; });

  giveBtn.addEventListener('click', () => {
    if (finished) return;
    gaveUp = true;
    for (const key of Object.keys(kid)) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) kid[key][i][j] = truth[key][i][j];
    paint();
    done();
  });

  async function done() {
    finished = true;
    clearInterval(timeWatch);
    clearGlow();
    [hintBtn, checkBtn, giveBtn].forEach((b) => { b.disabled = true; });
    Object.values(cellEls).forEach((b) => { b.disabled = true; });
    const solvedClean = !gaveUp && hints === 0;
    const stars = gaveUp ? 0 : hints === 0 ? 3 : 1;
    if (!gaveUp) await verdict(area, true, 600);
    status.textContent = gaveUp ? 'Here is the answer. Read each clue and see how it fits.' : solvedClean ? 'Solved with no hints! ⭐⭐⭐' : 'Solved! ⭐';
    if (!gaveUp) say(solvedClean ? 'Solved with no hints. Three stars!' : 'Solved! One star.');
    const summary = h('div.lg-summary', pz.names.map((nm, p) => h('div.lg-sumrow', h('b', nm), Array.from({ length: k }, (_, c) => h('span', `${icon(pz, c + 1, pz.sol[c + 1][p])} ${label(pz, c + 1, pz.sol[c + 1][p])}`)))));
    const next = h('button.btn.btn-primary', { type: 'button' }, 'Next');
    area.append(summary, next);
    await new Promise((r) => next.addEventListener('click', r, { once: true }));
    if (!gaveUp && n >= 4) count('lgBig');
    const out = { correct: solvedClean, hold: !gaveUp && !solvedClean, stars, rt: performance.now() - t0, solved: !gaveUp };
    if (onDone) onDone(out);
    resolveDone(out);
  }

  paint();
  return ended;
}
