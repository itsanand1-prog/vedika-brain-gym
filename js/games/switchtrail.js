// 6. Switch Trail: cognitive flexibility. Trail levels: tap 1-A-2-B-3-C in
// order. Switch levels: follow the rule shown by the card's colour.
import { h, sleep, R } from '../util.js';
import { verdict, readyButton } from './engine.js';
import { say } from '../speech.js';

const ABC = 'ABCDEFGH';
const LEVELS = [null,
  { type: 'trail', items: 6, mix: false }, { type: 'trail', items: 8, mix: false }, { type: 'trail', items: 6, mix: true },
  { type: 'trail', items: 8, mix: true }, { type: 'trail', items: 10, mix: true }, { type: 'trail', items: 12, mix: true },
  { type: 'switch', every: 0, ms: 4000 }, { type: 'switch', every: 5, ms: 3800 }, { type: 'switch', every: 3, ms: 3500 },
  { type: 'switch', every: -1, ms: 3200 }, { type: 'switch', every: -1, ms: 2700 },
];

function labels(n, mix) {
  if (!mix) return Array.from({ length: n }, (_, i) => String(i + 1));
  const out = [];
  for (let i = 0; out.length < n; i++) { out.push(String(i + 1)); if (out.length < n) out.push(ABC[i]); }
  return out;
}

function place(n) {
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 5000) {
    const p = { x: R.int(8, 92), y: R.int(8, 92) };
    if (pts.every((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > 260)) pts.push(p);
  }
  while (pts.length < n) pts.push({ x: R.int(8, 92), y: R.int(8, 92) });
  return pts;
}

async function trail(L, area) {
  const order = labels(L.items, L.mix);
  const pts = place(order.length);
  const box = h('div.trail-box');
  const btns = order.map((lab, i) => {
    const b = h('button.trail-dot', { type: 'button', style: { left: pts[i].x + '%', top: pts[i].y + '%' } }, lab);
    box.appendChild(b); return b;
  });
  const msg = h('div.game-msg', L.mix ? 'Tap 1, then A, then 2, then B…' : 'Tap 1, 2, 3… in order.');
  area.append(msg, box);
  await readyButton(area, 'Go');
  const t0 = performance.now();
  let next = 0, errors = 0;
  await new Promise((res) => btns.forEach((b, i) => b.addEventListener('click', () => {
    if (b.classList.contains('done')) return;
    if (i === next) { b.classList.add('done'); next++; if (next === btns.length) res(); }
    else { errors++; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 350); }
  })));
  const ms = performance.now() - t0;
  const correct = errors <= 1 && ms <= order.length * 2500;
  msg.textContent = `${(ms / 1000).toFixed(1)} seconds, ${errors} slip${errors === 1 ? '' : 's'}.`;
  await verdict(area, correct, 800);
  return { correct, rt: ms / order.length };
}

async function switching(L, area) {
  const rules = {
    order: { name: 'Number first?', color: 'blue', test: (c) => /^\d/.test(c) },
    even: { name: 'Even number?', color: 'orange', test: (c) => Number(c.replace(/\D/g, '')) % 2 === 0 },
  };
  const card = h('div.sw-card', '');
  const cue = h('div.sw-cue', '');
  const yes = h('button.btn.btn-lg.sw-yes', { type: 'button', 'data-v': 'y' }, '✓ Yes');
  const no = h('button.btn.btn-lg.sw-no', { type: 'button', 'data-v': 'n' }, '✗ No');
  area.append(h('div.game-msg', 'Blue card: is the number first? Orange card: is the number even?'), cue, card, h('div.sw-row', yes, no));
  await readyButton(area, 'Go');
  let rule = 'order', right = 0, prev = null;
  const rts = [];
  for (let i = 0; i < 10; i++) {
    if (L.every > 0 && i > 0 && i % L.every === 0) rule = rule === 'order' ? 'even' : 'order';
    if (L.every < 0 && i > 0 && R() < 0.4) rule = rule === 'order' ? 'even' : 'order';
    const num = String(R.int(1, 9)), let_ = R.pick('ACEKMRTU'.split(''));
    const txt = R() < 0.5 ? num + let_ : let_ + num;
    const ru = rules[rule];
    card.textContent = txt; card.className = 'sw-card ' + ru.color;
    cue.textContent = ru.name; cue.className = 'sw-cue ' + ru.color;
    if (rule !== prev) { say(ru.name); prev = rule; card.classList.add('switched'); }
    const t0 = performance.now();
    const ans = await new Promise((res) => {
      const tm = setTimeout(() => res(null), L.ms);
      const f = (e) => { clearTimeout(tm); yes.removeEventListener('click', f); no.removeEventListener('click', f); res(e.currentTarget.dataset.v); };
      yes.addEventListener('click', f); no.addEventListener('click', f);
    });
    const ok = ans !== null && (ans === 'y') === ru.test(txt);
    if (ok) { right++; rts.push(performance.now() - t0); }
    card.classList.add(ok ? 'ok' : 'bad');
    await sleep(350);
  }
  const correct = right >= 8;
  card.textContent = `${right} / 10`; card.className = 'sw-card';
  await verdict(area, correct, 800);
  return { correct, rt: rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0 };
}

