// Step and Link: two quick thinking tasks that take turns.
// Step Order: tap the steps of an everyday job in the right order (planning).
// Word Trios: find the two words that belong with a given word (analogy and
// classification).
// Link Detective: complete an analogy; the link is first said in words, then only
// implied, and at the top level she names the link (Fast ForWord review, 27 Dec 2026).
// All content is original.
import { h, R } from '../util.js';
import { verdict } from './engine.js';
import { say } from '../speech.js';

export const STEPS = [
  { job: 'Plant a seed', s: ['Fill a pot with soil', 'Make a small hole in the soil', 'Drop the seed in the hole', 'Cover the seed with soil', 'Water the pot', 'Keep the pot in the sun'] },
  { job: 'Brush your teeth', s: ['Wet the toothbrush', 'Put toothpaste on the brush', 'Brush all your teeth', 'Spit out the foam', 'Rinse your mouth', 'Rinse the brush and put it away'] },
  { job: 'Make lemonade', s: ['Wash the lemons', 'Cut the lemons in half', 'Squeeze the juice into a jug', 'Add water and sugar', 'Stir until the sugar melts', 'Pour it into glasses'] },
  { job: 'Make a cup of tea', s: ['Pour water into a pan', 'Boil the water', 'Add tea leaves', 'Add milk and sugar', 'Boil it once more', 'Strain the tea into a cup'] },
  { job: 'Get ready for school', s: ['Wake up', 'Brush your teeth', 'Take a bath', 'Put on your uniform', 'Eat breakfast', 'Pick up your school bag'] },
  { job: 'Post a letter', s: ['Write the letter', 'Fold it', 'Put it in an envelope', 'Write the address on the envelope', 'Stick a stamp on it', 'Drop it in the post box'] },
  { job: 'Make a sandwich', s: ['Wash your hands', 'Take two slices of bread', 'Spread butter on one slice', 'Add cucumber and tomato slices', 'Put the other slice on top', 'Cut it in half'] },
  { job: 'Wash your hands', s: ['Turn on the tap', 'Wet your hands', 'Rub soap on your hands', 'Scrub for 20 seconds', 'Rinse off the soap', 'Dry your hands'] },
  { job: 'Cross the road', s: ['Stop at the edge of the road', 'Look right', 'Look left', 'Look right again', 'Walk across when it is clear', 'Keep looking while you cross'] },
  { job: 'Bake a cake', s: ['Mix flour, sugar and eggs', 'Pour the mix into a tin', 'Put the tin in the hot oven', 'Wait until it is baked', 'Take it out and let it cool', 'Cut a slice'] },
  { job: 'Make a paper boat', s: ['Take a sheet of paper', 'Fold it in half', 'Fold the top corners down', 'Fold the bottom strips up', 'Open it out into a boat', 'Float it in water'] },
  { job: 'Go on a train trip', s: ['Buy a ticket', 'Go to the station', 'Find the right platform', 'Get on the train', 'Find your seat', 'Get off at your stop'] },
  { job: 'Water from cloud to tap', s: ['The sun warms the sea', 'Water turns into vapour', 'Vapour cools into clouds', 'Rain falls on the hills', 'Rivers fill a lake', 'Pipes bring water to the tap'] },
  { job: 'A butterfly grows', s: ['A butterfly lays an egg', 'A caterpillar hatches', 'The caterpillar eats leaves', 'It makes a pupa', 'It changes inside the pupa', 'A butterfly comes out'] },
  { job: 'Make a phone call', s: ['Pick up the phone', 'Find the number', 'Dial the number', 'Wait for an answer', 'Say hello and talk', 'Say goodbye and hang up'] },
  { job: 'Wash a plate', s: ['Scrape off leftover food', 'Wet the plate', 'Rub it with soap', 'Rinse it with water', 'Let it dry on the rack', 'Put it in the cupboard'] },
  { job: 'Read a library book', s: ['Go to the library', 'Choose a book', 'Show your library card', 'Take the book home', 'Read the book', 'Return it on time'] },
  { job: 'Grow a mango tree', s: ['Eat the mango', 'Clean the seed', 'Plant the seed', 'Water it every day', 'A small plant grows', 'Years later, it gives mangoes'] },
];

