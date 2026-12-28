// SVG drawings for school maths questions and their step-by-step explanations.
// Every function returns an SVG string. hl = list of highlighted pieces.
const INK = '#1b2440', SUN = '#ffb703', TEAL = '#0c8f8f', ORANGE = '#f0562b', PINK = '#e5477d', BLUE = '#3657c9', GREEN = '#3e9b3a', PALE = '#fff4dc';
export const HL = [ORANGE, TEAL, BLUE, PINK, GREEN, SUN];
const wrap = (w, h, body, label = 'Picture') => `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${Math.min(w * 1.6, 460)}px" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const r1 = (n) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------ shapes --- */
/** A big triangle cut by lines from the top to k-1 points on the base: k small triangles side by side. */
export function triFan(k, hl = []) {
  const W = 300, H = 200, A = [150, 16], y = 184, x0 = 20, x1 = 280;
  const bx = (i) => x0 + ((x1 - x0) * i) / k;
  let s = '';
  hl.forEach((t, j) => { s += `<polygon points="${A.join(',')} ${bx(t[0])},${y} ${bx(t[1])},${y}" fill="${HL[j % HL.length]}" fill-opacity=".45" stroke="${HL[j % HL.length]}" stroke-width="6" stroke-linejoin="round"/>`; });
  s += `<polygon points="${A.join(',')} ${x0},${y} ${x1},${y}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  for (let i = 1; i < k; i++) s += `<line x1="${A[0]}" y1="${A[1]}" x2="${bx(i)}" y2="${y}" stroke="${INK}" stroke-width="3"/>`;
  return wrap(W, H + 6, s, 'Triangle shape');
}
/** An n by n grid of squares. hl = [[row, col, size], ...] */
export function sqGrid(n, hl = []) {
  const c = 200 / n, o = 10;
  let s = '';
  hl.forEach((q, j) => { s += `<rect x="${o + q[1] * c + 3}" y="${o + q[0] * c + 3}" width="${q[2] * c - 6}" height="${q[2] * c - 6}" fill="${HL[j % HL.length]}" fill-opacity=".35" stroke="${HL[j % HL.length]}" stroke-width="5" rx="3"/>`; });
  for (let i = 0; i <= n; i++) s += `<line x1="${o}" y1="${o + i * c}" x2="${o + 200}" y2="${o + i * c}" stroke="${INK}" stroke-width="3"/><line x1="${o + i * c}" y1="${o}" x2="${o + i * c}" y2="${o + 200}" stroke="${INK}" stroke-width="3"/>`;
  return wrap(220, 220, s, 'Grid of squares');
}
/** An angle drawn with two arms. */
export function angle(deg) {
  const r = 110, cx = 40, cy = 140, rad = (deg * Math.PI) / 180;
  const x = cx + r * Math.cos(rad), y = cy - r * Math.sin(rad);
  const ar = deg === 90 ? `<polyline points="${cx + 22},${cy} ${cx + 22},${cy - 22} ${cx},${cy - 22}" fill="none" stroke="${ORANGE}" stroke-width="3"/>` : `<path d="M ${cx + 30} ${cy} A 30 30 0 0 0 ${r1(cx + 30 * Math.cos(rad))} ${r1(cy - 30 * Math.sin(rad))}" fill="none" stroke="${ORANGE}" stroke-width="3"/>`;
  return wrap(200, 160, `<line x1="${cx}" y1="${cy}" x2="${cx + r + 30}" y2="${cy}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${r1(x)}" y2="${r1(y)}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${ar}`, 'An angle');
}

