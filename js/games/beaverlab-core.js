// Beaver Lab task generators (no DOM). Original computational-thinking tasks
// built on six mechanics, sized for Class 4. Each generator returns
// { kind, title, q, fig (SVG markup or ''), opts (text or SVG), svgOpts, ans, exp, hint }.

export const BL_LEVELS = [null,
  { size: 1, label: 'Small puzzles' }, { size: 1, label: 'Small puzzles, all kinds' },
  { size: 2, label: 'Medium puzzles' }, { size: 2, label: 'Medium puzzles, trickier' },
  { size: 3, label: 'Big puzzles' }, { size: 3, label: 'Big puzzles, trickier' },
];

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

/** Shuffle the right answer in with wrong ones; returns { opts, ans }. */
function mcq(r, right, wrong) {
  const opts = r.shuffle([right, ...wrong]);
  return { opts, ans: opts.indexOf(right) };
}
function numberOptions(r, right, lo = 1) {
  const set = new Set([right]);
  const cands = r.shuffle([right - 2, right - 1, right + 1, right + 2, right + 3].filter((x) => x >= lo));
  for (const c of cands) { if (set.size >= 4) break; set.add(c); }
  return mcq(r, String(right), [...set].filter((x) => x !== right).map(String));
}

/* 1. Stepping stones: hop to a square next door only if its pile has at most 2 stones. */
export function genPath(level, r) {
  const n = [0, 4, 4, 5, 5, 6, 6][level];
  for (let tries = 0; tries < 200; tries++) {
    const g = Array.from({ length: n }, () => Array.from({ length: n }, () => (r() < (level >= 4 ? 0.38 : 0.3) ? 3 : r.int(0, 2))));
    const s = [0, 0], t = [n - 1, n - 1];
    g[0][0] = 0; g[n - 1][n - 1] = 0;
    const dist = Array.from({ length: n }, () => Array(n).fill(-1));
    dist[0][0] = 0;
    const q = [s];
    while (q.length) {
      const [y, x] = q.shift();
      for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= n || xx >= n || g[yy][xx] > 2 || dist[yy][xx] >= 0) continue;
        dist[yy][xx] = dist[y][x] + 1; q.push([yy, xx]);
      }
    }
    const d = dist[t[0]][t[1]];
    if (d < 0 || d === 2 * (n - 1)) continue; // must exist and need a detour
    if (d < 2 * (n - 1) + 2 && level >= 3 && tries < 150) continue;
    const c = 44, W = n * c + 4;
    let svg = `<svg viewBox="0 0 ${W} ${W}" width="${Math.min(300, W)}" class="bl-svg">`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = g[y][x], X = 2 + x * c, Y = 2 + y * c;
      const fill = (y === 0 && x === 0) ? '#bfe6e2' : (y === n - 1 && x === n - 1) ? '#ffe08a' : v > 2 ? '#c9c4b5' : '#fff';
      svg += `<rect x="${X}" y="${Y}" width="${c - 2}" height="${c - 2}" rx="6" fill="${fill}" stroke="#1b2440" stroke-width="2"/>`;
      if (y === 0 && x === 0) svg += `<text x="${X + c / 2 - 1}" y="${Y + c / 2 + 7}" text-anchor="middle" font-size="22">🐸</text>`;
      else if (y === n - 1 && x === n - 1) svg += `<text x="${X + c / 2 - 1}" y="${Y + c / 2 + 7}" text-anchor="middle" font-size="22">🏠</text>`;
      else svg += `<text x="${X + c / 2 - 1}" y="${Y + c / 2 + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#1b2440">${v}</text>`;
    }
    svg += '</svg>';
    return { kind: 'path', title: 'Stepping stones', fig: svg, ...numberOptions(r, d),
      q: 'The frog hops one square up, down, left or right. It can land only on squares with 0, 1 or 2 stones (3 is too high). What is the smallest number of hops to get home?',
      hint: 'Mark every square the frog can reach in 1 hop, then in 2 hops, and so on, until you reach the house.',
      exp: `The shortest safe way home takes ${d} hops. Going step by step and turning back from dead ends is called backtracking.` };
  }
  return genRobot(level, r);
}