// [given, partner in column B, partner in column C]: the three belong together
export const TRIOS = [
  ['seed', 'sprout', 'tree'], ['egg', 'caterpillar', 'butterfly'], ['cloud', 'rain', 'river'], ['dough', 'oven', 'bread'],
  ['cow', 'milk', 'curd'], ['wool', 'yarn', 'sweater'], ['clay', 'wheel', 'pot'], ['cotton', 'thread', 'shirt'],
  ['dawn', 'noon', 'dusk'], ['spring', 'summer', 'autumn'], ['baby', 'child', 'adult'], ['second', 'minute', 'hour'],
  ['millimetre', 'centimetre', 'metre'], ['gram', 'kilogram', 'tonne'], ['Mercury', 'Venus', 'Earth'], ['root', 'stem', 'leaf'],
  ['doctor', 'stethoscope', 'hospital'], ['farmer', 'plough', 'field'], ['pilot', 'aeroplane', 'airport'], ['chef', 'ladle', 'kitchen'],
  ['teacher', 'chalk', 'classroom'], ['tailor', 'needle', 'shop'], ['fish', 'gills', 'fins'], ['bird', 'feathers', 'nest'],
  ['bee', 'hive', 'honey'], ['spider', 'silk', 'web'], ['lion', 'den', 'cub'], ['eye', 'see', 'light'],
  ['ear', 'hear', 'sound'], ['nose', 'smell', 'perfume'], ['tongue', 'taste', 'sweet'], ['pen', 'ink', 'paper'],
];
// theme of each trio, in order; wrong choices come only from other themes
const THEME = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 3];
const others = (i, col) => TRIOS.filter((_, j) => THEME[j] !== THEME[i]).map((t) => t[col]);

export const SL_LEVELS = [null,
  { steps: 4, opts: 3, label: '4 steps, 3 choices' }, { steps: 5, opts: 3, label: '5 steps, 3 choices' },
  { steps: 5, opts: 4, label: '5 steps, 4 choices' }, { steps: 6, opts: 4, label: '6 steps, 4 choices' },
];

let turn = 0;
export default {
  id: 'steplink', name: 'Step and Link', icon: '🔗', skill: 'Planning steps and seeing links (reasoning)',
  maxLevel: SL_LEVELS.length - 1,
  intro: 'Put the steps of a job in the right order, find words that belong together, and spot the link between word pairs.',
  describe: (lv) => SL_LEVELS[lv].label,
  trial(level, area) { const k = turn++ % 3; return k === 0 ? stepOrder(level, area) : k === 1 ? wordTrio(level, area) : linkDetective(level, area); },
};

/** Tap the steps in order. Uses the first `n` steps of a job, or a run of n steps. */
export async function stepOrder(level, area, r = R) {
  const L = SL_LEVELS[level];
  const job = r.pick(STEPS);
  const start = r.int(0, job.s.length - L.steps);
  const want = job.s.slice(start, start + L.steps);
  const placed = [];
  const list = h('ol.so-list');
  const pool = h('div.so-pool');
  const msg = h('div.game-msg', `${job.job}: tap the steps in order.`);
  const undo = h('button.link', { type: 'button' }, 'Undo last step');
  area.append(msg, list, pool, undo);
  say(`${job.job}. Tap the steps in order.`);
  const t0 = performance.now();
  const btns = r.shuffle(want).map((s) => h('button.btn.so-step', { type: 'button', 'data-v': s }, s));
  btns.forEach((b) => pool.appendChild(b));
  await new Promise((res) => {
    btns.forEach((b) => b.addEventListener('click', () => {
      placed.push(b.dataset.v); b.hidden = true;
      list.appendChild(h('li', b.dataset.v));
      if (placed.length === want.length) res();
    }));
    undo.addEventListener('click', () => {
      const v = placed.pop(); if (v === undefined) return;
      list.lastChild.remove(); btns.find((b) => b.dataset.v === v).hidden = false;
    });
  });
  undo.hidden = true;
  const correct = placed.every((v, i) => v === want[i]);
  [...list.children].forEach((li, i) => li.classList.add(li.textContent === want[i] ? 'right' : 'wrong'));
  if (!correct) area.appendChild(h('div.fb.bad', h('b', 'The right order:'), h('ol', want.map((s) => h('li', s)))));
  await verdict(area, correct, correct ? 700 : 2600);
  return { correct, rt: (performance.now() - t0) / want.length };
}

