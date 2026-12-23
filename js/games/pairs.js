// Pairs with the Bird: a turn-taking card-matching game. Turn over two cards;
// a match keeps your turn. The bird remembers some cards it has seen, more at
// higher levels. A win or a tie counts as correct.
import { h, sleep, R } from '../util.js';
import { verdict, readyButton } from './engine.js';
import { say } from '../speech.js';
import { count } from '../rewards.js';

const FACES = ['🍎', '🐘', '🚲', '⭐', '🌵', '🐟', '🎈', '🍌', '🦋', '🚀', '🎸', '🐢', '☂️', '🍉', '🦁', '🏠'];
// cards: number of cards; mem: chance the bird remembers a card it has seen
export const PAIR_LEVELS = [null,
  { cards: 12, cols: 4, mem: 0.25 }, { cards: 12, cols: 4, mem: 0.45 }, { cards: 16, cols: 4, mem: 0.4 },
  { cards: 16, cols: 4, mem: 0.6 }, { cards: 20, cols: 5, mem: 0.6 }, { cards: 20, cols: 5, mem: 0.8 },
];

export default {
  id: 'pairs', name: 'Pairs with the Bird', icon: '🃏', skill: 'Remembering where things are (visuospatial memory)',
  maxLevel: PAIR_LEVELS.length - 1,
  upAfter: 1,
  intro: 'Take turns with the bird. Turn over two cards. If they match, you keep them and go again. Remember where the cards are!',
  describe: (lv) => `${PAIR_LEVELS[lv].cards} cards`,
  async trial(level, area) {
    const L = PAIR_LEVELS[level];
    const faces = R.shuffle(R.sample(FACES, L.cards / 2).flatMap((f) => [f, f]));
    const score = { me: 0, bird: 0 };
    const board = h('div.pair-board', { style: { gridTemplateColumns: `repeat(${L.cols}, 1fr)` } });
    const cards = faces.map((f, i) => h('button.pair-card', { type: 'button', 'data-i': i, 'aria-label': 'card ' + (i + 1), disabled: true }, ''));
    cards.forEach((c) => board.appendChild(c));
    const sc = h('div.pair-score', '');
    const msg = h('div.game-msg', 'Your turn first.');
    const drawScore = () => { sc.textContent = `You ${score.me}  ·  🐦 Bird ${score.bird}`; };
    drawScore();
    area.append(sc, msg, board);
    await readyButton(area, 'Start');
    const gone = new Set();
    const memory = new Map(); // index -> face, what the bird remembers
    const t0 = performance.now();
    const show = (i) => { cards[i].textContent = faces[i]; cards[i].classList.add('up'); };
    const hide = (i) => { cards[i].textContent = ''; cards[i].classList.remove('up'); };
    const see = (i) => { if (R() < L.mem) memory.set(i, faces[i]); };
    const left = () => cards.map((_, i) => i).filter((i) => !gone.has(i));

    const myPick = () => new Promise((res) => {
      const avail = left();
      avail.forEach((i) => { if (!cards[i].classList.contains('up')) cards[i].disabled = false; });
      const f = (e) => { cards.forEach((c) => { c.disabled = true; c.removeEventListener('click', f); }); res(Number(e.currentTarget.dataset.i)); };
      avail.forEach((i) => cards[i].addEventListener('click', f));
    });

    let turn = 'me';
    while (gone.size < cards.length) {
      let a, b;
      if (turn === 'me') {
        msg.textContent = 'Your turn: turn over two cards.';
        a = await myPick(); show(a); see(a);
        b = await myPick(); show(b); see(b);
      } else {
        msg.textContent = 'The bird is thinking…';
        await sleep(700);
        const avail = left();
        const known = [...memory.entries()].filter(([i]) => !gone.has(i));
        const pairKnown = known.find(([i, f]) => known.some(([j, g]) => j !== i && g === f));
        if (pairKnown) { a = pairKnown[0]; b = known.find(([j, g]) => j !== a && g === pairKnown[1])[0]; }
        else {
          a = R.pick(avail.filter((i) => !memory.has(i))) ?? R.pick(avail);
          show(a); see(a); await sleep(600);
          const match = known.find(([j, g]) => j !== a && g === faces[a]);
          b = match ? match[0] : (R.pick(avail.filter((i) => i !== a && !memory.has(i))) ?? R.pick(avail.filter((i) => i !== a)));
        }
        show(a); await sleep(300); show(b); see(a); see(b);
      }
      await sleep(900);
      if (faces[a] === faces[b]) {
        gone.add(a); gone.add(b); memory.delete(a); memory.delete(b);
        cards[a].classList.add(turn === 'me' ? 'mine' : 'birds'); cards[b].classList.add(turn === 'me' ? 'mine' : 'birds');
        score[turn] += 1; drawScore();
        if (turn === 'me') say('A pair!');
      } else {
        hide(a); hide(b);
        turn = turn === 'me' ? 'bird' : 'me';
      }
    }
    const correct = score.me >= score.bird;
    msg.textContent = score.me > score.bird ? `You win, ${score.me} pairs to ${score.bird}!` : score.me === score.bird ? `A tie, ${score.me} each!` : `The bird wins this time, ${score.bird} to ${score.me}.`;
    if (score.me > score.bird && level === PAIR_LEVELS.length - 1) count('beatBirdTop');
    await verdict(area, correct, 1200);
    return { correct, rt: (performance.now() - t0) / (cards.length / 2) };
  },
};