/* 2. Secret code: each letter always becomes the same digit. Match the word to its key. */
const LETTERS = 'ABDEGKLMNOPRST';
export function genCode(level, r) {
  const k = [0, 3, 3, 4, 4, 4, 5][level];
  for (let tries = 0; tries < 400; tries++) {
    const letters = r.sample(LETTERS.split(''), level >= 5 ? 5 : 4);
    const digits = r.sample('123456789'.split(''), letters.length);
    const map = Object.fromEntries(letters.map((l, i) => [l, digits[i]]));
    const words = new Set();
    while (words.size < k) words.add(Array.from({ length: 3 }, () => r.pick(letters)).join(''));
    const W = [...words];
    const codes = W.map((w) => w.split('').map((ch) => map[ch]).join(''));
    // the matching must be the only one that keeps every letter-to-digit rule the same
    let count = 0;
    const perm = (arr, used, out) => {
      if (count > 1) return;
      if (out.length === W.length) {
        const m = {}, back = {};
        for (let i = 0; i < W.length; i++) for (let j = 0; j < 3; j++) {
          const L = W[i][j], D = codes[out[i]][j];
          if ((m[L] && m[L] !== D) || (back[D] && back[D] !== L)) return;
          m[L] = D; back[D] = L;
        }
        count++; return;
      }
      for (let i = 0; i < arr.length; i++) if (!used[i]) { used[i] = true; out.push(i); perm(arr, used, out); out.pop(); used[i] = false; }
    };
    perm(codes, [], []);
    if (count !== 1) continue;
    const ask = r.int(0, k - 1);
    const shuffled = r.shuffle(codes);
    const right = codes[ask];
    const opts = shuffled.slice(0, 4);
    if (!opts.includes(right)) opts[r.int(0, opts.length - 1)] = right;
    return { kind: 'code', title: 'Secret code', fig: '',
      q: `A beaver writes words in a secret code. Each letter always turns into the same digit, and different letters use different digits. The words are ${W.map((w) => w).join(', ')}. Their codes, mixed up, are ${shuffled.join(', ')}. Which code is the word ${W[ask]}?`,
      opts, ans: opts.indexOf(right),
      hint: 'Look for a word with a repeated letter, or a letter that appears in only one word. Its code must show the same pattern.',
      exp: `${W[ask]} is ${right}. ${W.map((w, i) => `${w} = ${codes[i]}`).join(', ')}. Matching patterns like this is how codes are cracked.` };
  }
  return genPath(level, r);
}

/* 3. Robot arm: takes one box from belt A, then B, then C, round and round; it stops at the first empty belt. */
export function genRobot(level, r) {
  const belts = level >= 5 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
  const max = [0, 3, 4, 5, 6, 6, 7][level];
  const counts = belts.map(() => r.int(1, max));
  let moved = 0, i = 0;
  while (counts[i % belts.length] - Math.floor(i / belts.length) > 0) { moved++; i++; }
  const W = 300, rowH = 40;
  let svg = `<svg viewBox="0 0 ${W} ${belts.length * rowH + 10}" width="${W}" class="bl-svg">`;
  belts.forEach((b, k) => {
    const y = 6 + k * rowH;
    svg += `<text x="6" y="${y + 24}" font-size="18" font-weight="800" fill="#1b2440">${b}</text><rect x="28" y="${y + 6}" width="${W - 34}" height="26" rx="13" fill="#e8e2d0" stroke="#1b2440" stroke-width="2"/>`;
    for (let j = 0; j < counts[k]; j++) svg += `<rect x="${W - 34 - j * 30}" y="${y + 9}" width="22" height="20" rx="3" fill="#ffb703" stroke="#1b2440" stroke-width="2"/>`;
  });
  svg += '</svg>';
  return { kind: 'robot', title: 'Robot arm', fig: svg, ...numberOptions(r, moved),
    q: `A robot arm takes one box from belt ${belts[0]}, then one from ${belts.slice(1).join(', then one from ')}, and then starts again at ${belts[0]}. When the next belt is empty, it stops. No new boxes arrive. How many boxes does the arm move?`,
    hint: 'Act it out: take one box from each belt in turn, and count, until you reach an empty belt.',
    exp: `The arm moves ${moved} boxes, then finds belt ${belts[i % belts.length]} empty. Following each step exactly like this is called tracing an algorithm.` };
}