/* --------------------------------------------------------- fractions --- */
/** A bar of d equal parts with the first n shaded. hl: indices to outline. */
export function fracBar(n, d, { hl = [], color = SUN, label = '' } = {}) {
  const W = 300, h = 46, w = W / d;
  let s = '';
  for (let i = 0; i < d; i++) s += `<rect x="${r1(i * w + 2)}" y="4" width="${r1(w - 4)}" height="${h}" rx="4" fill="${i < n ? color : '#fff'}" stroke="${hl.includes(i) ? ORANGE : INK}" stroke-width="${hl.includes(i) ? 5 : 2.5}"/>`;
  if (label) s += `<text x="${W / 2}" y="${h + 30}" text-anchor="middle" font-size="22" font-weight="800" fill="${INK}">${label}</text>`;
  return wrap(W, label ? h + 40 : h + 8, s, 'Fraction bar');
}
/** A circle cut into d equal slices, first n shaded. */
export function fracCircle(n, d, { hl = [] } = {}) {
  const cx = 80, cy = 80, r = 70;
  let s = '';
  for (let i = 0; i < d; i++) {
    const a0 = (2 * Math.PI * i) / d - Math.PI / 2, a1 = (2 * Math.PI * (i + 1)) / d - Math.PI / 2;
    const p = `M ${cx} ${cy} L ${r1(cx + r * Math.cos(a0))} ${r1(cy + r * Math.sin(a0))} A ${r} ${r} 0 ${d === 1 ? 1 : 0} 1 ${r1(cx + r * Math.cos(a1))} ${r1(cy + r * Math.sin(a1))} Z`;
    s += `<path d="${d === 1 ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z` : p}" fill="${i < n ? SUN : '#fff'}" stroke="${hl.includes(i) ? ORANGE : INK}" stroke-width="${hl.includes(i) ? 5 : 2.5}" stroke-linejoin="round"/>`;
  }
  return wrap(160, 160, s, 'Fraction circle');
}
/** A collection of total objects (circles) in rows, the first shaded ones coloured; groups outlined. */
export function dots(total, { shaded = 0, perRow = 10, groups = 0, hlGroup = -1, color = SUN } = {}) {
  const rows = Math.ceil(total / perRow), cs = 30;
  let s = '';
  if (groups) {
    const g = total / groups;
    for (let k = 0; k < groups; k++) {
      // groups are consecutive runs; outline the k-th run when highlighted
      if (k !== hlGroup) continue;
      for (let i = k * g; i < (k + 1) * g; i++) { const r = Math.floor(i / perRow), c = i % perRow; s += `<rect x="${c * cs + 2}" y="${r * cs + 2}" width="${cs - 4}" height="${cs - 4}" rx="8" fill="none" stroke="${ORANGE}" stroke-width="4"/>`; }
    }
  }
  for (let i = 0; i < total; i++) { const r = Math.floor(i / perRow), c = i % perRow; s += `<circle cx="${c * cs + cs / 2}" cy="${r * cs + cs / 2}" r="10" fill="${i < shaded ? color : '#fff'}" stroke="${INK}" stroke-width="2.5"/>`; }
  return wrap(perRow * cs, rows * cs, s, 'Objects');
}

/* ------------------------------------------------------------- arrays --- */
/** r rows of c dots. upto = rows highlighted so far. */
export function array(r, c, upto = 0) {
  const cs = 28, W = c * cs + 90, H = r * cs + 6;
  let s = '';
  for (let i = 0; i < r; i++) {
    if (i < upto) s += `<rect x="1" y="${i * cs + 2}" width="${c * cs}" height="${cs - 2}" rx="12" fill="${HL[i % 2 ? 1 : 0]}" fill-opacity=".25"/>`;
    for (let j = 0; j < c; j++) s += `<circle cx="${j * cs + cs / 2}" cy="${i * cs + cs / 2 + 2}" r="9" fill="${i < upto ? SUN : '#fff'}" stroke="${INK}" stroke-width="2.5"/>`;
    if (i < upto) s += `<text x="${c * cs + 10}" y="${i * cs + cs / 2 + 9}" font-size="20" font-weight="800" fill="${INK}">${(i + 1) * c}</text>`;
  }
  return wrap(W, H, s, 'Array of dots');
}

