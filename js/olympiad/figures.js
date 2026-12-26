// SVG figure generators shared by the Olympiad module and Clock and Mirror Lab.
// Every generator takes a seeded random source and returns
// { q, fig, opts, svgOpts, ans, exp } with the key computed by the code.

const INK = '#1b2440';
const W = 120;

/* ------------------------------------------------------------- clocks --- */
export function clockSVG(hh, mm, ss = null, size = 150) {
  const c = 60, r = 54;
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i * 6 * Math.PI) / 180, long = i % 5 === 0;
    const r1 = long ? r - 8 : r - 4;
    return `<line x1="${c + r1 * Math.sin(a)}" y1="${c - r1 * Math.cos(a)}" x2="${c + r * Math.sin(a)}" y2="${c - r * Math.cos(a)}" stroke="${INK}" stroke-width="${long ? 2.2 : 0.8}"/>`;
  }).join('');
  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1, a = (n * 30 * Math.PI) / 180;
    return `<text x="${c + (r - 16) * Math.sin(a)}" y="${c - (r - 16) * Math.cos(a) + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${n}</text>`;
  }).join('');
  const hand = (deg, len, w, col) => { const a = (deg * Math.PI) / 180; return `<line x1="${c}" y1="${c}" x2="${c + len * Math.sin(a)}" y2="${c - len * Math.cos(a)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
  const hDeg = ((hh % 12) + mm / 60) * 30, mDeg = mm * 6 + (ss || 0) / 10;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="clock"><circle cx="${c}" cy="${c}" r="${r + 3}" fill="#fff" stroke="${INK}" stroke-width="3"/>${ticks}${nums}` +
    hand(hDeg, 28, 5, INK) + hand(mDeg, 42, 3.2, '#3657c9') + (ss !== null ? hand(ss * 6, 46, 1.4, '#f0562b') : '') + `<circle cx="${c}" cy="${c}" r="3.5" fill="${INK}"/></svg>`;
}

const two = (n) => String(n).padStart(2, '0');
const timeText = (h, m, s = null) => `${h}:${two(m)}${s !== null ? ':' + two(s) : ''}`;

export function genClock(r, { step = 5, seconds = false } = {}) {
  const h = r.int(1, 12);
  const m = step === 30 ? r.pick([0, 30]) : step * r.int(0, 60 / step - 1);
  const s = seconds ? r.int(0, 59) : null;
  const ans = timeText(h, m, s);
  const cand = new Set([ans]);
  const alts = [
    () => timeText(h === 12 ? 1 : h + 1, m, s),                    // hour hand read one ahead
    () => timeText(((m / 5) | 0) || 12, (h % 12) * 5, s),          // hands swapped
    () => timeText(h, (m + 30) % 60, s),
    () => timeText(h === 1 ? 12 : h - 1, m, s),
    () => timeText(h, (m + step) % 60, s),
    () => (s !== null ? timeText(h, m, (s + 30) % 60) : timeText(h, (m + 15) % 60)),
  ];
  for (const f of r.shuffle(alts)) { if (cand.size >= 4) break; cand.add(f()); }
  let k = 1; while (cand.size < 4) cand.add(timeText(((h + k++) % 12) + 1, m, s));
  const opts = r.shuffle([...cand]);
  return {
    q: 'What time does the clock show?', fig: clockSVG(h, m, s), opts, svgOpts: false, ans: opts.indexOf(ans), anim: { kind: 'clockRead', h, m, s },
    exp: `The short hand is ${m === 0 ? 'on ' + h : 'between ' + h + ' and ' + (h % 12 + 1)}, so the hour is ${h}. The long hand shows ${m} minutes (each number on the dial is 5 minutes, each small mark 1 minute)${s !== null ? '; the thin red hand shows ' + s + ' seconds' : ''}. Time: ${ans}.`,
  };
}

/* ------------------------------------------------------- mirror/water --- */
const WORDS = ['BRAIN', 'OLYMPIAD', 'PUZZLE', 'GARDEN', 'NUMBER', 'FRIEND', 'SCIENCE', 'PLANET', 'RIVER', 'KITE', 'CLOCK', 'SPRING'];
function textSVG(txt, transform = '') {
  return `<svg viewBox="0 0 160 50" width="160" height="50"><g transform="${transform}"><text x="80" y="35" text-anchor="middle" font-size="26" font-weight="800" font-family="Verdana,sans-serif" fill="${INK}" letter-spacing="1">${txt}</text></g></svg>`;
}
const T = {
  mirror: 'translate(160,0) scale(-1,1)',
  water: 'translate(0,50) scale(1,-1)',
  rot: 'rotate(180 80 25)',
};
export function genMirrorWord(r, { water = false } = {}) {
  const w = r.pick(WORDS);
  const want = water ? 'water' : 'mirror';
  const keys = r.shuffle(['mirror', 'water', 'rot', 'plain']);
  const opts = keys.map((k) => (k === 'plain' ? textSVG(w.split('').reverse().join('')) : textSVG(w, T[k])));
  return {
    q: water ? `Which is the water image of the word below? (Water is below the word.)` : `Which is the mirror image of the word below? (Mirror is on the right side.)`,
    fig: textSVG(w), opts, svgOpts: true, ans: keys.indexOf(want),
    exp: water ? 'A water image flips the word upside down; left and right stay the same.' : 'A mirror on the right flips the word left to right; top and bottom stay the same, and each letter is reversed too.',
  };
}

