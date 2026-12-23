// Logic Grid core: puzzle generator and solver (no DOM, testable in Node).
// Category 0 is the children's names; categories 1..k are things they have.
// A puzzle is kept only if plain deduction (no guessing) solves it, which also
// means it has exactly one solution. Content is original.

export const NAMES = ['Asha', 'Ravi', 'Meera', 'Kabir', 'Diya', 'Arjun', 'Tara', 'Neel'];

// verb: "Asha ___ the cat"; not: negative verb; who: subject phrase for clues between two things.
export const CATS = [
  { id: 'pet', label: 'Pet', verb: 'has the', not: 'does not have the', who: 'The child with the',
    vals: [['cat', '🐱'], ['dog', '🐶'], ['rabbit', '🐰'], ['parrot', '🦜'], ['fish', '🐟']] },
  { id: 'fruit', label: 'Fruit', verb: 'likes', not: 'does not like', who: 'The child who likes',
    vals: [['mangoes', '🥭'], ['apples', '🍎'], ['bananas', '🍌'], ['grapes', '🍇'], ['guavas', '🍐']] },
  { id: 'colour', label: 'Colour', verb: 'wears', not: 'does not wear', who: 'The child in',
    vals: [['red', '🟥'], ['blue', '🟦'], ['green', '🟩'], ['yellow', '🟨'], ['purple', '🟪']] },
  { id: 'game', label: 'Game', verb: 'plays', not: 'does not play', who: 'The child who plays',
    vals: [['cricket', '🏏'], ['chess', '♟️'], ['carrom', '🎯'], ['badminton', '🏸'], ['kho-kho', '🏃']] },
];

// n: children; k: categories of things; neg: share of "not" clues offered; pair: clues between two things allowed
export const LG_LEVELS = [null,
  { n: 3, k: 2, neg: 0, pair: false, label: '3 children, 2 kinds of things' },
  { n: 3, k: 2, neg: 0.5, pair: false, label: '3 children, "not" clues' },
  { n: 4, k: 2, neg: 0.4, pair: false, label: '4 children, 2 kinds of things' },
  { n: 4, k: 2, neg: 0.4, pair: true, label: '4 children, linked clues' },
  { n: 4, k: 3, neg: 0.4, pair: true, label: '4 children, 3 kinds of things' },
  { n: 5, k: 3, neg: 0.4, pair: true, label: '5 children, 3 kinds of things' },
  { n: 5, k: 4, neg: 0.4, pair: true, label: '5 children, 4 kinds of things' },
];

export const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Empty mark store: one n x n block per pair of categories (0 unknown, 1 yes, -1 no). */
export function emptyMarks(n, k) {
  const m = {};
  for (let a = 0; a <= k; a++) for (let b = a + 1; b <= k; b++) m[pairKey(a, b)] = Array.from({ length: n }, () => Array(n).fill(0));
  return m;
}
export const getM = (m, ca, va, cb, vb) => (ca < cb ? m[pairKey(ca, cb)][va][vb] : m[pairKey(ca, cb)][vb][va]);
function setM(m, ca, va, cb, vb, x) {
  const blk = m[pairKey(ca, cb)];
  if (ca < cb) { if (blk[va][vb] === x) return false; if (blk[va][vb] !== 0) throw new Error('contradiction'); blk[va][vb] = x; }
  else { if (blk[vb][va] === x) return false; if (blk[vb][va] !== 0) throw new Error('contradiction'); blk[vb][va] = x; }
  return true;
}

/** Apply one clue. Returns true if something changed. */
export function applyClue(m, c) {
  return setM(m, c.a.c, c.a.v, c.b.c, c.b.v, c.pos ? 1 : -1);
}