/** Pick one word from each column that belongs with the given word. */
export async function wordTrio(level, area, r = R) {
  const L = SL_LEVELS[level];
  const i = r.int(0, TRIOS.length - 1);
  const t = TRIOS[i];
  const colB = r.shuffle([t[1], ...r.sample(others(i, 1), L.opts - 1)]);
  const colC = r.shuffle([t[2], ...r.sample(others(i, 2), L.opts - 1)]);
  const msg = h('div.game-msg', `Which two words belong with "${t[0]}"? Pick one from each column.`);
  say(`Which two words belong with ${t[0]}?`);
  const pick = { b: null, c: null };
  const mk = (col, key) => h('div.wt-col', col.map((w) => h('button.opt.wt-opt', { type: 'button', 'data-k': key, 'data-v': w }, w)));
  const cb = mk(colB, 'b'), cc = mk(colC, 'c');
  area.append(msg, h('div.wt-row', h('div.wt-given', t[0]), cb, cc));
  const t0 = performance.now();
  await new Promise((res) => [...cb.children, ...cc.children].forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.k;
    (k === 'b' ? cb : cc).querySelectorAll('button').forEach((x) => x.classList.remove('sel'));
    b.classList.add('sel'); pick[k] = b.dataset.v;
    if (pick.b && pick.c) res();
  })));
  const correct = pick.b === t[1] && pick.c === t[2];
  [...cb.children, ...cc.children].forEach((b) => { b.disabled = true; if (b.dataset.v === t[1] || b.dataset.v === t[2]) b.classList.add('right'); else if (b.classList.contains('sel')) b.classList.add('wrong'); });
  area.appendChild(h('div.fb' + (correct ? '.ok' : '.bad'), h('b', `${t[0]}, ${t[1]}, ${t[2]}`)));
  await verdict(area, correct, correct ? 700 : 1800);
  return { correct, rt: performance.now() - t0 };
}

/* ------------------------------------------------------- Link Detective --- */
// Each link: name, a sentence that says the link, and pairs [first, second].
export const LINKS = {
  opposite: { name: 'Opposites', say: (a, b) => `${cap(a)} is the opposite of ${b}`,
    pairs: [['hot', 'cold'], ['big', 'small'], ['day', 'night'], ['up', 'down'], ['wet', 'dry'], ['fast', 'slow'], ['open', 'closed'], ['full', 'empty'], ['light', 'heavy'], ['early', 'late'], ['happy', 'sad'], ['push', 'pull']] },
  part: { name: 'Part of a whole', say: (a, b) => `${art(a, true)} is part of ${art(b)}`,
    pairs: [['petal', 'flower'], ['wheel', 'bicycle'], ['page', 'book'], ['finger', 'hand'], ['branch', 'tree'], ['roof', 'house'], ['wing', 'bird'], ['key', 'keyboard'], ['string', 'guitar'], ['yolk', 'egg']] },
  young: { name: 'Young one', say: (a, b) => `${art(a, true)} is a young ${b}`,
    pairs: [['kitten', 'cat'], ['puppy', 'dog'], ['calf', 'cow'], ['chick', 'hen'], ['cub', 'lion'], ['lamb', 'sheep'], ['foal', 'horse'], ['tadpole', 'frog'], ['duckling', 'duck'], ['joey', 'kangaroo']] },
  tool: { name: 'Tool and its job', say: (a, b) => `${art(a, true)} ${a === 'scissors' ? 'are' : 'is'} used to ${b}`,
    pairs: [['broom', 'sweep'], ['needle', 'sew'], ['pen', 'write'], ['scissors', 'cut'], ['spoon', 'stir'], ['brush', 'paint'], ['shovel', 'dig'], ['ruler', 'measure'], ['key', 'unlock'], ['bucket', 'carry water']] },
  home: { name: 'Where it lives', say: (a, b) => `${art(a, true)} lives in ${art(b)}`,
    pairs: [['bee', 'hive'], ['bird', 'nest'], ['lion', 'den'], ['spider', 'web'], ['rabbit', 'burrow'], ['horse', 'stable'], ['dog', 'kennel'], ['ant', 'anthill'], ['cow', 'shed'], ['fish', 'pond']] },
  made: { name: 'Made from', say: (a, b) => `${art(a, true)} is made from ${b}`,
    pairs: [['shirt', 'cotton'], ['sweater', 'wool'], ['table', 'wood'], ['window', 'glass'], ['pot', 'clay'], ['bread', 'flour'], ['curd', 'milk'], ['coin', 'metal'], ['candle', 'wax'], ['jam', 'fruit']] },
  cause: { name: 'Cause and result', say: (a, b) => `${cap(a)} can cause ${b}`,
    pairs: [['rain', 'floods'], ['fire', 'smoke'], ['germs', 'illness'], ['wind', 'waves'], ['too much sun', 'sunburn'], ['exercise', 'sweat'], ['cold', 'shivering'], ['practice', 'progress']] },
};
const REL = Object.keys(LINKS);
function cap(s) { return s[0].toUpperCase() + s.slice(1); }
function art(w, capital = false) {
  const bare = ['scissors'];
  const a = bare.includes(w) ? '' : (/^[aeiou]/.test(w) ? 'an ' : 'a ');
  const out = (bare.includes(w) ? '' : a) + w;
  return capital ? cap(out) : out;
}