/* -------------------------------------------------------------- clock --- */
export function clock(h, m, { hl = '', trail = null } = {}) {
  const cx = 100, cy = 100, R = 88;
  let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" stroke="${INK}" stroke-width="5"/>`;
  if (trail) { // minutes passed, shaded as a wedge from trail.m0 to trail.m1 (minutes, may pass 60)
    const a0 = (trail.m0 / 60) * 2 * Math.PI - Math.PI / 2, a1 = (trail.m1 / 60) * 2 * Math.PI - Math.PI / 2;
    const big = trail.m1 - trail.m0 > 30 ? 1 : 0;
    if (trail.m1 > trail.m0) s += `<path d="M ${cx} ${cy} L ${r1(cx + 80 * Math.cos(a0))} ${r1(cy + 80 * Math.sin(a0))} A 80 80 0 ${big} 1 ${r1(cx + 80 * Math.cos(a1))} ${r1(cy + 80 * Math.sin(a1))} Z" fill="${TEAL}" fill-opacity=".25"/>`;
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI, big = i % 5 === 0;
    s += `<line x1="${r1(cx + (R - (big ? 12 : 6)) * Math.sin(a))}" y1="${r1(cy - (R - (big ? 12 : 6)) * Math.cos(a))}" x2="${r1(cx + (R - 2) * Math.sin(a))}" y2="${r1(cy - (R - 2) * Math.cos(a))}" stroke="${INK}" stroke-width="${big ? 3 : 1.5}"/>`;
  }
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * 2 * Math.PI; s += `<text x="${r1(cx + 64 * Math.sin(a))}" y="${r1(cy - 64 * Math.cos(a) + 7)}" text-anchor="middle" font-size="19" font-weight="800" fill="${INK}">${i}</text>`; }
  const ha = (((h % 12) + m / 60) / 12) * 2 * Math.PI, ma = (m / 60) * 2 * Math.PI;
  s += `<line x1="${cx}" y1="${cy}" x2="${r1(cx + 44 * Math.sin(ha))}" y2="${r1(cy - 44 * Math.cos(ha))}" stroke="${hl === 'h' ? ORANGE : INK}" stroke-width="8" stroke-linecap="round"/>`;
  s += `<line x1="${cx}" y1="${cy}" x2="${r1(cx + 72 * Math.sin(ma))}" y2="${r1(cy - 72 * Math.cos(ma))}" stroke="${hl === 'm' ? ORANGE : TEAL}" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="${INK}"/>`;
  return wrap(200, 200, s, 'Clock');
}