/** One round of the basic rules inside each block. */
function blockRules(m, n, k) {
  let ch = false;
  for (let a = 0; a <= k; a++) for (let b = a + 1; b <= k; b++) {
    const blk = m[pairKey(a, b)];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (blk[i][j] === 1) {
      for (let x = 0; x < n; x++) { if (x !== j && blk[i][x] === 0) { blk[i][x] = -1; ch = true; } if (x !== i && blk[x][j] === 0) { blk[x][j] = -1; ch = true; } }
    }
    for (let i = 0; i < n; i++) {
      const row = blk[i];
      if (row.filter((x) => x === -1).length === n - 1) { const j = row.indexOf(0); if (j >= 0) { row[j] = 1; ch = true; } }
      const col = blk.map((r) => r[i]);
      if (col.filter((x) => x === -1).length === n - 1) { const j = col.indexOf(0); if (j >= 0) { blk[j][i] = 1; ch = true; } }
    }
    for (let i = 0; i < n; i++) {
      if (blk[i].every((x) => x === -1)) throw new Error('contradiction');
      if (blk.every((r) => r[i] === -1)) throw new Error('contradiction');
    }
  }
  return ch;
}

/** Links across three categories: a-b yes and b-c yes gives a-c yes; a-b yes and b-c no gives a-c no. */
function linkRules(m, n, k) {
  let ch = false;
  for (let a = 0; a <= k; a++) for (let b = 0; b <= k; b++) for (let c = 0; c <= k; c++) {
    if (a === b || b === c || a === c) continue;
    for (let va = 0; va < n; va++) for (let vb = 0; vb < n; vb++) {
      if (getM(m, a, va, b, vb) !== 1) continue;
      for (let vc = 0; vc < n; vc++) {
        const bc = getM(m, b, vb, c, vc);
        if (bc !== 0 && getM(m, a, va, c, vc) === 0) { setM(m, a, va, c, vc, bc); ch = true; }
      }
    }
  }
  return ch;
}

/** Solve by deduction. Returns { solved, marks, contradiction }. */
export function solve(n, k, clues) {
  const m = emptyMarks(n, k);
  try {
    clues.forEach((c) => applyClue(m, c));
    let guard = 0;
    while (guard++ < 200) {
      const a = blockRules(m, n, k);
      const b = linkRules(m, n, k);
      if (!a && !b) break;
    }
  } catch (e) { return { solved: false, marks: m, contradiction: true }; }
  return { solved: isSolved(m, n, k), marks: m, contradiction: false };
}

export function isSolved(m, n, k) {
  for (let c = 1; c <= k; c++) {
    const blk = m[pairKey(0, c)];
    for (let i = 0; i < n; i++) if (blk[i].filter((x) => x === 1).length !== 1) return false;
  }
  return true;
}

/** True when clue c is true for the solution sol (sol[c][child] = value index). */
function holds(sol, n, c) {
  for (let p = 0; p < n; p++) if (sol[c.a.c][p] === c.a.v && sol[c.b.c][p] === c.b.v) return c.pos;
  return !c.pos;
}

/** Make a puzzle at a level with a seeded random source rnd (see util.rng). */
export function generate(level, rnd) {
  const L = LG_LEVELS[level];
  const { n, k } = L;
  for (let attempt = 0; attempt < 60; attempt++) {
    const cats = rnd.sample([0, 1, 2, 3], k).sort((x, y) => x - y).map((i) => CATS[i]);
    const vals = cats.map((c) => rnd.sample(c.vals, n));
    const names = rnd.sample(NAMES, n);
    const sol = [Array.from({ length: n }, (_, i) => i)];
    for (let c = 1; c <= k; c++) sol.push(rnd.shuffle(Array.from({ length: n }, (_, i) => i)));
    // candidate clues
    const posC = [], negC = [];
    for (let a = 0; a <= k; a++) for (let b = a + 1; b <= k; b++) {
      if (a !== 0 && !L.pair) continue;
      for (let va = 0; va < n; va++) for (let vb = 0; vb < n; vb++) {
        const c = { a: { c: a, v: va }, b: { c: b, v: vb } };
        const same = sol[a].some((x, p) => x === va && sol[b][p] === vb);
        if (same) posC.push({ ...c, pos: true }); else negC.push({ ...c, pos: false });
      }
    }
    const pool = [];
    const P = rnd.shuffle(posC), N = rnd.shuffle(negC);
    while (P.length || N.length) {
      if (N.length && (rnd() < L.neg || !P.length)) pool.push(N.pop()); else pool.push(P.pop());
    }
    // add clues until deduction solves it
    const clues = [];
    for (const c of pool) {
      clues.push(c);
      if (solve(n, k, clues).solved) break;
    }
    if (!solve(n, k, clues).solved) continue;
    // drop clues that are not needed
    for (const c of rnd.shuffle(clues.slice())) {
      const rest = clues.filter((x) => x !== c);
      if (solve(n, k, rest).solved) clues.splice(clues.indexOf(c), 1);
    }
    if (L.neg > 0 && !clues.some((c) => !c.pos)) continue;
    if (L.pair && !clues.some((c) => c.a.c !== 0)) continue;
    if (!clues.every((c) => holds(sol, n, c))) continue;
    const puzzle = { level, n, k, names, cats: cats.map((c, i) => ({ ...c, vals: vals[i] })), sol, clues: rnd.shuffle(clues) };
    puzzle.clues.forEach((c) => { c.text = clueText(puzzle, c); });
    return puzzle;
  }
  throw new Error('could not make a puzzle');
}