// level: how the question is asked, choices, and whether she names the link
const LD_LEVELS = [null, { form: 'say', opts: 3 }, { form: 'as', opts: 3 }, { form: 'as', opts: 4 }, { form: 'as', opts: 4, name: true }];

/** An analogy question: { rel, p, q, prompt, opts, ans, why }. */
export function makeLink(level, r = R) {
  const L = LD_LEVELS[level];
  const rel = r.pick(REL);
  const D = LINKS[rel];
  const [p, q] = r.sample(D.pairs, 2);
  const wrong = r.shuffle(D.pairs.filter((x) => x !== q && x[1] !== q[1] && x[1] !== q[0] && x[1] !== p[1]).map((x) => x[1]))
    .filter((w, i, a) => a.indexOf(w) === i).slice(0, L.opts - 1);
  const opts = r.shuffle([q[1], ...wrong]);
  const prompt = L.form === 'say'
    ? `${D.say(p[0], p[1])}, like ${D.say(q[0], '___').replace(/^./, (c) => c.toLowerCase())}.`
    : `${cap(p[0])} is to ${p[1]} as ${q[0]} is to ___.`;
  return { rel, p, q, prompt, opts, ans: q[1], why: `${D.say(p[0], p[1])}. ${D.say(q[0], q[1])}.` };
}

export async function linkDetective(level, area, r = R) {
  const L = LD_LEVELS[level];
  const Q = makeLink(level, r);
  const msg = h('div.game-msg', '🔎 Link Detective: find the word that fits.');
  const prompt = h('div.ld-prompt', Q.prompt);
  const row = h('div.ld-opts', Q.opts.map((o) => h('button.opt.ld-opt', { type: 'button', 'data-v': o }, o)));
  area.append(msg, prompt, row);
  say(Q.prompt.replace('___', 'blank'));
  const t0 = performance.now();
  const pick = await new Promise((res) => row.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => res(b.dataset.v), { once: true })));
  row.querySelectorAll('button').forEach((b) => { b.disabled = true; if (b.dataset.v === Q.ans) b.classList.add('right'); else if (b.dataset.v === pick) b.classList.add('wrong'); });
  let correct = pick === Q.ans;
  if (correct && L.name) {
    // name the link
    const names = r.shuffle([Q.rel, ...r.sample(REL.filter((x) => x !== Q.rel), 3)]);
    const ask = h('div.game-msg.ld-ask', 'Right! Now, what is the link?');
    const nrow = h('div.ld-opts', names.map((n) => h('button.opt.ld-name', { type: 'button', 'data-v': n }, LINKS[n].name)));
    area.append(ask, nrow);
    say('Right! Now, what is the link?');
    const np = await new Promise((res) => nrow.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => res(b.dataset.v), { once: true })));
    nrow.querySelectorAll('button').forEach((b) => { b.disabled = true; if (b.dataset.v === Q.rel) b.classList.add('right'); else if (b.dataset.v === np) b.classList.add('wrong'); });
    correct = np === Q.rel;
  }
  area.appendChild(h('div.fb' + (correct ? '.ok' : '.bad'), h('b', `Link: ${LINKS[Q.rel].name}. `), Q.why));
  await verdict(area, correct, correct ? 900 : 2400);
  return { correct, rt: performance.now() - t0 };
}