/* -------------------------------------------------------------- ruler --- */
/** A pencil from start to start+len cm on a ruler of max cm. upto = cm counted so far (highlighted). */
export function ruler(start, len, { max = 15, upto = 0 } = {}) {
  const u = 22, x0 = 16, W = x0 * 2 + max * u, y = 70;
  let s = `<rect x="${x0 - 8}" y="${y}" width="${max * u + 16}" height="54" rx="6" fill="#ffe8a3" stroke="${INK}" stroke-width="2.5"/>`;
  for (let i = 0; i < upto; i++) s += `<rect x="${x0 + (start + i) * u}" y="${y}" width="${u}" height="22" fill="${HL[i % 2]}" fill-opacity=".55"/><text x="${x0 + (start + i) * u + u / 2}" y="${y - 44}" text-anchor="middle" font-size="14" font-weight="800" fill="${ORANGE}">${i + 1}</text>`;
  for (let i = 0; i <= max; i++) s += `<line x1="${x0 + i * u}" y1="${y}" x2="${x0 + i * u}" y2="${y + 20}" stroke="${INK}" stroke-width="2"/><text x="${x0 + i * u}" y="${y + 42}" text-anchor="middle" font-size="13" fill="${INK}">${i}</text>`;
  for (let i = 0; i < max; i++) s += `<line x1="${x0 + i * u + u / 2}" y1="${y}" x2="${x0 + i * u + u / 2}" y2="${y + 10}" stroke="${INK}" stroke-width="1.2"/>`;
  const px0 = x0 + start * u, px1 = x0 + (start + len) * u;
  s += `<polygon points="${px0},${y - 28} ${px1 - 22},${y - 28} ${px1},${y - 18} ${px1 - 22},${y - 8} ${px0},${y - 8}" fill="${SUN}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="${px0}" y="${y - 28}" width="10" height="20" fill="${PINK}" stroke="${INK}" stroke-width="2"/>`;
  s += `<line x1="${px0}" y1="${y - 30}" x2="${px0}" y2="${y + 2}" stroke="${BLUE}" stroke-width="1.5" stroke-dasharray="3 3"/><line x1="${px1}" y1="${y - 30}" x2="${px1}" y2="${y + 2}" stroke="${BLUE}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  return wrap(W, y + 60, s, 'Pencil on a ruler');
}

/* -------------------------------------------------------- place value --- */
/** Thousands, hundreds, tens and ones blocks for n (up to 9999). hl = place index 0..3 (thousands..ones) */
export function blocks(n, hl = -1) {
  const d = String(n).padStart(4, '0').split('').map(Number);
  const names = ['Thousands', 'Hundreds', 'Tens', 'Ones'];
  let s = '', x = 6;
  d.forEach((k, p) => {
    const col = p === hl ? ORANGE : INK, fill = p === hl ? '#ffd9c9' : '#fff';
    const w = 110;
    s += `<text x="${x + w / 2}" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="${col}">${names[p]}: ${k}</text>`;
    for (let i = 0; i < k; i++) {
      if (p === 0) s += `<rect x="${x + (i % 3) * 34}" y="${26 + Math.floor(i / 3) * 34}" width="30" height="30" fill="${fill}" stroke="${col}" stroke-width="2"/><path d="M ${x + (i % 3) * 34} ${26 + Math.floor(i / 3) * 34} l 6 -5 h 30 l -6 5 M ${x + (i % 3) * 34 + 30} ${26 + Math.floor(i / 3) * 34} l 6 -5 v 30 l -6 5" fill="${fill}" stroke="${col}" stroke-width="1.5"/>`;
      if (p === 1) s += `<rect x="${x + (i % 3) * 34}" y="${26 + Math.floor(i / 3) * 34}" width="30" height="30" fill="${fill}" stroke="${col}" stroke-width="2"/>`;
      if (p === 2) s += `<rect x="${x + i * 11}" y="26" width="8" height="98" fill="${fill}" stroke="${col}" stroke-width="2"/>`;
      if (p === 3) s += `<rect x="${x + (i % 5) * 18}" y="${26 + Math.floor(i / 5) * 18}" width="12" height="12" fill="${fill}" stroke="${col}" stroke-width="2"/>`;
    }
    x += w + 6;
  });
  return wrap(x, 132, s, 'Place value blocks');
}

/* ------------------------------------------------------------ columns --- */
/** Column sum a op b with digits of the answer filled up to place k (from the right), carries shown. */
export function column(a, b, op, upto = 0, { carries = [], ans = null } = {}) {
  const len = Math.max(String(a).length, String(b).length, ans !== null ? String(ans).length : 0);
  const cw = 34, W = (len + 1) * cw + 20, x = (i) => W - 14 - (i + 0.5) * cw; // i = place from right
  let s = '';
  const row = (n, y, col = INK) => String(n).split('').reverse().forEach((c, i) => { s += `<text x="${x(i)}" y="${y}" text-anchor="middle" font-size="28" font-weight="800" fill="${col}">${c}</text>`; });
  carries.forEach((c, i) => { if (c && i < upto + 1) s += `<text x="${x(i)}" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="${ORANGE}">${op === '+' ? '+' + c : '−' + c}</text>`; });
  row(a, 56); row(b, 92);
  s += `<text x="${x(len) + 6}" y="92" text-anchor="middle" font-size="28" font-weight="800" fill="${INK}">${op === '+' ? '+' : '−'}</text><line x1="10" y1="104" x2="${W - 6}" y2="104" stroke="${INK}" stroke-width="3"/>`;
  if (upto > 0 && upto <= len + 1) s += `<rect x="${x(upto - 1) - cw / 2 + 2}" y="30" width="${cw - 4}" height="112" rx="8" fill="${TEAL}" fill-opacity=".18" stroke="${TEAL}" stroke-width="2"/>`;
  if (ans !== null) String(ans).split('').reverse().forEach((c, i) => { if (i < upto) s += `<text x="${x(i)}" y="136" text-anchor="middle" font-size="28" font-weight="800" fill="${GREEN}">${c}</text>`; });
  return wrap(W, 150, s, 'Column working');
}

/* --------------------------------------------------------- number line --- */
export function numLine(from, step, count, { upto = 0, ask = true } = {}) {
  const n = count + 1, W = 40 + n * 56, y = 60;
  let s = `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y}" stroke="${INK}" stroke-width="3"/>`;
  for (let i = 0; i < n; i++) {
    const xx = 30 + i * 56, v = from + i * step;
    s += `<line x1="${xx}" y1="${y - 8}" x2="${xx}" y2="${y + 8}" stroke="${INK}" stroke-width="3"/>`;
    const show = i < count || !ask || i <= upto;
    s += `<text x="${xx}" y="${y + 32}" text-anchor="middle" font-size="16" font-weight="800" fill="${i === count ? ORANGE : INK}">${show ? v : '?'}</text>`;
    if (i > 0 && i <= upto) s += `<path d="M ${xx - 52} ${y - 6} Q ${xx - 28} ${y - 40} ${xx - 4} ${y - 6}" fill="none" stroke="${TEAL}" stroke-width="3"/><text x="${xx - 28}" y="${y - 30}" text-anchor="middle" font-size="13" font-weight="800" fill="${TEAL}">${step > 0 ? '+' : ''}${step}</text>`;
  }
  return wrap(W, 100, s, 'Number line');
}