/** Label for value v of category c (0 = names). */
export function label(pz, c, v) { return c === 0 ? pz.names[v] : pz.cats[c - 1].vals[v][0]; }
export function icon(pz, c, v) { return c === 0 ? '' : pz.cats[c - 1].vals[v][1]; }

export function clueText(pz, c) {
  const { a, b } = c;
  if (a.c === 0) {
    const cat = pz.cats[b.c - 1];
    return `${pz.names[a.v]} ${c.pos ? cat.verb : cat.not} ${label(pz, b.c, b.v)}.`;
  }
  const ca = pz.cats[a.c - 1], cb = pz.cats[b.c - 1];
  const subj = `${ca.who} ${label(pz, a.c, a.v)}`;
  return `${subj} ${c.pos ? cb.verb : cb.not} ${label(pz, b.c, b.v)}.`;
}

/** Facts the child has marked correctly, as a mark store (wrong marks ignored). */
export function correctMarks(pz, kid) {
  const { n, k } = pz;
  const truth = solve(n, k, pz.clues).marks;
  const m = emptyMarks(n, k);
  for (const key of Object.keys(m)) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (kid[key][i][j] !== 0 && kid[key][i][j] === truth[key][i][j]) m[key][i][j] = kid[key][i][j];
  }
  return m;
}

/** Wrong marks: [{key, i, j}]. */
export function wrongMarks(pz, kid) {
  const { n, k } = pz;
  const truth = solve(n, k, pz.clues).marks;
  const out = [];
  for (const key of Object.keys(kid)) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (kid[key][i][j] !== 0 && kid[key][i][j] !== truth[key][i][j]) out.push({ key, i, j });
  }
  return out;
}

/**
 * Next step for a hint, given the child's marks. Returns
 * { clue: index, key, i, j, x } when a clue gives a new box directly,
 * or { rule: 'row'|'link', key, i, j, x } when the box follows from the grid,
 * or null when nothing new follows (the grid is complete).
 */
export function nextHint(pz, kid) {
  const { n, k } = pz;
  const base = correctMarks(pz, kid);
  const truth = solve(n, k, pz.clues).marks;
  const fresh = (m) => {
    for (const key of Object.keys(m)) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (m[key][i][j] !== 0 && base[key][i][j] === 0 && m[key][i][j] === truth[key][i][j]) return { key, i, j, x: m[key][i][j] };
    }
    return null;
  };
  // 1. a clue not yet shown on the grid
  for (let ci = 0; ci < pz.clues.length; ci++) {
    const c = pz.clues[ci];
    if (getM(base, c.a.c, c.a.v, c.b.c, c.b.v) === 0) {
      const ca = c.a.c < c.b.c ? c.a : c.b, cb = c.a.c < c.b.c ? c.b : c.a;
      return { clue: ci, key: pairKey(ca.c, cb.c), i: ca.v, j: cb.v, x: c.pos ? 1 : -1 };
    }
  }
  // 2. a box that follows inside one block
  const m1 = JSON.parse(JSON.stringify(base));
  try { blockRules(m1, n, k); } catch (e) { /* wrong marks ignored above */ }
  const f1 = fresh(m1);
  if (f1) return { rule: 'row', ...f1 };
  // 3. a box that follows from links between blocks
  const m2 = JSON.parse(JSON.stringify(base));
  try { linkRules(m2, n, k); } catch (e) { /* ignore */ }
  const f2 = fresh(m2);
  if (f2) return { rule: 'link', ...f2 };
  return null;
}
