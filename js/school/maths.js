// School maths question templates. Each call builds a new question with fresh numbers.
// A question carries: type (num | mcq | steps), prompt, an optional drawing, the answer,
// a check step (inverse sum she works out, or a re-read), and an animation spec that
// shows the method step by step when she gets it wrong (Prasad, 26 Dec 2026).
import * as F from './figs.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const fr = (n, d) => `${n}/${d}`;
function mcq(R, ans, wrong, extra = {}) {
  const w = R.shuffle([...new Set(wrong.map(String).filter((x) => x !== String(ans)))]).slice(0, 3);
  const opts = R.shuffle([String(ans), ...w]);
  return { type: 'mcq', opts, ans: opts.indexOf(String(ans)), ...extra };
}
const near = (R, n, spread = 10) => [n + spread, n - spread, n + 1, n - 1, n + 2 * spread].filter((x) => x >= 0 && x !== n);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const NAMES = ['Asha', 'Kabir', 'Meera', 'Rohan', 'Isha', 'Dev', 'Tara', 'Neel', 'Pari', 'Arjun'];
const hm = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
const reread = { kind: 'reread' };

export const GENS = {
  /* ------------------------------------------------ addition, subtraction --- */
  addReg(R, lvl) {
    const big = lvl >= 3 ? 1000 : 100;
    let a, b; do { a = R.int(big, big * 9 - 1); b = R.int(big / 10 * 2, big * 4); } while (a + b > big * 10 - 1 || (a % 10) + (b % 10) < 10);
    const s = a + b;
    return { key: `${a}+${b}`, type: 'num', fmt: 'int', prompt: `Add: ${a} + ${b} = ?`, ans: s,
      check: { kind: 'inverse', ask: (x) => `Check by taking away: ${x} − ${b} = ?`, target: a, explain: `If your answer is right, taking ${b} away gives back ${a}.` },
      anim: { kind: 'column', a, b, op: '+' }, explain: `Add the ones first, carry when the total is 10 or more, then the tens, then the hundreds. ${a} + ${b} = ${s}.` };
  },
  subReg(R, lvl) {
    const big = lvl >= 3 ? 1000 : 100;
    let a, b; do { a = R.int(big * 2, big * 10 - 1); b = R.int(big / 10 * 2, a - 10); } while ((a % 10) >= (b % 10));
    const d = a - b;
    return { key: `${a}-${b}`, type: 'num', fmt: 'int', prompt: `Subtract: ${a} − ${b} = ?`, ans: d,
      check: { kind: 'inverse', ask: (x) => `Check by adding: ${x} + ${b} = ?`, target: a, explain: `If your answer is right, adding ${b} back gives ${a}.` },
      anim: { kind: 'column', a, b, op: '-' }, explain: `Start with the ones. When the top digit is smaller, take 1 ten from the next place (it becomes 10 ones). ${a} − ${b} = ${d}.` };
  },
  add4(R, lvl) { return GENS.addReg(R, 3); },
  sub4(R, lvl) { return GENS.subReg(R, 3); },
  wordTwoStep(R) {
    const n = R.pick(NAMES), had = R.int(300, 900), x = R.int(40, 150), y = R.int(40, 150);
    const thing = R.pick(['stickers', 'marbles', 'beads', 'stamps', 'cards']);
    return { key: `w2:${had}:${x}:${y}`, type: 'steps', fmt: 'int',
      prompt: `${n} had ${had} ${thing}. ${n} gave ${x} to a friend and ${y} to a cousin. How many ${thing} are left?`,
      steps: [{ label: `Step 1: ${thing} given away = ${x} + ${y} =`, ans: x + y }, { label: `Step 2: ${thing} left = ${had} − (step 1) =`, ans: had - x - y }],
      ans: had - x - y, check: { kind: 'inverse', ask: (v) => `Check: ${v} + ${x + y} = ?`, target: had, explain: `What is left plus what was given away must make ${had}.` },
      anim: { kind: 'column', a: had, b: x + y, op: '-' }, explain: `First find all that was given away (${x} + ${y} = ${x + y}), then take it from ${had}: ${had} − ${x + y} = ${had - x - y}. Writing both steps earns both marks.` };
  },
  money(R) {
    const cost = R.int(12, 95) * 5 + R.int(0, 4), paid = cost < 200 ? 200 : 500;
    return { key: `money:${cost}`, type: 'num', fmt: 'int', unit: 'Rs', prompt: `A book costs Rs ${cost}. You pay with Rs ${paid}. How much money do you get back?`, ans: paid - cost,
      check: { kind: 'inverse', ask: (x) => `Check: ${cost} + ${x} = ?`, target: paid, explain: `The cost plus the change must make what you paid.` },
      anim: { kind: 'column', a: paid, b: cost, op: '-' }, explain: `Change = money paid − cost = ${paid} − ${cost} = ${paid - cost}.` };
  },
  /* ---------------------------------------------- multiplication, division --- */
  mulSplit(R, lvl) {
    const a = lvl >= 3 ? R.int(112, 389) : R.int(13, 89), b = R.int(3, 9);
    const t = a - (a % 10), o = a % 10;
    return { key: `${a}x${b}`, type: 'steps', fmt: 'int', prompt: `Multiply ${a} × ${b} by breaking ${a} into ${t} and ${o}.`,
      steps: [{ label: `${t} × ${b} =`, ans: t * b }, { label: `${o} × ${b} =`, ans: o * b }, { label: `Add the two parts: ${a} × ${b} =`, ans: a * b }],
      ans: a * b, check: reread, anim: { kind: 'array', r: b, c: Math.min(a, 12), split: [t, o] },
      explain: `${a} × ${b} = (${t} × ${b}) + (${o} × ${b}) = ${t * b} + ${o * b} = ${a * b}.` };
  },
  mulTens(R) {
    const a = R.int(11, 99), m = R.pick([10, 20, 30, 100]);
    return { key: `${a}x${m}`, type: 'num', fmt: 'int', prompt: `${a} × ${m} = ?`, ans: a * m, check: reread,
      explain: m === 100 ? `Times 100: write two zeros after the number. ${a} × 100 = ${a * 100}.` : m === 10 ? `Times 10: write a zero after the number. ${a} × 10 = ${a * 10}.` : `${a} × ${m} = ${a} × ${m / 10} × 10 = ${a * m / 10} × 10 = ${a * m}.` };
  },
  arrayCount(R) {
    const r = R.int(3, 7), c = R.int(4, 9);
    return { key: `arr:${r}x${c}`, type: 'num', fmt: 'int', prompt: `How many dots are there? Count by rows.`, fig: F.array(r, c, 0), ans: r * c,
      check: { kind: 'inverse', ask: (x) => `Check: share your ${x} dots into ${r} equal rows. How many in each row?`, target: c, explain: `Each row must have ${c} dots.` },
      anim: { kind: 'array', r, c }, explain: `${r} rows of ${c} dots: ${r} × ${c} = ${r * c}.` };
  },
  divRem(R, lvl) {
    const b = R.int(3, 9), q = lvl >= 2 ? R.int(12, 45) : R.int(4, 12), r = R.int(0, b - 1), a = b * q + r;
    return { key: `${a}/${b}`, type: 'steps', fmt: 'int', prompt: `Divide ${a} by ${b}. Write the quotient and the remainder.`,
      steps: [{ label: 'Quotient =', ans: q }, { label: 'Remainder =', ans: r }], ans: q,
      check: { kind: 'inverse', ask: (x, all) => `Check: ${all[0] || '?'} × ${b} + ${all[1] || 0} = ?`, target: a, explain: `Quotient × divisor + remainder must give ${a}.` },
      anim: { kind: 'share', total: Math.min(a, 60), groups: b }, explain: `${b} × ${q} = ${b * q}, and ${a} − ${b * q} = ${r} is left over. So quotient ${q}, remainder ${r}. The remainder is always smaller than ${b}.` };
  },
  equalShare(R) {
    const g = R.int(3, 6), each = R.int(3, 8), t = g * each, thing = R.pick(['laddoos', 'pencils', 'apples', 'balloons']);
    return { key: `share:${t}:${g}`, type: 'num', fmt: 'int', prompt: `${t} ${thing} are shared equally among ${g} children. How many does each child get?`, ans: each,
      check: { kind: 'inverse', ask: (x) => `Check: ${x} × ${g} = ?`, target: t, explain: `Each child's share times ${g} children must make ${t}.` },
      anim: { kind: 'share', total: t, groups: g }, explain: `${t} ÷ ${g} = ${each}, because ${g} × ${each} = ${t}.` };
  },
  multiples(R) {
    const n = R.int(3, 9), k = R.int(4, 12), m = n * k;
    return { key: `mult:${n}:${m}`, ...mcq(R, m, [m + 1, m - 1, m + 2, m + n - 1].filter((x) => x % n)), prompt: `Which of these is a multiple of ${n}?`, check: reread, anim: { kind: 'numline', from: 0, step: n, count: Math.min(k, 8) }, explain: `Multiples of ${n} are in the ${n} times table: ${n}, ${2 * n}, ${3 * n} … ${m} = ${n} × ${k}.` };
  },
  evenOdd(R) {
    const odd = R() < 0.5; const nums = []; while (nums.length < 3) { const x = R.int(11, 499) * 2; if (!nums.includes(x)) nums.push(x); }
    const ans = R.int(10, 499) * 2 + 1;
    const set = odd ? { ans, wrong: nums } : { ans: nums[0], wrong: [ans, ans + 2, ans + 4] };
    return { key: `eo:${set.ans}`, ...mcq(R, set.ans, set.wrong), prompt: `Which number is ${odd ? 'odd' : 'even'}?`, check: reread, explain: `Look at the ones digit. Even numbers end in 0, 2, 4, 6 or 8. Odd numbers end in 1, 3, 5, 7 or 9.` };
  },
  /* ---------------------------------------------------------- numbers --- */
  placeValue(R) {
    const n = R.int(1000, 9999), p = R.int(0, 3), d = String(n)[p], val = Number(d) * 10 ** (3 - p);
    if (d === '0') return GENS.placeValue(R);
    return { key: `pv:${n}:${p}`, ...mcq(R, val, [Number(d), Number(d) * 10 ** ((4 - p) % 4), Number(d) * 10 ** (Math.max(0, 2 - p))]), prompt: `What is the place value of ${d} in ${n}?`, check: reread, anim: { kind: 'place', n, hl: p },
      explain: `${d} is in the ${['thousands', 'hundreds', 'tens', 'ones'][p]} place, so its value is ${val}.` };
  },
  expanded(R) {
    const n = R.int(1001, 9999), parts = String(n).split('').map((c, i) => Number(c) * 10 ** (3 - i)).filter(Boolean);
    return { key: `ex:${n}`, type: 'num', fmt: 'int', prompt: `Write the number: ${parts.join(' + ')} = ?`, ans: n, check: reread, anim: { kind: 'place', n }, explain: `Put each part in its place: ${parts.join(' + ')} = ${n}.` };
  },
  compareOrder(R) {
    const base = R.int(1, 9) * 1000; const nums = new Set(); while (nums.size < 4) nums.add(base + R.int(0, 999));
    const arr = [...nums], big = R() < 0.5, ans = big ? Math.max(...arr) : Math.min(...arr);
    return { key: `cmp:${arr.sort().join(',')}:${big}`, ...mcq(R, ans, arr), prompt: `Which is the ${big ? 'largest' : 'smallest'} number?`, check: reread, explain: `All have ${base / 1000} thousands, so compare the hundreds, then the tens, then the ones.` };
  },
  makeNumber(R) {
    const ds = R.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4), big = R() < 0.5;
    const s = ds.slice().sort((a, b) => (big ? b - a : a - b)).join('');
    return { key: `mk:${ds.join('')}:${big}`, type: 'num', fmt: 'int', prompt: `Use each digit once: ${ds.join(', ')}. Make the ${big ? 'largest' : 'smallest'} 4-digit number.`, ans: Number(s), check: reread, explain: `For the ${big ? 'largest' : 'smallest'} number put the ${big ? 'biggest' : 'smallest'} digit in the thousands place, then the next, and so on: ${s}.` };
  },
  skipCount(R) {
    const step = R.pick([2, 5, 10, 25, 50, 100]) * (R() < 0.25 ? -1 : 1), from = step > 0 ? R.int(1, 40) * 5 : R.int(60, 200) * 5;
    const seq = [0, 1, 2, 3].map((i) => from + i * step);
    return { key: `sk:${from}:${step}`, type: 'num', fmt: 'int', prompt: `What comes next? ${seq.join(', ')}, ?`, ans: from + 4 * step, check: reread, anim: { kind: 'numline', from, step, count: 4 }, explain: `Each number is ${Math.abs(step)} ${step > 0 ? 'more' : 'less'} than the one before.` };
  },
  /* ------------------------------------------------------- measurement --- */
  rulerRead(R, lvl) {
    const len = R.int(3, 9), start = lvl >= 2 ? R.int(1, 4) : 0;
    return { key: `ruler:${start}:${len}`, type: 'num', fmt: 'int', unit: 'cm', prompt: start ? `How long is the pencil? (It does not start at 0.)` : `How long is the pencil?`, fig: F.ruler(start, len), ans: len,
      check: start ? { kind: 'inverse', ask: (x) => `Check: the pencil starts at ${start}. ${start} + ${x} = ?`, target: start + len, explain: `Start mark + length must reach the end mark, ${start + len}.` } : reread,
      anim: { kind: 'ruler', start, len }, explain: start ? `Count the centimetre spaces from ${start} to ${start + len}: ${start + len} − ${start} = ${len} cm. Do not read only the end mark.` : `The pencil starts at 0 and ends at ${len}, so it is ${len} cm long.` };
  },
  lengthConv(R) {
    const m = R.int(1, 9), cm = R.int(5, 95), toCm = R() < 0.6;
    if (toCm) return { key: `m2cm:${m}:${cm}`, type: 'num', fmt: 'int', unit: 'cm', prompt: `${m} m ${cm} cm = ? cm`, ans: m * 100 + cm, check: reread, explain: `1 m = 100 cm, so ${m} m = ${m * 100} cm. ${m * 100} + ${cm} = ${m * 100 + cm} cm.` };
    const t = m * 100 + cm;
    return { key: `cm2m:${t}`, type: 'steps', fmt: 'int', prompt: `Write ${t} cm in metres and centimetres.`, steps: [{ label: 'metres =', ans: m }, { label: 'centimetres =', ans: cm }], ans: m, check: reread, explain: `Every 100 cm make 1 m. ${t} cm = ${m} m ${cm} cm.` };
  },
  weightConv(R) {
    const kind = R.pick(['kg', 'half', 'quarter', 'l']);
    if (kind === 'kg') { const k = R.int(1, 8), g = R.int(1, 9) * 100 + R.pick([0, 50]); return { key: `kg:${k}:${g}`, type: 'num', fmt: 'int', unit: 'g', prompt: `${k} kg ${g} g = ? g`, ans: k * 1000 + g, check: reread, explain: `1 kg = 1000 g, so ${k} kg = ${k * 1000} g. Add ${g} g: ${k * 1000 + g} g.` }; }
    if (kind === 'half') return { key: 'halfkg', ...mcq(R, '500 g', ['250 g', '100 g', '50 g']), prompt: 'Half a kilogram is how many grams?', check: reread, explain: '1 kg = 1000 g. Half of 1000 is 500, so half a kilogram is 500 g.' };
    if (kind === 'quarter') return { key: 'qkg', ...mcq(R, '250 g', ['500 g', '400 g', '25 g']), prompt: 'A quarter of a kilogram is how many grams?', check: reread, explain: '1000 g shared into 4 equal parts gives 250 g each.' };
    const l = R.int(1, 6), ml = R.int(1, 9) * 100;
    return { key: `l:${l}:${ml}`, type: 'num', fmt: 'int', unit: 'ml', prompt: `${l} l ${ml} ml = ? ml`, ans: l * 1000 + ml, check: reread, explain: `1 l = 1000 ml, so ${l} l = ${l * 1000} ml. Add ${ml} ml: ${l * 1000 + ml} ml.` };
  },
  perimeter(R) {
    const l = R.int(5, 20), b = R.int(2, l - 1), unit = R.pick(['cm', 'm']);
    return { key: `per:${l}:${b}`, type: 'steps', fmt: 'int', prompt: `Find the perimeter of the rectangle (the distance all the way round).`, fig: F.rectSides(l, b, unit),
      steps: [{ label: `${l} + ${b} =`, ans: l + b }, { label: `Two times that (both pairs of sides) =`, ans: 2 * (l + b) }], ans: 2 * (l + b), unit,
      check: { kind: 'inverse', ask: () => `Check: add all four sides: ${l} + ${b} + ${l} + ${b} = ?`, target: 2 * (l + b), explain: 'Adding the four sides one by one must give the same total.' },
      anim: { kind: 'perim', l, b, unit }, explain: `Walk round the rectangle: ${l} + ${b} + ${l} + ${b} = ${2 * (l + b)} ${unit}.` };
  },
  /* --------------------------------------------------------------- time --- */
  clockRead(R, lvl) {
    const h = R.int(1, 12), m = lvl >= 2 ? R.int(0, 11) * 5 : R.pick([0, 15, 30, 45]);
    return { key: `clk:${h}:${m}`, type: 'num', fmt: 'time', prompt: 'What time does the clock show? Write it like 4:35.', fig: F.clock(h, m), ans: hm(h, m), check: reread,
      anim: { kind: 'clockRead', h, m }, explain: `The short hand shows the hour: ${h}. The long hand counts minutes in fives from 12: ${m / 5} jumps of 5 = ${m} minutes. Time ${hm(h, m)}.` };
  },
  elapsed(R, lvl) {
    const h = R.int(1, 9), m = R.int(0, 5) * 5 + (lvl >= 2 ? R.pick([0, 5]) : 0), add = lvl >= 2 ? R.int(4, 15) * 5 : R.pick([15, 30, 45]);
    const end = h * 60 + m + add, eh = Math.floor(end / 60), em = end % 60;
    return { key: `el:${h}:${m}:${add}`, type: 'num', fmt: 'int', unit: 'minutes', prompt: `A class starts at ${hm(h, m)} and ends at ${hm(eh, em)}. How many minutes long is it?`, ans: add,
      check: { kind: 'inverse', ask: (x) => `Check: ${hm(h, m)} + ${x} minutes = ? (write the time)`, target: hm(eh, em), fmt: 'time', explain: `Start time plus the minutes must give the end time.` },
      anim: { kind: 'elapsed', h, m, add }, explain: `Count on from ${hm(h, m)} to ${hm(eh, em)} on the clock: ${add} minutes.` };
  },
  ampm(R) {
    const h = R.int(1, 11), m = R.int(0, 11) * 5, pm = R() < 0.5;
    const t24 = `${String(pm ? h + 12 : h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return { key: `24:${h}:${m}:${pm}`, ...mcq(R, t24, [`${String(pm ? h : h + 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`, `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`, `${String((pm ? h + 12 : h) - 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`]), prompt: `Write ${hm(h, m)} ${pm ? 'p.m.' : 'a.m.'} as a 24-hour time.`, check: reread, explain: pm ? `For p.m. times add 12 to the hour: ${h} + 12 = ${h + 12}.` : `a.m. times keep the same hour (before 10, put a 0 in front).` };
  },
  calendar(R) {
    const k = R.int(0, 3);
    if (k === 0) { const mo = R.int(0, 11); return { key: `md:${mo}`, ...mcq(R, MDAYS[mo] === 28 ? '28 (29 in a leap year)' : MDAYS[mo], [30, 31, '28 (29 in a leap year)'].filter((x) => String(x) !== String(MDAYS[mo]))), prompt: `How many days are there in ${MONTHS[mo]}?`, check: reread, explain: `${MONTHS[mo]} has ${MDAYS[mo] === 28 ? '28 days, or 29 in a leap year' : MDAYS[mo] + ' days'}. Use your knuckles: months on a knuckle have 31 days.` }; }
    if (k === 1) { const y = R.pick([2016, 2020, 2024, 2028, 2032]); return { key: `leap:${y}`, ...mcq(R, y, [y + 1, y + 2, y - 1]), prompt: 'Which of these years is a leap year?', check: reread, explain: `Leap years come every 4 years: 2016, 2020, 2024, 2028 … A leap year has 366 days and 29 February.` }; }
    if (k === 2) { const w = R.int(2, 6); return { key: `wk:${w}`, type: 'num', fmt: 'int', unit: 'days', prompt: `How many days are there in ${w} weeks?`, ans: w * 7, check: reread, anim: { kind: 'array', r: w, c: 7 }, explain: `1 week = 7 days, so ${w} weeks = ${w} × 7 = ${w * 7} days.` }; }
    const d = R.int(1, 20), mo = R.int(0, 10), add = R.int(5, 14), nd = d + add, over = nd > MDAYS[mo];
    const ans = over ? `${nd - MDAYS[mo]} ${MONTHS[mo + 1]}` : `${nd} ${MONTHS[mo]}`;
    return { key: `dt:${d}:${mo}:${add}`, ...mcq(R, ans, [`${nd} ${MONTHS[mo]}`, `${nd - 30} ${MONTHS[mo + 1]}`, `${nd + 1} ${MONTHS[mo]}`, `${nd - MDAYS[mo] + 1} ${MONTHS[mo + 1]}`].filter((x) => !/^-|^0 /.test(x) && !(over && x.startsWith(nd + ' ')))), prompt: `Today is ${d} ${MONTHS[mo]}. What date will it be after ${add} days?`, check: reread, explain: over ? `${MONTHS[mo]} has ${MDAYS[mo]} days. ${d} + ${add} = ${nd}, which is ${nd - MDAYS[mo]} days into ${MONTHS[mo + 1]}.` : `${d} + ${add} = ${nd}, still in ${MONTHS[mo]}.` };
  },
  /* ---------------------------------------------------------- fractions --- */
  fracName(R) {
    const d = R.pick([3, 4, 5, 6, 8]), n = R.int(1, d - 1), circle = R() < 0.5;
    return { key: `fn:${n}/${d}:${circle}`, type: 'num', fmt: 'frac', prompt: 'What fraction is shaded? Write it like 2/5.', fig: circle ? F.fracCircle(n, d) : F.fracBar(n, d), ans: fr(n, d), equiv: false, check: reread,
      anim: { kind: 'frac', n, d, circle }, explain: `Count all the equal parts (${d}): that is the bottom number. Count the shaded parts (${n}): that is the top number. ${fr(n, d)}.` };
  },
  fracOfSet(R) {
    const d = R.pick([2, 3, 4, 5]), n = R.int(1, d - 1), g = R.int(2, 6), t = d * g;
    return { key: `fos:${n}/${d}:${t}`, type: 'steps', fmt: 'int', prompt: `Find ${fr(n, d)} of ${t}.`, fig: F.dots(t, { perRow: Math.min(t, 10) }),
      steps: [{ label: `${fr(1, d)} of ${t} = ${t} ÷ ${d} =`, ans: g }, { label: `${fr(n, d)} of ${t} = (step 1) × ${n} =`, ans: g * n }], ans: g * n,
      check: { kind: 'inverse', ask: (x) => `Check: ${x} ÷ ${n} × ${d} = ?`, target: t, explain: `Going back from your answer must give the whole group, ${t}.` },
      anim: { kind: 'ofSet', t, d, n }, explain: `Make ${d} equal groups of ${g}. ${n} of those groups = ${n} × ${g} = ${n * g}.` };
  },
  fracCompare(R) {
    const like = R() < 0.6;
    if (like) { const d = R.pick([5, 6, 7, 8, 9, 10]); let a = R.int(1, d - 1), b; do { b = R.int(1, d - 1); } while (b === a);
      const big = R() < 0.5, ans = big ? Math.max(a, b) : Math.min(a, b);
      return { key: `fcl:${a}:${b}:${d}:${big}`, ...mcq(R, fr(ans, d), [fr(a, d), fr(b, d)]), prompt: `Which is ${big ? 'bigger' : 'smaller'}: ${fr(a, d)} or ${fr(b, d)}?`, check: reread, anim: { kind: 'fracCmp', a: [a, d], b: [b, d] }, explain: `The parts are the same size (${d} parts each), so the fraction with more parts is bigger.` }; }
    let x = R.pick([2, 3, 4, 5, 6, 8]), y; do { y = R.pick([2, 3, 4, 5, 6, 8, 10]); } while (y === x);
    const ans = fr(1, Math.min(x, y));
    return { key: `fcu:${x}:${y}`, ...mcq(R, ans, [fr(1, x), fr(1, y)]), prompt: `Which is bigger: ${fr(1, x)} or ${fr(1, y)}?`, check: reread, anim: { kind: 'fracCmp', a: [1, x], b: [1, y] }, explain: `When a whole is cut into more parts, each part is smaller. So ${ans} is bigger.` };
  },
  fracType(R) {
    const k = R.int(0, 2), d = R.int(3, 9);
    const f = k === 0 ? fr(R.int(1, d - 1), d) : k === 1 ? fr(d + R.int(1, d), d) : `${R.int(1, 4)} ${R.int(1, d - 1)}/${d}`;
    return { key: `ft:${f}`, ...mcq(R, ['proper', 'improper', 'mixed'][k], ['proper', 'improper', 'mixed', 'unit']), prompt: `What kind of fraction is ${f}?`, check: reread, explain: `Proper: top smaller than bottom. Improper: top equal to or bigger than bottom. Mixed: a whole number and a fraction together.` };
  },
  fracAddLike(R) {
    const d = R.pick([5, 6, 7, 8, 9, 10, 12]), a = R.int(1, d - 2), b = R.int(1, d - a - 1), sub = R() < 0.4;
    const [x, y] = sub ? [a + b, b] : [a, b], res = sub ? a : a + b;
    return { key: `fa:${x}${sub ? '-' : '+'}${y}/${d}`, type: 'num', fmt: 'frac', equiv: true, prompt: `${fr(x, d)} ${sub ? '−' : '+'} ${fr(y, d)} = ?`, ans: fr(res, d),
      check: { kind: 'inverse', ask: (v) => sub ? `Check: ${v} + ${fr(y, d)} = ?` : `Check: ${v} − ${fr(y, d)} = ?`, target: fr(x, d), fmt: 'frac', explain: `Going back must give ${fr(x, d)}.` },
      anim: { kind: 'fracAdd', x, y, d, sub }, explain: `The bottom number stays ${d}. ${sub ? 'Take away' : 'Add'} the top numbers: ${x} ${sub ? '−' : '+'} ${y} = ${res}. Answer ${fr(res, d)}.` };
  },
  mixedConv(R) {
    const d = R.pick([2, 3, 4, 5, 6, 8]), w = R.int(1, 4), n = R.int(1, d - 1), imp = w * d + n, toImp = R() < 0.5;
    if (toImp) return { key: `m2i:${w}:${n}/${d}`, type: 'steps', fmt: 'int', prompt: `Change ${w} ${fr(n, d)} into an improper fraction.`, steps: [{ label: `${w} × ${d} =`, ans: w * d }, { label: `add ${n}: top number =`, ans: imp }], ans: imp,
      check: { kind: 'inverse', ask: (x) => `Check: ${x} ÷ ${d} = ? (whole number part)`, target: w, explain: `Dividing back must give ${w} wholes.` }, anim: { kind: 'mixed', w, n, d }, explain: `Each whole has ${d} parts: ${w} × ${d} = ${w * d}, plus ${n} = ${imp}. Answer ${fr(imp, d)}.` };
    return { key: `i2m:${imp}/${d}`, type: 'steps', fmt: 'int', prompt: `Change ${fr(imp, d)} into a mixed number.`, steps: [{ label: `wholes: ${imp} ÷ ${d} =`, ans: w }, { label: 'parts left over (top number) =', ans: n }], ans: w,
      check: { kind: 'inverse', ask: (x, all) => `Check: ${all[0] || '?'} × ${d} + ${all[1] || '?'} = ?`, target: imp, explain: `Going back must give the top number ${imp}.` }, anim: { kind: 'mixed', w, n, d }, explain: `${imp} ÷ ${d} = ${w} remainder ${n}, so ${fr(imp, d)} = ${w} ${fr(n, d)}.` };
  },
  equivFrac(R) {
    const d = R.pick([2, 3, 4, 5]), n = R.int(1, d - 1), k = R.int(2, 4);
    return { key: `eq:${n}/${d}:${k}`, type: 'num', fmt: 'int', prompt: `${fr(n, d)} = ?/${d * k}. What is the top number?`, ans: n * k, check: reread, anim: { kind: 'fracCmp', a: [n, d], b: [n * k, d * k] }, explain: `The bottom was multiplied by ${k} (${d} × ${k} = ${d * k}), so multiply the top by ${k} too: ${n} × ${k} = ${n * k}.` };
  },
  /* -------------------------------------------------------------- shapes --- */
  countTri(R, lvl) {
    const k = lvl >= 2 ? R.int(3, 5) : R.int(2, 3), ans = (k * (k + 1)) / 2;
    return { key: `tri:${k}`, type: 'num', fmt: 'int', prompt: 'How many triangles are there in this shape? Count the big ones too.', fig: F.triFan(k), ans,
      check: { kind: 'reread', explain: 'Did you count the triangles made of 2 or more small parts, and the whole big one?' }, anim: { kind: 'countTri', k },
      explain: `Small triangles: ${k}. Made of 2 parts: ${k - 1}. ${k > 2 ? `Made of 3 parts: ${k - 2}. ` : ''}${k > 3 ? 'And so on, up to the whole big one. ' : ''}Total ${ans}.` };
  },
  countSq(R, lvl) {
    const n = lvl >= 2 ? 3 : 2; let ans = 0; for (let s = 1; s <= n; s++) ans += (n - s + 1) ** 2;
    return { key: `sq:${n}`, type: 'num', fmt: 'int', prompt: 'How many squares are there in this grid? Count the bigger squares too.', fig: F.sqGrid(n), ans,
      check: { kind: 'reread', explain: 'Did you count the bigger squares made of 4 small squares, and the whole grid?' }, anim: { kind: 'countSq', n },
      explain: `${n * n} small squares${n === 3 ? ', 4 squares of 2 by 2,' : ','} and 1 big square. Total ${ans}.` };
  },
  solids(R) {
    const S = [['cube', 6, 12, 8], ['cuboid', 6, 12, 8], ['triangular prism', 5, 9, 6], ['square pyramid', 5, 8, 5], ['triangular pyramid', 4, 6, 4]];
    const [nm, f, e, v] = R.pick(S), w = R.int(0, 2), what = ['faces', 'edges', 'corners'][w], ans = [f, e, v][w];
    return { key: `sol:${nm}:${w}`, type: 'num', fmt: 'int', prompt: `How many ${what} does a ${nm} have?`, ans, check: reread, explain: `A ${nm} has ${f} faces, ${e} edges and ${v} corners.` };
  },
  angleType(R) {
    const k = R.int(0, 2), deg = [R.int(25, 70), 90, R.int(110, 160)][k];
    return { key: `ang:${deg}`, ...mcq(R, ['acute', 'right', 'obtuse'][k], ['acute', 'right', 'obtuse', 'straight']), prompt: 'What kind of angle is this?', fig: F.angle(deg), check: reread, explain: 'A right angle is like the corner of a page. Smaller than that is acute. Bigger than that is obtuse.' };
  },
  symmetry(R) {
    const S = [['a square', 4], ['a rectangle', 2], ['an equilateral triangle', 3], ['the letter A', 1], ['the letter H', 2], ['the letter F', 0]];
    const [nm, n] = R.pick(S);
    return { key: `sym:${nm}`, type: 'num', fmt: 'int', prompt: `How many lines of symmetry does ${nm} have?`, ans: n, check: reread, explain: `A line of symmetry folds the shape into two matching halves. ${nm.charAt(0).toUpperCase() + nm.slice(1)} has ${n}.` };
  },
  /* ---------------------------------------------------------------- data --- */
  picto(R) {
    const per = R.pick([2, 5, 10]), labels = R.sample(['Mango', 'Apple', 'Banana', 'Grapes', 'Guava'], 4);
    const rows = labels.map((l) => [l, R.int(1, 6)]), i = R.int(0, 3);
    return { key: `pic:${per}:${rows.map((r) => r[1]).join('')}:${i}`, type: 'num', fmt: 'int', prompt: `Each ★ stands for ${per} children. How many children like ${rows[i][0]}?`, fig: F.pictograph(rows, per), ans: rows[i][1] * per,
      check: { kind: 'inverse', ask: (x) => `Check: ${x} ÷ ${per} = ? (stars in the row)`, target: rows[i][1], explain: `Your answer shared by ${per} must give the number of stars.` },
      anim: { kind: 'picto', rows, per, i }, explain: `Count the stars for ${rows[i][0]} (${rows[i][1]}) and count in ${per}s: ${rows[i][1]} × ${per} = ${rows[i][1] * per}.` };
  },
};
export { gcd };