/* ------------------------------------------------------------- data --- */
/** Pictograph: rows of label + icons, each icon = per. hl = row index. */
export function pictograph(rows, per, icon = '★', hl = -1, upto = 0) {
  const H = rows.length * 40 + 40;
  let s = `<text x="10" y="22" font-size="14" font-weight="800" fill="${INK}">Each ${icon} = ${per}</text>`;
  rows.forEach(([lab, n], i) => {
    const y = 56 + i * 40;
    if (i === hl) s += `<rect x="4" y="${y - 26}" width="${110 + n * 30}" height="36" rx="8" fill="${SUN}" fill-opacity=".35"/>`;
    s += `<text x="10" y="${y}" font-size="16" font-weight="800" fill="${INK}">${lab}</text>`;
    for (let k = 0; k < n; k++) s += `<text x="${120 + k * 30}" y="${y}" font-size="24" fill="${i === hl && k < upto ? ORANGE : INK}">${icon}</text>${i === hl && k < upto ? `<text x="${132 + k * 30}" y="${y + 12}" text-anchor="middle" font-size="11" font-weight="800" fill="${ORANGE}">${(k + 1) * per}</text>` : ''}`;
  });
  return wrap(Math.max(...rows.map((r) => r[1])) * 30 + 140, H, s, 'Pictograph');
}

