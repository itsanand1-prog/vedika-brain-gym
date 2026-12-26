// Step-by-step pictures that play like a short animation when a school maths answer
// is wrong (Prasad, 26 Dec 2026): e.g. triangles of the same size light up together.
import * as F from './figs.js';

const sum = (a) => a.reduce((x, y) => x + y, 0);

/** Returns [{ svg, cap }] frames for an animation spec. */
export function frames(spec) {
  const out = [];
  // key: a picture the short (5-second) version keeps; the rest are shown with ◀ ▶
  const push = (svg, cap, key = false) => out.push(key ? { svg, cap, key } : { svg, cap });
  switch (spec && spec.kind) {
    case 'countTri': {
      const k = spec.k; let total = 0;
      push(F.triFan(k), `Count in groups, by size. Watch the coloured outlines.`);
      for (let w = 1; w <= k; w++) {
        const n = k - w + 1;
        // triangles of the same size that do not overlap light up together
        for (let r = 0; r < Math.min(w, n); r++) {
          const set = []; for (let s0 = r; s0 + w <= k; s0 += w) set.push([s0, s0 + w]);
          total += set.length;
          push(F.triFan(k, set), `${w === k ? 'The whole big triangle' : `Triangles made of ${w} small part${w > 1 ? 's' : ''}`}: ${set.length} here. Total so far: ${total}`, w === 1 || w === k);
        }
        if (w > 1 && w < k) push(F.triFan(k), `Made of ${w} parts: ${n} altogether. Total so far: ${total}`, true);
        else if (w === 1 && k > 1) push(F.triFan(k), `Made of 1 part: ${n} altogether. Total so far: ${total}`);
      }
      push(F.triFan(k), `Altogether: ${total} triangles.`);
      break;
    }
    case 'countSq': {
      const n = spec.n; let total = 0;
      push(F.sqGrid(n), 'Count the small squares first, then the bigger ones.');
      for (let sz = 1; sz <= n; sz++) {
        const all = []; for (let r = 0; r + sz <= n; r++) for (let c = 0; c + sz <= n; c++) all.push([r, c, sz]);
        // squares of the same size that do not overlap light up together (small ones in one go)
        const groups = sz === 1 ? [all] : [];
        if (sz > 1) for (let a = 0; a < sz; a++) for (let b = 0; b < sz; b++) { const g = all.filter((q) => q[0] % sz === a && q[1] % sz === b); if (g.length) groups.push(g); }
        let shown = 0;
        groups.forEach((g, gi) => { shown += g.length; total += g.length; push(F.sqGrid(n, g), `${sz} by ${sz} squares: ${shown} of ${all.length}. Total so far: ${total}`, gi === groups.length - 1); });
      }
      push(F.sqGrid(n), `Altogether: ${total} squares.`);
      break;
    }
    case 'frac': {
      const { n, d, circle } = spec; const draw = (k, hl) => (circle ? F.fracCircle(k, d, { hl }) : F.fracBar(k, d, { hl }));
      push(draw(0, []), `First count all the equal parts.`);
      push(draw(0, [...Array(d).keys()]), `There are ${d} equal parts: the bottom number is ${d}.`, true);
      for (let i = 1; i <= n; i++) push(draw(i, [i - 1]), i === n ? `Shaded parts: ${n}` : `Shaded part ${i}`, i === n);
      push(draw(n, []), `${n} shaded out of ${d}: the fraction is ${n}/${d}.`);
      break;
    }
    case 'fracCmp': {
      const [a, b] = [spec.a, spec.b];
      push(F.fracBar(a[0], a[1], { label: `${a[0]}/${a[1]}` }) + F.fracBar(0, b[1], { label: `${b[0]}/${b[1]}`, color: '#7fd1c7' }), 'Draw both fractions on bars of the same length.');
      push(F.fracBar(a[0], a[1], { label: `${a[0]}/${a[1]}` }) + F.fracBar(b[0], b[1], { label: `${b[0]}/${b[1]}`, color: '#7fd1c7' }), 'Compare how much of each bar is coloured.');
      const va = a[0] / a[1], vb = b[0] / b[1];
      push(F.fracBar(a[0], a[1], { label: `${a[0]}/${a[1]}` }) + F.fracBar(b[0], b[1], { label: `${b[0]}/${b[1]}`, color: '#7fd1c7' }), va === vb ? 'They cover the same amount: they are equal.' : `${va > vb ? `${a[0]}/${a[1]}` : `${b[0]}/${b[1]}`} covers more, so it is bigger.`);
      break;
    }
    case 'fracAdd': {
      const { x, y, d, sub } = spec;
      push(F.fracBar(x, d), `Start with ${x}/${d}.`);
      if (sub) { push(F.fracBar(x, d, { hl: [...Array(y).keys()].map((i) => x - 1 - i) }), `Take away ${y} parts (outlined).`); push(F.fracBar(x - y, d), `${x - y} parts are left: ${x - y}/${d}. The bottom number stays ${d}.`); }
      else { push(F.fracBar(x + y, d, { hl: [...Array(y).keys()].map((i) => x + i) }), `Add ${y} more parts (outlined).`); push(F.fracBar(x + y, d), `${x + y} parts out of ${d}: ${x + y}/${d}. The bottom number stays ${d}.`); }
      break;
    }
    case 'mixed': {
      const { w, n, d } = spec; let fig = '';
      for (let i = 0; i < w; i++) { fig += F.fracBar(d, d); push(fig, `Whole ${i + 1}: ${d} parts. Parts so far: ${(i + 1) * d}`); }
      fig += F.fracBar(n, d); push(fig, `Then ${n} more part${n > 1 ? 's' : ''}: ${w} × ${d} + ${n} = ${w * d + n} parts. So ${w} ${n}/${d} = ${w * d + n}/${d}.`);
      break;
    }
    case 'ofSet': {
      const { t, d, n } = spec, g = t / d;
      push(F.dots(t, { perRow: g }), `Put the ${t} things into ${d} equal rows: ${g} in each row.`);
      for (let i = 1; i <= n; i++) push(F.dots(t, { perRow: g, shaded: i * g }), `${i} row${i > 1 ? 's' : ''} = ${i * g}`);
      push(F.dots(t, { perRow: g, shaded: n * g }), `${n}/${d} of ${t} = ${n} rows of ${g} = ${n * g}.`);
      break;
    }
    case 'share': {
      const { total, groups } = spec, each = Math.floor(total / groups), rem = total - each * groups;
      push(F.dots(total, { perRow: groups }), `Give one to each of the ${groups} in turn, row by row.`);
      for (let i = 1; i <= each; i++) if (i === 1 || i === each || each <= 6) push(F.dots(total, { perRow: groups, shaded: i * groups }), `Round ${i}: each has ${i}. Given out ${i * groups}.`);
      push(F.dots(total, { perRow: groups, shaded: each * groups }), rem ? `Each gets ${each}. ${rem} left over: that is the remainder.` : `Each gets ${each}, nothing left over.`);
      break;
    }
    case 'array': {
      const { r, c } = spec;
      push(F.array(r, c, 0), `${r} rows of ${c}. Count row by row.`);
      for (let i = 1; i <= r; i++) push(F.array(r, c, i), `${i} row${i > 1 ? 's' : ''}: ${i} × ${c} = ${i * c}`);
      if (spec.split) push(F.array(r, c, r), `The same idea works for bigger numbers: (${spec.split[0]} × ${r}) + (${spec.split[1]} × ${r}).`);
      break;
    }
    case 'column': {
      const { a, b, op } = spec, len = Math.max(String(a).length, String(b).length);
      const ans = op === '+' ? a + b : a - b;
      const da = String(a).split('').reverse().map(Number), db = String(b).split('').reverse().map(Number);
      const carries = []; let c = 0; const caps = [];
      const names = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];
      for (let i = 0; i < len; i++) {
        const x = (da[i] || 0), y = (db[i] || 0);
        if (op === '+') { const s = x + y + c; caps.push(`${names[i]}: ${x} + ${y}${c ? ' + 1 carried' : ''} = ${s}${s >= 10 ? `. Write ${s % 10}, carry 1 to the ${names[i + 1]}.` : '.'}`); carries[i + 1] = s >= 10 ? 1 : 0; c = s >= 10 ? 1 : 0; }
        else { const top = x - c; caps.push(top < y ? `${names[i]}: ${top} is smaller than ${y}. Take 1 from the ${names[i + 1]}: ${top + 10} − ${y} = ${top + 10 - y}.` : `${names[i]}: ${top} − ${y} = ${top - y}.`); carries[i + 1] = top < y ? 1 : 0; c = top < y ? 1 : 0; }
      }
      push(F.column(a, b, op, 0, { carries, ans }), 'Line up the digits by place. Start from the ones.');
      caps.forEach((cp, i) => push(F.column(a, b, op, i + 1, { carries, ans }), cp.charAt(0).toUpperCase() + cp.slice(1)));
      if (String(ans).length > len) push(F.column(a, b, op, String(ans).length, { carries, ans }), 'Write the last carried 1 at the front.');
      push(F.column(a, b, op, String(ans).length, { carries, ans }), `Answer: ${ans}.`);
      break;
    }
    case 'place': {
      const { n } = spec, d = String(n).padStart(4, '0');
      push(F.blocks(n), `${n} in blocks.`);
      ['thousands', 'hundreds', 'tens', 'ones'].forEach((nm, p) => push(F.blocks(n, p), `${d[p]} ${nm} = ${Number(d[p]) * 10 ** (3 - p)}`));
      if (spec.hl !== undefined) push(F.blocks(n, spec.hl), `The digit you were asked about is in the ${['thousands', 'hundreds', 'tens', 'ones'][spec.hl]} place.`);
      break;
    }
    case 'numline': {
      const { from, step, count } = spec;
      push(F.numLine(from, step, count, { upto: 0 }), `Start at ${from}.`);
      for (let i = 1; i <= count; i++) push(F.numLine(from, step, count, { upto: i, ask: i < count }), `Jump ${step > 0 ? '+' : ''}${step}: ${from + i * step}`);
      break;
    }
    case 'ruler': {
      const { start, len } = spec;
      push(F.ruler(start, len), start ? `The pencil starts at ${start}, not at 0.` : 'The pencil starts at 0.');
      for (let i = 1; i <= len; i++) push(F.ruler(start, len, { upto: i }), `${i} cm`);
      push(F.ruler(start, len, { upto: len }), start ? `Count the spaces: ${len} cm. (End mark ${start + len} − start mark ${start} = ${len}.)` : `It ends at ${len}: ${len} cm.`);
      break;
    }
    case 'perim': {
      const { l, b, unit } = spec; let run = 0;
      push(F.rectSides(l, b, unit), 'Walk all the way round the rectangle.');
      [l, b, l, b].forEach((s, i) => { run += s; push(F.rectSides(l, b, unit, i), `Side ${i + 1}: ${s}. Total so far: ${run} ${unit}`); });
      break;
    }
    case 'clockRead': {
      const { h, m } = spec;
      push(F.clock(h, m, { hl: 'h' }), `The short hand points to the hour: ${h}${m ? ` (it has moved a little past ${h})` : ''}.`);
      for (let k = 5; k <= m; k += 5) push(F.clock(h, m, { hl: 'm', trail: { m0: 0, m1: k } }), `Count in fives from 12: ${k}`);
      push(F.clock(h, m, { trail: m ? { m0: 0, m1: m } : null }), `The time is ${h}:${String(m).padStart(2, '0')}${spec.s !== undefined && spec.s !== null ? ` and ${spec.s} seconds (the thin red hand)` : ''}.`);
      break;
    }
    case 'elapsed': {
      const { h, m, add } = spec;
      push(F.clock(h, m), `Start at ${h}:${String(m).padStart(2, '0')}.`);
      for (let k = 5; k <= add; k += (add > 30 ? 10 : 5)) { const t = h * 60 + m + k; push(F.clock(Math.floor(t / 60), t % 60, { trail: { m0: m, m1: m + k } }), `${k} minutes`); }
      const t = h * 60 + m + add; push(F.clock(Math.floor(t / 60), t % 60, { trail: { m0: m, m1: m + add } }), `${add} minutes later it is ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}.`);
      break;
    }
    case 'picto': {
      const { rows, per, i } = spec;
      push(F.pictograph(rows, per, '★', i, 0), `Find the row for ${rows[i][0]}.`);
      for (let k = 1; k <= rows[i][1]; k++) push(F.pictograph(rows, per, '★', i, k), `${k} star${k > 1 ? 's' : ''} = ${k * per}`);
      break;
    }
    case 'imoTri': {
      const { k, hz } = spec, parts = k + 1, lines = hz + 1, per = (parts * (parts + 1)) / 2;
      let total = 0;
      push(F.triLines(k, hz), `Every triangle has its top at the top corner. Its base lies on one of the ${lines} flat line${lines > 1 ? 's' : ''}${hz ? ' (the bottom one and the lines across)' : ''}.`);
      // the bottom line in detail: same-size triangles that do not overlap light up together
      for (let w = 1; w <= parts; w++) {
        const n = parts - w + 1;
        for (let r = 0; r < Math.min(w, n); r++) {
          const set = []; for (let s0 = r; s0 + w <= parts; s0 += w) set.push([lines, s0, s0 + w]);
          total += set.length;
          push(F.triLines(k, hz, set), `${hz ? 'Bottom line: ' : ''}triangles ${w === parts ? 'as wide as the whole base' : `${w} part${w > 1 ? 's' : ''} wide`}: ${set.length} here. Total so far: ${total}`, w === 1 && r === 0);
        }
      }
      push(F.triLines(k, hz), `${hz ? 'On the bottom line' : 'Altogether'}: 1 + 2 + … + ${parts} = ${per} triangles.`, true);
      for (let L = hz; L >= 1; L--) {
        const smalls = []; for (let s0 = 0; s0 < parts; s0++) smalls.push([L, s0, s0 + 1]);
        total += per;
        push(F.triLines(k, hz, smalls), `The line across number ${hz - L + 1} is cut into the same ${parts} parts, so it also has ${per} triangles. Total so far: ${total}`, L === hz);
      }
      if (hz) push(F.triLines(k, hz), `Altogether: ${lines} × ${per} = ${total} triangles.`);
      break;
    }
    case 'imoShaded': {
      const { cells, cols, rows } = spec, d = cells.length, n = cells.filter(Boolean).length;
      push(F.cellGrid(cells, cols, rows), 'First count all the equal parts.');
      const all = {}; cells.forEach((_, i) => (all[i] = i + 1));
      push(F.cellGrid(cells, cols, rows, { outline: cells.map((_, i) => i), labels: all }), `There are ${d} equal parts: the bottom number is ${d}.`, true);
      const lab = {}; let c = 0; const sh = [];
      cells.forEach((on, i) => { if (on) { c++; lab[i] = c; sh.push(i); push(F.cellGrid(cells, cols, rows, { outline: [...sh], labels: { ...lab } }), c === n ? `Shaded parts: ${n}` : `Shaded part ${c}`, c === n); } });
      push(F.cellGrid(cells, cols, rows, { outline: sh, labels: lab }), `${n} shaded out of ${d} equal parts: ${n}/${d}.`);
      break;
    }
    default: break;
  }
  return out;
}

export const animTotal = (spec) => sum(frames(spec).map(() => 1));
