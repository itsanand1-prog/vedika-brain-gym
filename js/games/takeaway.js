// Stone Take-away: a strategy game against the bird. Players take turns
// taking stones; whoever takes the LAST stone wins. Tap a stone to take it and
// every stone after it in that row. Vedika always moves first from a position
// she can win, so careful planning beats the bird even at the top level.
import { h, sleep, R, rng } from '../util.js';
import { verdict } from './engine.js';
import { say } from '../speech.js';
import { count } from '../rewards.js';

// piles: [min, max] per pile; max: most stones in one turn (0 = any number from one row); slip: chance the bird plays a random move
export const TK_LEVELS = [null,
  { piles: [[7, 11]], max: 2, slip: 0.6, label: '1 row, take 1 or 2' },
  { piles: [[9, 14]], max: 3, slip: 0.4, label: '1 row, take 1, 2 or 3' },
  { piles: [[2, 5], [2, 5]], max: 0, slip: 0.4, label: '2 rows, take any number from one row' },
  { piles: [[3, 7], [3, 7]], max: 0, slip: 0.15, label: '2 rows, a sharper bird' },
  { piles: [[1, 5], [2, 5], [2, 6]], max: 0, slip: 0.15, label: '3 rows' },
  { piles: [[2, 6], [2, 6], [3, 7]], max: 0, slip: 0, label: '3 rows, the bird never slips' },
];
const TIPS = [null,
  'Try to leave the bird 3, 6 or 9 stones. Then whatever it takes, you can make it 3, 6 or 9 again.',
  'Try to leave the bird 4, 8 or 12 stones.',
  'Try to leave two rows that are the same length. Then copy the bird on the other row.',
  'Try to leave two rows that are the same length. Then copy the bird on the other row.',
  'Think about which positions the bird cannot win from, and leave it one of those. Two equal rows, with the third row empty, is one.',
  'Think about which positions the bird cannot win from, and leave it one of those. Two equal rows, with the third row empty, is one.',
];

const nimSum = (p) => p.reduce((a, b) => a ^ b, 0);
const total = (p) => p.reduce((a, b) => a + b, 0);
/** A winning move for the player to move, or null if none exists. */
function winningMove(p, max) {
  if (max) { const k = p[0] % (max + 1); return k ? { pile: 0, take: k } : null; }
  const x = nimSum(p);
  if (!x) return null;
  for (let i = 0; i < p.length; i++) { const t = p[i] ^ x; if (t < p[i]) return { pile: i, take: p[i] - t }; }
  return null;
}
function randomMove(p, max, r) {
  const rows = p.map((n, i) => i).filter((i) => p[i] > 0);
  const pile = r.pick(rows);
  return { pile, take: r.int(1, max ? Math.min(max, p[pile]) : p[pile]) };
}

/** Starting piles from which the first player can win. */
export function makePiles(level, r) {
  const L = TK_LEVELS[level];
  for (;;) {
    const p = L.piles.map(([a, b]) => r.int(a, b));
    if (winningMove(p, L.max)) return p;
  }
}

export default {
  id: 'takeaway', name: 'Stone Take-away', icon: '🪨', skill: 'Planning ahead (strategy)',
  maxLevel: TK_LEVELS.length - 1,
  upAfter: 1,
  keepLevel: true,
  noOffRamp: true,
  intro: 'You and the bird take turns taking stones. Whoever takes the LAST stone wins. Tap a stone to take it and the stones after it in that row.',
  describe: (lv) => TK_LEVELS[lv].label,
  trial(level, area) { return playTakeaway(level, area, R); },
};

/** One game. Resolves { correct, hold, solved, rt }. */
export async function playTakeaway(level, area, r = R) {
  const L = TK_LEVELS[level];
  const piles = makePiles(level, r);
  const t0 = performance.now();
  let hinted = false;
  const rule = L.max ? `Take 1 to ${L.max} stones each turn.` : 'Each turn, take as many stones as you like, from ONE row.';
  const msg = h('div.game-msg', `${rule} Take the last stone to win.`);
  const board = h('div.tk-board');
  const status = h('div.lg-status', 'Your turn first.');
  const tip = h('p.exp', TIPS[level]); tip.hidden = true;
  const hintBtn = h('button.link', { type: 'button', onclick: () => { hinted = true; tip.hidden = false; hintBtn.hidden = true; } }, '💡 Show a tip');
  area.append(msg, board, status, hintBtn, tip);
  say(`${rule} Take the last stone to win.`);

  const draw = (canTap, onTake) => {
    board.replaceChildren(...piles.map((n, pi) => h('div.tk-row', h('span.tk-lab', piles.length > 1 ? `Row ${pi + 1}` : ''),
      ...Array.from({ length: n }, (_, si) => h('button.tk-stone', {
        type: 'button', disabled: !canTap, 'aria-label': `row ${pi + 1} stone ${si + 1}`,
        onclick: () => onTake && onTake(pi, n - si),
        onmouseenter: (e) => { if (!canTap) return; [...e.currentTarget.parentNode.querySelectorAll('.tk-stone')].forEach((s, k) => s.classList.toggle('pick', k >= si)); },
        onmouseleave: (e) => { [...e.currentTarget.parentNode.querySelectorAll('.tk-stone')].forEach((s) => s.classList.remove('pick')); },
      })))));
  };
  const myMove = () => new Promise((res) => {
    draw(true, (pile, take) => {
      if (L.max && take > L.max) { status.textContent = `You can take at most ${L.max} stones. Tap a stone nearer the end.`; return; }
      res({ pile, take });
    });
  });

  let winner = null;
  while (!winner) {
    status.textContent = 'Your turn.';
    const m = await myMove();
    piles[m.pile] -= m.take;
    if (!total(piles)) { winner = 'me'; break; }
    draw(false);
    status.textContent = 'The bird is thinking…';
    await sleep(900);
    const best = winningMove(piles, L.max);
    const b = best && r() >= L.slip ? best : randomMove(piles, L.max, r);
    piles[b.pile] -= b.take;
    status.textContent = `The bird took ${b.take} stone${b.take === 1 ? '' : 's'}${piles.length > 1 ? ` from row ${b.pile + 1}` : ''}.`;
    if (!total(piles)) { winner = 'bird'; break; }
    await sleep(500);
  }
  draw(false);
  const won = winner === 'me';
  status.textContent = won ? 'You took the last stone. You win!' : 'The bird took the last stone. Try a new plan next time!';
  if (won && level === TK_LEVELS.length - 1) count('beatBirdTop');
  await verdict(area, won, 1000);
  return { correct: won && !hinted, hold: won && hinted, solved: won, rt: performance.now() - t0 };
}

export { rng };