/* ------------------------------------------------------------- simple --- */
export function rectSides(l, b, unit, hl = -1) {
  const W = 260, H = 170, x = 40, y = 30, w = 180, h = 100;
  const side = (i, x1, y1, x2, y2, t, tx, ty) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i === hl ? ORANGE : INK}" stroke-width="${i === hl ? 8 : 4}" stroke-linecap="round"/><text x="${tx}" y="${ty}" text-anchor="middle" font-size="16" font-weight="800" fill="${i === hl ? ORANGE : INK}">${t}</text>`;
  return wrap(W, H, side(0, x, y, x + w, y, `${l} ${unit}`, x + w / 2, y - 8) + side(1, x + w, y, x + w, y + h, `${b} ${unit}`, x + w + 28, y + h / 2 + 5) + side(2, x + w, y + h, x, y + h, `${l} ${unit}`, x + w / 2, y + h + 22) + side(3, x, y + h, x, y, `${b} ${unit}`, x - 22, y + h / 2 + 5), 'Rectangle');
}

/* ------------------------------------------------------ IMO drawings --- */
// Same geometry as the IMO figure in olympiad/figures.js (genCountTriangles): apex at the top,
// k lines down from the apex and hz flat lines across. hl = [[line, s, e], ...]: triangles with
// the top corner as apex and base on flat line `line` (1..hz+1, the bottom is hz+1) from point s to e.
export function triLines(k, hz, hl = []) {
  const A = [60, 6], X = (i) => 8 + (104 * i) / (k + 1);
  const at = (line) => { const t = line / (hz + 1); return { y: 6 + 106 * t, x: (i) => 60 + (X(i) - 60) * t }; };
  let s = '';
  hl.forEach((h, j) => { const L = at(h[0]); s += `<polygon points="${A.join(',')} ${r1(L.x(h[1]))},${r1(L.y)} ${r1(L.x(h[2]))},${r1(L.y)}" fill="${HL[j % HL.length]}" fill-opacity=".45" stroke="${HL[j % HL.length]}" stroke-width="3" stroke-linejoin="round"/>`; });
  s += `<polygon points="${A.join(',')} 8,112 112,112" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  for (let i = 1; i <= k; i++) s += `<line x1="60" y1="6" x2="${r1(X(i))}" y2="112" stroke="${INK}" stroke-width="2"/>`;
  for (let j = 1; j <= hz; j++) { const t = j / (hz + 1), y = 6 + 106 * t; s += `<line x1="${r1(60 - 52 * t)}" y1="${r1(y)}" x2="${r1(60 + 52 * t)}" y2="${r1(y)}" stroke="${INK}" stroke-width="2"/>`; }
  return `<svg viewBox="0 0 120 118" width="100%" style="max-width:320px" role="img" aria-label="Triangle figure" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}
/** The IMO shaded-fraction grid (cells: true = shaded), with outlined parts and count labels. */
export function cellGrid(cells, cols, rows, { outline = [], labels = {} } = {}) {
  const w = 200 / cols, hh = rows === 1 ? 60 : 50;
  let s = '';
  cells.forEach((on, i) => {
    const x = 10 + (i % cols) * w, y = 10 + Math.floor(i / cols) * hh, o = outline.includes(i);
    s += `<rect x="${r1(x)}" y="${y}" width="${r1(w)}" height="${hh}" fill="${on ? SUN : '#fff'}" stroke="${o ? ORANGE : INK}" stroke-width="${o ? 5 : 2.5}"/>`;
    if (labels[i] !== undefined) s += `<text x="${r1(x + w / 2)}" y="${y + hh / 2 + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="${INK}">${labels[i]}</text>`;
  });
  return wrap(220, 20 + rows * hh, s, 'Shaded shape');
}

/** A 10 x 10 square, first n small squares shaded (hundredths). */
export function hundredGrid(n) {
  const c = 20; let s = '';
  for (let i = 0; i < 100; i++) { const x = 10 + (i % 10) * c, y = 10 + Math.floor(i / 10) * c;
    s += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${i < n ? SUN : '#fff'}" stroke="${INK}" stroke-width="1.5"/>`; }
  return wrap(220, 220, s, 'Square cut into 100 equal parts');
}