/* 4. Picture code: each row says its first colour (0 white, 1 blue) and the lengths of the runs. */
function rowCode(row) {
  const runs = []; let cur = row[0], n = 0;
  for (const v of row) { if (v === cur) n++; else { runs.push(n); cur = v; n = 1; } }
  runs.push(n);
  return `${row[0]}: ${runs.join(' ')}`;
}
function pixSVG(g) {
  const n = g.length, c = 14, W = n * c + 2;
  let s = `<svg viewBox="0 0 ${W} ${W}" width="96" height="96">`;
  g.forEach((row, y) => row.forEach((v, x) => { s += `<rect x="${1 + x * c}" y="${1 + y * c}" width="${c}" height="${c}" fill="${v ? '#3657c9' : '#fff'}" stroke="#9aa0b4" stroke-width="1"/>`; }));
  return s + '</svg>';
}
export function genPixels(level, r) {
  const n = [0, 4, 4, 5, 5, 6, 6][level];
  const g = Array.from({ length: n }, () => Array.from({ length: n }, () => (r() < 0.45 ? 1 : 0)));
  const decoys = [];
  while (decoys.length < 3) {
    const d = g.map((row) => row.slice());
    const y = r.int(0, n - 1), x = r.int(0, n - 1);
    d[y][x] = 1 - d[y][x];
    if (level >= 4 && r() < 0.5) { const x2 = (x + 1) % n; d[y][x2] = 1 - d[y][x2]; }
    const key = JSON.stringify(d);
    if (key !== JSON.stringify(g) && !decoys.some((e) => JSON.stringify(e) === key)) decoys.push(d);
  }
  const codes = g.map(rowCode);
  const fig = `<div class="bl-codes">${codes.map((c, i) => `<div><b>Row ${i + 1}</b><span class="bl-code">${esc(c)}</span></div>`).join('')}</div>`;
  const all = r.shuffle([g, ...decoys]);
  return { kind: 'pixels', title: 'Picture code', fig, svgOpts: true, opts: all.map(pixSVG), ans: all.indexOf(g),
    q: 'Each row of a picture is written as a code. The first number says the first square: 0 is white, 1 is blue. After the colon, the numbers say how many squares in a row have the same colour, taking turns. Which picture do the codes make?',
    hint: 'Check one row at a time. Row 1 tells you the first colour and how many squares of it come first.',
    exp: `Each row's code matches only one picture: ${codes.join(' | ')}. Computers store pictures in codes like this to save space.` };
}

/* 5. News spreading: tell one friend; each friend tells everyone they are joined to, one step at a time. */
export function genNews(level, r) {
  const n = [0, 5, 6, 6, 7, 8, 8][level];
  const names = 'ABCDEFGH'.split('').slice(0, n);
  for (let tries = 0; tries < 500; tries++) {
    const adj = names.map(() => new Set());
    const order = r.shuffle(names.map((_, i) => i));
    for (let i = 1; i < n; i++) { const a = order[i], b = order[r.int(0, i - 1)]; adj[a].add(b); adj[b].add(a); }
    const extra = r.int(0, level >= 4 ? 2 : 1);
    for (let e = 0; e < extra; e++) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b) { adj[a].add(b); adj[b].add(a); } }
    const ecc = names.map((_, s) => {
      const d = Array(n).fill(-1); d[s] = 0; const q = [s];
      while (q.length) { const u = q.shift(); for (const v of adj[u]) if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); } }
      return Math.max(...d);
    });
    const best = Math.min(...ecc);
    if (ecc.filter((e) => e === best).length !== 1 || best < 2) continue;
    const win = ecc.indexOf(best);
    // draw on a circle
    const R0 = 95, cx = 120, cy = 115;
    const pos = names.map((_, i) => [cx + R0 * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), cy + R0 * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)]);
    let svg = '<svg viewBox="0 0 240 230" width="260" class="bl-svg">';
    adj.forEach((s, a) => s.forEach((b) => { if (a < b) svg += `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="#1b2440" stroke-width="3"/>`; }));
    pos.forEach(([x, y], i) => { svg += `<circle cx="${x}" cy="${y}" r="16" fill="#bfe6e2" stroke="#1b2440" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#1b2440">${names[i]}</text>`; });
    svg += '</svg>';
    const others = r.sample(names.filter((_, i) => i !== win), 3);
    const { opts, ans } = mcq(r, names[win], others);
    return { kind: 'news', title: 'News travels', fig: svg, opts, ans,
      q: 'Friends joined by a line can pass on news. Each minute, everyone who knows the news tells all the friends joined to them. Which friend should you tell first, so that everyone knows as soon as possible?',
      hint: 'For a friend you choose, count how many minutes it takes to reach the friend who is farthest away. Pick the friend with the smallest number.',
      exp: `Tell ${names[win]}: everyone knows after ${best} minutes. Any other first friend takes longer.` };
  }
  return genRobot(level, r);
}