// "Secret rule": sort cards by colour, shape or number without being told the
// rule. The rule changes quietly after 4 right in a row.
const SR_COL = [['red', '#f0562b'], ['green', '#3e9b3a'], ['blue', '#3657c9']];
const SR_SHAPE = ['●', '▲', '★'];
const srCard = (c) => h('span.sr-face', { style: { color: SR_COL[c.col][1] } }, SR_SHAPE[c.shape].repeat(c.num));

async function secretRule(area) {
  const keys = [0, 1, 2].map((i) => ({ col: i, shape: (i + 1) % 3, num: ((i + 2) % 3) + 1 }));
  const keyBtns = keys.map((k, i) => h('button.sr-key', { type: 'button', 'data-i': i }, srCard(k)));
  const card = h('div.sr-card', '');
  const msg = h('div.game-msg', 'Find the secret rule! Tap the top card that goes with the bottom card.');
  const fb = h('div.sr-fb', '');
  area.append(msg, h('div.sr-keys', keyBtns), fb, card);
  say('Find the secret rule. Tap the top card that goes with the bottom card.');
  await readyButton(area, 'Go');
  const rules = R.shuffle(['col', 'shape', 'num']);
  let ri = 0, run = 0, right = 0, changed = false;
  const N = 12, rts = [];
  for (let t = 0; t < N; t++) {
    // a card that matches each key card on exactly one feature, so every choice tests a different rule
    const perm = R.shuffle([0, 1, 2]);
    const c = { col: keys[perm[0]].col, shape: keys[perm[1]].shape, num: keys[perm[2]].num };
    card.replaceChildren(srCard(c));
    const t0 = performance.now();
    const i = await new Promise((res) => keyBtns.forEach((b) => { b.onclick = () => res(Number(b.dataset.i)); }));
    const rule = rules[ri % 3];
    const ok = keys[i][rule] === c[rule];
    if (ok) { right++; run++; rts.push(performance.now() - t0); fb.textContent = '✓ Right'; fb.className = 'sr-fb ok'; }
    else { run = 0; fb.textContent = changed ? '✗ The secret rule has changed!' : '✗ Not that one'; fb.className = 'sr-fb bad'; changed = false; }
    if (run >= 4) { ri++; run = 0; changed = true; }
    await sleep(500);
  }
  keyBtns.forEach((b) => { b.onclick = null; b.disabled = true; });
  const correct = right >= 8;
  msg.textContent = `${right} of ${N} right.`;
  await verdict(area, correct, 900);
  return { correct, rt: rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0 };
}

let trialNo = 0;
export default {
  id: 'switchtrail', name: 'Switch Trail', icon: '🔀', skill: 'Switching between rules (flexibility)',
  maxLevel: LEVELS.length - 1,
  review: true, // short trials: can take a Quick review round
  intro: 'Join the dots in order: 1, A, 2, B, 3, C. Later, the card colour tells you which rule to use. Sometimes you must find a secret rule.',
  describe: (lv) => { const L = LEVELS[lv]; return L.type === 'trail' ? `${L.items} dots` : 'Colour rules'; },
  trial(level, area) {
    trialNo++;
    if (level >= 4 && trialNo % 3 === 0) return secretRule(area);
    const L = LEVELS[level]; return L.type === 'trail' ? trail(L, area) : switching(L, area);
  },
};