/* -------------------------------------------------- grid figures ------- */
// A figure is a list of segments on a 4x4 point grid (0..4).
function randomFigure(r, segs = 5) {
  const pts = [[r.int(0, 4), r.int(0, 4)]];
  const lines = [];
  while (lines.length < segs) {
    const [x, y] = pts[pts.length - 1];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([dx, dy]) => x + dx >= 0 && x + dx <= 4 && y + dy >= 0 && y + dy <= 4);
    const [dx, dy] = r.pick(dirs);
    const len = r.int(1, 2);
    const nx = Math.max(0, Math.min(4, x + dx * len)), ny = Math.max(0, Math.min(4, y + dy * len));
    if (nx === x && ny === y) continue;
    lines.push([x, y, nx, ny]); pts.push([nx, ny]);
  }
  lines.push([pts[0][0], pts[0][1], pts[0][0], Math.min(4, pts[0][1] + 1)]); // little tail makes it asymmetric
  return lines;
}
const xf = {
  id: (x, y) => [x, y], mirror: (x, y) => [4 - x, y], water: (x, y) => [x, 4 - y],
  rot90: (x, y) => [4 - y, x], rot180: (x, y) => [4 - x, 4 - y], rot270: (x, y) => [y, 4 - x],
};
const apply = (fig, f) => fig.map(([a, b, c, d]) => [...f(a, b), ...f(c, d)]);
const key = (fig) => fig.map(([a, b, c, d]) => (a < c || (a === c && b <= d) ? [a, b, c, d] : [c, d, a, b]).join(',')).sort().join(';');
export function figSVG(fig, { size = 110, color = INK, grid = true, extra = '' } = {}) {
  const s = 22, o = 11;
  const dots = grid ? Array.from({ length: 25 }, (_, i) => `<circle cx="${o + (i % 5) * s}" cy="${o + ((i / 5) | 0) * s}" r="1.4" fill="#c8c3b5"/>`).join('') : '';
  const ls = fig.map(([a, b, c, d]) => `<line x1="${o + a * s}" y1="${o + b * s}" x2="${o + c * s}" y2="${o + d * s}" stroke="${color}" stroke-width="3.4" stroke-linecap="round"/>`).join('');
  return `<svg viewBox="0 0 110 110" width="${size}" height="${size}">${dots}${ls}${extra}</svg>`;
}

function distinctFigure(r, maxSegs = 99) {
  for (let t = 0; t < 60; t++) {
    const f = randomFigure(r, r.int(4, 6)).slice(0, maxSegs);
    const ks = Object.values(xf).map((g) => key(apply(f, g)));
    if (new Set(ks).size === ks.length) return f;
  }
  return [[0, 0, 2, 0], [2, 0, 2, 3], [2, 3, 3, 4], [0, 0, 0, 1]];
}

export function genMirrorFigure(r, { water = false } = {}) {
  const f = distinctFigure(r);
  const want = water ? 'water' : 'mirror';
  const keys = r.shuffle([want, ...r.sample(['rot90', 'rot180', 'rot270', water ? 'mirror' : 'water'], 3)]);
  return {
    q: water ? 'Which is the water image of the figure? (Water is below it.)' : 'Which is the mirror image of the figure? (Mirror is on the right side.)',
    fig: figSVG(f), opts: keys.map((k) => figSVG(apply(f, xf[k]))), svgOpts: true, ans: keys.indexOf(want),
    exp: water ? 'In a water image, the top goes to the bottom and left and right stay the same.' : 'In a mirror image, the left side goes to the right side; top and bottom stay the same.',
  };
}

