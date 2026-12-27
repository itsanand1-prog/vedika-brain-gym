// Garden Orders core (no DOM, testable in Node): garden scenes and spoken
// instructions with their expected taps. An instruction is a list of steps;
// each step is a set of item ids tapped in any order before the next step.
import { R } from '../util.js';

export const KINDS = ['flower', 'leaf', 'stone', 'butterfly'];
export const COLORS = ['red', 'yellow', 'blue', 'white'];
export const COLS = 4;

// items in the scene, rows of the grid, what the instructions use
export const GO_LEVELS = [null,
  { items: 6, rows: 2, make: 'one', label: 'One thing: colour' },
  { items: 8, rows: 3, make: 'size', label: 'One thing: size and colour' },
  { items: 8, rows: 3, make: 'two', label: 'Two things in order' },
  { items: 9, rows: 3, make: 'where', label: 'Position words' },
  { items: 10, rows: 3, make: 'three', label: 'Three things in order' },
  { items: 10, rows: 3, make: 'before', label: 'Before and after' },
  { items: 10, rows: 3, make: 'all', label: 'All of them, except…' },
  { items: 12, rows: 3, make: 'if', label: 'If… then…' },
  { items: 12, rows: 3, make: 'allthen', label: 'All of them, then one more' },
  { items: 12, rows: 3, make: 'ifthen', label: 'If… then…, then one more' },
];

const plural = (k) => (k === 'butterfly' ? 'butterflies' : k === 'leaf' ? 'leaves' : k + 's');

/** A scene: { rows, items: [{ id, kind, color, size, cell }] }. Cells are row * COLS + col. */
export function makeScene(level, r = R) {
  const L = GO_LEVELS[level];
  const cells = r.sample([...Array(L.rows * COLS).keys()], L.items);
  const items = cells.map((cell, id) => ({ id, kind: r.pick(KINDS), color: r.pick(COLORS), size: r.pick(['big', 'small']), cell }));
  return { rows: L.rows, items };
}

const same = (a, b, keys) => keys.every((k) => a[k] === b[k]);
/** The shortest phrase that picks out exactly this item, or null. */
export function nameOf(scene, it, { needSize = false } = {}) {
  const ck = scene.items.filter((x) => same(x, it, ['kind', 'color']));
  if (!needSize && ck.length === 1) return `the ${it.color} ${it.kind}`;
  const sck = ck.filter((x) => x.size === it.size);
  if (sck.length === 1 && (ck.length > 1 || needSize)) return `the ${it.size} ${it.color} ${it.kind}`;
  return null;
}
/** Items that can be named, in random order. */
function nameable(scene, r, opts) { return r.shuffle(scene.items).filter((it) => nameOf(scene, it, opts)); }
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function oneStep(scene, r) {
  const it = nameable(scene, r)[0];
  return it ? { text: `Tap ${nameOf(scene, it)}.`, steps: [[it.id]] } : null;
}
function sizeStep(scene, r) {
  // an item that shares kind and colour with one of the other size, so size matters
  const it = r.shuffle(scene.items).find((x) => scene.items.some((y) => y !== x && same(x, y, ['kind', 'color']) && y.size !== x.size) && nameOf(scene, x));
  return it ? { text: `Tap ${nameOf(scene, it)}.`, steps: [[it.id]] } : null;
}
function chain(scene, r, n) {
  const its = nameable(scene, r).slice(0, n);
  if (its.length < n) return null;
  const names = its.map((it) => nameOf(scene, it));
  const text = n === 2 ? `Tap ${names[0]}, then ${names[1]}.` : `Tap ${names[0]}, then ${names[1]}, and last ${names[2]}.`;
  return { text, steps: its.map((it) => [it.id]) };
}
const DIRS = [
  { w: 'just left of', d: [0, -1] }, { w: 'just right of', d: [0, 1] },
  { w: 'just above', d: [-1, 0] }, { w: 'just below', d: [1, 0] },
];
function whereStep(scene, r) {
  const at = new Map(scene.items.map((it) => [it.cell, it]));
  for (const anchor of nameable(scene, r)) {
    for (const D of r.shuffle(DIRS)) {
      const row = Math.floor(anchor.cell / COLS) + D.d[0], col = (anchor.cell % COLS) + D.d[1];
      if (row < 0 || row >= scene.rows || col < 0 || col >= COLS) continue;
      const it = at.get(row * COLS + col);
      if (!it || it.kind === anchor.kind) continue;
      // no other item of that kind on the same side in that row or column, so "just" is not needed to answer
      const sameLine = scene.items.filter((x) => x !== it && x.kind === it.kind && (D.d[0] === 0
        ? Math.floor(x.cell / COLS) === Math.floor(anchor.cell / COLS) && Math.sign((x.cell % COLS) - (anchor.cell % COLS)) === D.d[1]
        : (x.cell % COLS) === (anchor.cell % COLS) && Math.sign(Math.floor(x.cell / COLS) - Math.floor(anchor.cell / COLS)) === D.d[0]));
      if (sameLine.length) continue;
      return { text: `Tap the ${it.kind} ${D.w} ${nameOf(scene, anchor)}.`, steps: [[it.id]] };
    }
  }
  return null;
}
function beforeStep(scene, r) {
  const [a, b] = nameable(scene, r).slice(0, 2);
  if (!b) return null;
  const A = nameOf(scene, a), B = nameOf(scene, b);
  const forms = [
    [`Before you tap ${A}, tap ${B}.`, [b, a]],
    [`Tap ${A} after you tap ${B}.`, [b, a]],
    [`Tap ${A}, but first tap ${B}.`, [b, a]],
    [`After you tap ${A}, tap ${B}.`, [a, b]],
  ];
  const [text, order] = r.pick(forms);
  return { text, steps: order.map((it) => [it.id]) };
}
function allStep(scene, r) {
  const opts = [];
  for (const k of KINDS) {
    const ofK = scene.items.filter((x) => x.kind === k);
    if (ofK.length >= 2) {
      // every <size> <kind>
      for (const s of ['big', 'small']) { const set = ofK.filter((x) => x.size === s); if (set.length >= 2) opts.push({ text: `Tap every ${s} ${k}.`, set }); }
      // all the <kinds> except the <color> one
      for (const c of COLORS) { const ex = ofK.filter((x) => x.color === c); if (ex.length === 1 && ofK.length >= 3) opts.push({ text: `Tap all the ${plural(k)} except the ${c} one.`, set: ofK.filter((x) => x !== ex[0]) }); }
    }
    for (const c of COLORS) { const set = ofK.filter((x) => x.color === c); if (set.length >= 2) opts.push({ text: `Tap every ${c} ${k}.`, set }); }
  }
  if (!opts.length) return null;
  const o = r.pick(opts);
  return { text: o.text, steps: [o.set.map((x) => x.id)] };
}
function ifStep(scene, r) {
  const named = nameable(scene, r);
  const other = named[0];
  if (!other) return null;
  if (r() < 0.5 && named[1]) {
    // the condition is true
    const it = named[1];
    return { text: `If there is ${nameOf(scene, it).replace(/^the /, 'a ')}, tap it. If not, tap ${nameOf(scene, other)}.`, steps: [[it.id]] };
  }
  // the condition is false: a colour and kind that are not in the garden
  // (sometimes the same colour and kind is there, but in the other size: a careful-listening trap)
  for (const k of r.shuffle(KINDS)) for (const c of r.shuffle(COLORS)) for (const s of r.shuffle(['big', 'small'])) {
    if (other.kind === k || scene.items.some((x) => x.kind === k && x.color === c && x.size === s)) continue;
    const ck = scene.items.some((x) => x.kind === k && x.color === c);
    const what = ck || r() < 0.3 ? `${s} ${c} ${k}` : `${c} ${k}`;
    return { text: `If there is a ${what}, tap it. If not, tap ${nameOf(scene, other)}.`, steps: [[other.id]] };
  }
  return null;
}