/* 6. Light buttons: each button switches some lamps (off to on, on to off). */
export function genLamps(level, r) {
  const L = level >= 5 ? 4 : 3, B = L;
  const lampNames = ['red', 'green', 'blue', 'yellow'].slice(0, L);
  const btnNames = ['P', 'Q', 'R', 'S'].slice(0, B);
  for (let tries = 0; tries < 300; tries++) {
    const btn = btnNames.map(() => lampNames.map(() => (r() < 0.5 ? 1 : 0)));
    if (btn.some((m) => m.every((x) => !x))) continue;
    // all 2^B subsets must give different patterns, so every pattern has one answer
    const seen = new Map();
    let ok = true;
    for (let mask = 0; mask < (1 << B); mask++) {
      const pat = lampNames.map((_, l) => btn.reduce((acc, m, b) => acc ^ ((mask >> b) & 1 ? m[l] : 0), 0)).join('');
      if (seen.has(pat)) { ok = false; break; }
      seen.set(pat, mask);
    }
    if (!ok) continue;
    let mask;
    do { mask = r.int(1, (1 << B) - 1); } while ((level <= 2 && popc(mask) > 2) || (level >= 4 && popc(mask) < 2));
    const pat = lampNames.map((_, l) => btn.reduce((acc, m, b) => acc ^ ((mask >> b) & 1 ? m[l] : 0), 0));
    const label = (m) => btnNames.filter((_, b) => (m >> b) & 1).join(' + ');
    const wrong = r.shuffle([...seen.values()].filter((m) => m !== mask && m !== 0)).slice(0, 3);
    const { opts, ans } = mcq(r, label(mask), wrong.map(label));
    const lines = btnNames.map((b, i) => `Button ${b} switches ${lampNames.filter((_, l) => btn[i][l]).join(' and ')}.`);
    const target = lampNames.filter((_, l) => pat[l]);
    return { kind: 'lamps', title: 'Light buttons', fig: `<div class="bl-codes">${lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`, opts, ans,
      q: `All lamps start off. Pressing a button switches its lamps: off ones go on, on ones go off. Press each button at most once. Which buttons make ONLY the ${target.join(' and ')} lamp${target.length > 1 ? 's' : ''} light up?`,
      hint: 'Try each choice. Keep a list of the lamps and flip them on or off for every button pressed.',
      exp: `${label(mask)}: ${lampNames.map((ln, l) => `${ln} ${pat[l] ? 'on' : 'off'}`).join(', ')}. Machines that change state when buttons are pressed are called state machines.` };
  }
  return genRobot(level, r);
}
const popc = (m) => m.toString(2).split('').filter((c) => c === '1').length;

export const KINDS = [genPath, genCode, genRobot, genPixels, genNews, genLamps];
/** Level 1 uses the three easiest kinds; higher levels use all six. */
export function genTask(level, r, i) {
  const pool = level === 1 ? [genPath, genRobot, genPixels] : KINDS;
  return pool[i % pool.length](level, r);
}