export function genEmbedded(r) {
  const target = distinctFigure(r, 4);
  const tk = target.map((l) => key([l]));
  const noise = () => {
    const out = [];
    while (out.length < 6) {
      const x = r.int(0, 4), y = r.int(0, 4), dx = r.pick([-1, 0, 1]), dy = r.pick([-1, 0, 1]);
      if (!dx && !dy) continue;
      const l = [x, y, Math.max(0, Math.min(4, x + dx)), Math.max(0, Math.min(4, y + dy))];
      if (l[0] === l[2] && l[1] === l[3]) continue;
      out.push(l);
    }
    return out;
  };
  const contains = (fig, part) => { const ks = new Set(fig.map((l) => key([l]))); return part.every((l) => ks.has(key([l]))); };
  const correct = target.concat(noise());
  const opts = [correct];
  const variants = r.shuffle(['mirror', 'water', 'rot90', 'rot180', 'rot270']);
  for (const v of variants) {
    if (opts.length >= 4) break;
    const alt = apply(target, xf[v]).concat(noise());
    if (!contains(alt, target)) opts.push(alt);
  }
  while (opts.length < 4) { const n = noise().concat(noise()); if (!contains(n, target)) opts.push(n); }
  const order = r.shuffle([0, 1, 2, 3]);
  void tk;
  return {
    q: 'In which figure is the small figure hidden, the same size and the same way up?',
    fig: figSVG(target, { color: '#f0562b' }), opts: order.map((i) => figSVG(opts[i])), svgOpts: true, ans: order.indexOf(0),
    exp: 'Trace the orange lines in each picture. Only one picture has all of them in the same place and direction; the others have it turned or flipped.',
  };
}

export function genPatternNext(r) {
  const f = distinctFigure(r, 4);
  const seqT = r.pick([['id', 'rot90', 'rot180', 'rot270', 'id'], ['id', 'mirror', 'id', 'mirror', 'id'], ['id', 'rot180', 'id', 'rot180', 'id']]);
  const shown = seqT.slice(0, 4).map((k) => figSVG(apply(f, xf[k]), { size: 70 }));
  const want = seqT[4];
  const pool = ['id', 'rot90', 'rot180', 'rot270', 'mirror', 'water'].filter((k) => key(apply(f, xf[k])) !== key(apply(f, xf[want])));
  const keys = r.shuffle([want, ...r.sample(pool, 3)]);
  return {
    q: 'Which figure comes next in the pattern?',
    fig: `<div class="figrow">${shown.join('')}<span class="figq">?</span></div>`, opts: keys.map((k) => figSVG(apply(f, xf[k]))), svgOpts: true, ans: keys.indexOf(want),
    exp: 'Compare each figure with the one before it to find the rule (a quarter turn, a flip, or a half turn), then apply the same rule once more.',
  };
}