function allThen(scene, r) {
  const a = allStep(scene, r);
  if (!a) return null;
  const it = nameable(scene, r).find((x) => !a.steps[0].includes(x.id));
  return it ? { text: a.text.replace(/\.$/, '') + `, then tap ${nameOf(scene, it)}.`, steps: [a.steps[0], [it.id]] } : null;
}
function ifThen(scene, r) {
  const a = ifStep(scene, r);
  if (!a) return null;
  const it = nameable(scene, r).find((x) => !a.steps[0].includes(x.id));
  return it ? { text: a.text + ` After that, tap ${nameOf(scene, it)}.`, steps: [a.steps[0], [it.id]] } : null;
}

const MAKERS = { one: oneStep, size: sizeStep, two: (s, r) => chain(s, r, 2), where: whereStep, three: (s, r) => chain(s, r, 3), before: beforeStep, all: allStep, if: ifStep, allthen: allThen, ifthen: ifThen };

/** A scene and an instruction for the level: { scene, text, steps }. */
export function makeTask(level, r = R) {
  const L = GO_LEVELS[level];
  for (let tries = 0; tries < 200; tries++) {
    const scene = makeScene(level, r);
    // from level 5 on, mix in an easier kind now and then so every level keeps some variety
    const kind = level >= 5 && r() < 0.25 ? r.pick(level >= 8 ? ['where', 'before', 'three'] : ['two', 'where']) : L.make;
    const t = MAKERS[kind](scene, r);
    if (t) return { scene, text: cap(t.text), steps: t.steps };
  }
  throw new Error('no garden task for level ' + level);
}

/** Follow taps through the steps. Returns { done, wrongAt } after the given taps. */
export function checkTaps(steps, taps) {
  let s = 0, left = new Set(steps[0]);
  for (let i = 0; i < taps.length; i++) {
    if (!left.has(taps[i])) return { done: false, wrongAt: i };
    left.delete(taps[i]);
    if (!left.size) { s++; if (s >= steps.length) return { done: true, wrongAt: -1 }; left = new Set(steps[s]); }
  }
  return { done: false, wrongAt: -1 };
}