/* ------------------------------------------------------ counting --- */
function nums(r, ans, spread = 3) {
  const set = new Set([ans]);
  while (set.size < 4) { const d = r.int(-spread, spread); if (ans + d > 0) set.add(ans + d); }
  return r.shuffle([...set]).map(String);
}
export function genCountTriangles(r) {
  const k = r.int(1, 3), hz = r.int(0, 2);
  const ans = (hz + 1) * ((k + 1) * (k + 2)) / 2;
  const A = [60, 6], B = [8, 112], C = [112, 112];
  let lines = `<polygon points="${A} ${B} ${C}" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
  for (let i = 1; i <= k; i++) { const x = 8 + (104 * i) / (k + 1); lines += `<line x1="60" y1="6" x2="${x}" y2="112" stroke="${INK}" stroke-width="2"/>`; }
  for (let j = 1; j <= hz; j++) { const t = j / (hz + 1), y = 6 + 106 * t; lines += `<line x1="${60 - 52 * t}" y1="${y}" x2="${60 + 52 * t}" y2="${y}" stroke="${INK}" stroke-width="2"/>`; }
  const opts = nums(r, ans, Math.max(3, Math.round(ans / 3)));
  return {
    q: 'How many triangles are there in the figure?', fig: `<svg viewBox="0 0 120 120" width="150" height="150">${lines}</svg>`,
    opts, svgOpts: false, ans: opts.indexOf(String(ans)), anim: { kind: 'imoTri', k, hz },
    exp: `Every triangle here has its top at the top corner and its base on one of the ${hz + 1} flat line${hz ? 's' : ''}. Each flat line is cut into ${k + 1} parts, which gives 1 + 2 + … + ${k + 1} = ${(k + 1) * (k + 2) / 2} triangles on it. Total: ${hz + 1} × ${(k + 1) * (k + 2) / 2} = ${ans}.`,
  };
}
export function genCountSquares(r) {
  const n = r.int(2, 4);
  const ans = Array.from({ length: n }, (_, i) => (i + 1) ** 2).reduce((a, b) => a + b, 0);
  const s = 100 / n;
  let g = '';
  for (let i = 0; i <= n; i++) g += `<line x1="10" y1="${10 + i * s}" x2="110" y2="${10 + i * s}" stroke="${INK}" stroke-width="2"/><line x1="${10 + i * s}" y1="10" x2="${10 + i * s}" y2="110" stroke="${INK}" stroke-width="2"/>`;
  const opts = nums(r, ans, 4);
  return {
    q: `How many squares are there in this ${n} by ${n} grid?`, fig: `<svg viewBox="0 0 120 120" width="150" height="150">${g}</svg>`,
    opts, svgOpts: false, ans: opts.indexOf(String(ans)), anim: { kind: 'countSq', n },
    exp: `Count by size: ${Array.from({ length: n }, (_, i) => `${(n - i) ** 2} of size ${i + 1}`).join(', ')}. Total ${ans}.`,
  };
}
const SYM = [
  { name: 'square', lines: 4, svg: '<rect x="25" y="25" width="70" height="70"/>' },
  { name: 'rectangle', lines: 2, svg: '<rect x="15" y="35" width="90" height="50"/>' },
  { name: 'equilateral triangle', lines: 3, svg: '<polygon points="60,15 105,93 15,93"/>' },
  { name: 'regular hexagon', lines: 6, svg: '<polygon points="60,12 101,36 101,84 60,108 19,84 19,36"/>' },
  { name: 'isosceles triangle', lines: 1, svg: '<polygon points="60,10 90,105 30,105"/>' },
  { name: 'rhombus', lines: 2, svg: '<polygon points="60,10 95,60 60,110 25,60"/>' },
  { name: 'kite', lines: 1, svg: '<polygon points="60,10 90,45 60,110 30,45"/>' },
  { name: 'scalene triangle', lines: 0, svg: '<polygon points="20,100 105,90 45,20"/>' },
  { name: 'regular pentagon', lines: 5, svg: '<polygon points="60,12 106,46 88,100 32,100 14,46"/>' },
];
export function genSymmetry(r) {
  const s = r.pick(SYM);
  const opts = r.shuffle([...new Set([s.lines, ...r.sample([0, 1, 2, 3, 4, 5, 6].filter((x) => x !== s.lines), 3)])]).map(String);
  return {
    q: 'How many lines of symmetry does this shape have?', fig: `<svg viewBox="0 0 120 120" width="140" height="140"><g fill="#bfe6e2" stroke="${INK}" stroke-width="3">${s.svg}</g></svg>`,
    opts, svgOpts: false, ans: opts.indexOf(String(s.lines)),
    exp: `This is a ${s.name}. It has ${s.lines} line${s.lines === 1 ? '' : 's'} of symmetry: fold lines that make both halves match exactly.`,
  };
}

/* Registry used by the Olympiad engine: id -> metadata + generator */
export const FIGURE_GENS = [
  { id: 'clock', topic: 'IMO.LR.clockcal', section: 'LR', paper: 'IMO', cls: 4, diff: 2, gen: (r) => genClock(r, { step: r.pick([5, 1]) }) },
  { id: 'mirrorword', topic: 'IMO.LR.mirror', section: 'LR', paper: 'IMO', cls: 4, diff: 2, gen: (r) => genMirrorWord(r) },
  { id: 'waterword', topic: 'IMO.LR.mirror', section: 'LR', paper: 'IMO', cls: 4, diff: 2, gen: (r) => genMirrorWord(r, { water: true }) },
  { id: 'mirrorfig', topic: 'IMO.LR.mirror', section: 'LR', paper: 'IMO', cls: 4, diff: 3, gen: (r) => genMirrorFigure(r) },
  { id: 'waterfig', topic: 'IMO.LR.mirror', section: 'LR', paper: 'IMO', cls: 4, diff: 3, gen: (r) => genMirrorFigure(r, { water: true }) },
  { id: 'embedded', topic: 'IMO.LR.embedded', section: 'LR', paper: 'IMO', cls: 4, diff: 3, gen: genEmbedded },
  { id: 'patternfig', topic: 'IMO.LR.patterns', section: 'LR', paper: 'IMO', cls: 4, diff: 3, gen: genPatternNext },
  { id: 'triangles', topic: 'IMO.LR.shapes', section: 'LR', paper: 'IMO', cls: 4, diff: 3, gen: genCountTriangles },
  { id: 'squares', topic: 'IMO.LR.shapes', section: 'LR', paper: 'IMO', cls: 4, diff: 3, gen: genCountSquares },
  { id: 'symmetry', topic: 'IMO.MR.symmetry', section: 'MR', paper: 'IMO', cls: 4, diff: 2, gen: genSymmetry },
  { id: 'nso-mirrorword', topic: 'NSO.LR.mirror', section: 'LR', paper: 'NSO', cls: 4, diff: 2, gen: (r) => genMirrorWord(r) },
  { id: 'nso-embedded', topic: 'NSO.LR.embedded', section: 'LR', paper: 'NSO', cls: 4, diff: 3, gen: genEmbedded },
  { id: 'nso-patternfig', topic: 'NSO.LR.patterns', section: 'LR', paper: 'NSO', cls: 4, diff: 3, gen: genPatternNext },
];
