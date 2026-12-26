// Maths and reasoning templates. The code computes every key, so each
// generated item is correct by construction; distractors come from common errors.
import { gcd } from '../util.js';

const INK = '#1b2440';
const inr = (n) => Number(n).toLocaleString('en-IN');
const rupees = (paise) => '₹' + (paise / 100).toFixed(2);

/** Change the first number inside a label (keeps commas, decimals and units). */
function bump(label, step, spread) {
  const m = /\d[\d,]*(\.\d+)?/.exec(label);
  if (!m) return null;
  const txt = m[0], dec = m[1] ? m[1].length - 1 : 0;
  const val = Number(txt.replace(/,/g, ''));
  const unit = spread || (dec ? 1 : Math.max(1, Math.round(Math.abs(val) * 0.1)));
  const nv = val + step * unit;
  if (nv < 0) return null;
  const out = dec ? nv.toFixed(dec) : txt.includes(',') || nv >= 1000 && /,/.test(label) ? inr(nv) : String(nv);
  return label.slice(0, m.index) + out + label.slice(m.index + txt.length);
}

/** Four distinct string options with the key first in `cands`; returns {opts, ans}. */
function pack(r, key, cands, spread) {
  const set = [String(key)];
  for (const c of cands) { const s = String(c); if (!set.includes(s) && set.length < 4 && c !== null && c !== undefined && !(typeof c === 'number' && c < 0)) set.push(s); }
  let k = 1;
  while (set.length < 4 && k < 60) {
    const v = bump(String(key), (r() < 0.5 ? -1 : 1) * k, spread);
    if (v && !set.includes(v)) set.push(v);
    k++;
  }
  const opts = r.shuffle(set);
  return { opts, ans: opts.indexOf(String(key)) };
}

/* ---------------------------------------------------- number words --- */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words99(n) { return n < 20 ? ONES[n] : TENS[(n / 10) | 0] + (n % 10 ? '-' + ONES[n % 10] : ''); }
export function numberWords(n) {
  if (n === 0) return 'zero';
  const parts = [];
  const lakh = Math.floor(n / 100000), th = Math.floor((n % 100000) / 1000), hu = Math.floor((n % 1000) / 100), rest = n % 100;
  if (lakh) parts.push(words99(lakh) + ' lakh');
  if (th) parts.push(words99(th) + ' thousand');
  if (hu) parts.push(ONES[hu] + ' hundred');
  if (rest) parts.push(words99(rest));
  const s = parts.join(' ');
  return s[0].toUpperCase() + s.slice(1);
}
const PLACE = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];
function roman(n) {
  const m = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, t] of m) while (n >= v) { s += t; n -= v; }
  return s;
}
const NAMES = ['Riya', 'Aarav', 'Meera', 'Kabir', 'Anaya', 'Ishaan', 'Diya', 'Arjun', 'Sara', 'Vihaan', 'Myra', 'Reyansh'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [['January', 31], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function fmt12(mins) {
  mins = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(mins / 60), m = mins % 60;
  const ap = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
}

/* --------------------------------------------------------- templates --- */
// Each: { id, topic, cls, diff, gen(r) -> { q, opts, ans, exp, fig? } }
export const TEMPLATES = [
  {
    id: 'placevalue', topic: 'IMO.MR.numerals', cls: 4, diff: 2, gen(r) {
      const n = r.int(10000, 99999), s = String(n);
      let pos; do pos = r.int(1, 4); while (s[4 - pos] === '0');
      const d = Number(s[4 - pos]), key = d * 10 ** pos;
      const { opts, ans } = pack(r, inr(key), [inr(d), inr(d * 10 ** (pos + 1)), inr(d * 10 ** (pos - 1))]);
      return { q: `What is the place value of ${d} in ${inr(n)}? (Look at the ${d} in the ${PLACE[pos]} place.)`, opts, ans, exp: `${d} is in the ${PLACE[pos]} place, so its value is ${d} × ${inr(10 ** pos)} = ${inr(key)}. Its face value is just ${d}.` };
    },
  },
  {
    id: 'numbername', topic: 'IMO.MR.numerals', cls: 4, diff: 2, gen(r) {
      const n = r.int(1, 9) * 10000 + r.pick([0, r.int(1, 9)]) * 1000 + r.int(0, 9) * 100 + r.pick([0, r.int(1, 99)]);
      const s = String(n);
      const swapped = Number(s.slice(0, 2) + s[3] + s[2] + s[4]);
      const { opts, ans } = pack(r, inr(n), [inr(swapped), inr(Number(s.slice(0, 2) + '0' + s.slice(2, 4))), inr(Math.floor(n / 10))]);
      return { q: `Which numeral is "${numberWords(n)}"?`, opts, ans, exp: `Write each part in its place: ${numberWords(n)} = ${inr(n)}.` };
    },
  },
  {
    id: 'expanded', topic: 'IMO.MR.numbersense', cls: 3, diff: 1, gen(r) {
      const d = [r.int(1, 9), r.int(0, 9), r.int(0, 9), r.int(0, 9)];
      const n = d[0] * 1000 + d[1] * 100 + d[2] * 10 + d[3];
      const terms = d.map((x, i) => x * 10 ** (3 - i)).filter(Boolean);
      const { opts, ans } = pack(r, inr(n), [inr(d[0] * 1000 + d[2] * 100 + d[1] * 10 + d[3]), inr(n + 1000), inr(Number(String(d[0]) + String(d[1]) + String(d[3]) + String(d[2])))]);
      return { q: `${terms.map(inr).join(' + ')} = ?`, opts, ans, exp: `Add the place values: ${terms.map(inr).join(' + ')} = ${inr(n)}.` };
    },
  },
  {
    id: 'greatest', topic: 'IMO.MR.numbersense', cls: 4, diff: 2, gen(r) {
      const digits = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 5);
      const perms = new Set();
      while (perms.size < 4) perms.add(Number(r.shuffle(digits).join('')));
      const arr = [...perms];
      const want = r() < 0.5 ? 'greatest' : 'smallest';
      const key = want === 'greatest' ? Math.max(...arr) : Math.min(...arr);
      const opts = r.shuffle(arr.map(inr));
      return { q: `Which number is the ${want}?`, opts, ans: opts.indexOf(inr(key)), exp: `Compare from the left: the ten thousands digit first, then thousands, and so on. The ${want} is ${inr(key)}.` };
    },
  },
  {
    id: 'rounding', topic: 'IMO.MR.numbersense', cls: 4, diff: 2, gen(r) {
      const n = r.int(1000, 99999);
      const to = r.pick([10, 100, 1000]);
      const key = Math.round(n / to) * to;
      const down = Math.floor(n / to) * to, up = Math.ceil(n / to) * to;
      const { opts, ans } = pack(r, inr(key), [inr(key === down ? up : down), inr(Math.round(n / (to * 10)) * to * 10), inr(n - (n % to) + to * 2)]);
      return { q: `Round ${inr(n)} to the nearest ${inr(to)}.`, opts, ans, exp: `Look at the digit after the ${inr(to)}s place. If it is 5 or more, round up; otherwise round down. ${inr(n)} rounds to ${inr(key)}.` };
    },
  },
  {
    id: 'successor', topic: 'IMO.MR.numbersense', cls: 3, diff: 1, gen(r) {
      const n = r.pick([r.int(1, 9) * 10000 - 1, r.int(1000, 9999) * 10 - 1, r.int(10000, 99998)]);
      const pred = r() < 0.4;
      const key = pred ? n - 1 : n + 1;
      const { opts, ans } = pack(r, inr(key), [inr(pred ? n + 1 : n - 1), inr(pred ? n - 10 : n + 10), inr(n)]);
      return { q: `What is the ${pred ? 'predecessor' : 'successor'} of ${inr(n)}?`, opts, ans, exp: `The ${pred ? 'predecessor is 1 less' : 'successor is 1 more'}: ${inr(n)} ${pred ? '−' : '+'} 1 = ${inr(key)}.` };
    },
  },
  {
    id: 'roman', topic: 'IMO.MR.numerals', cls: 4, diff: 2, gen(r) {
      const n = r.int(4, 49);
      const toRoman = r() < 0.5;
      const near = [n + 1, n - 1, n + 10 <= 49 ? n + 10 : n - 10, n + 5 <= 49 ? n + 5 : n - 5].filter((x) => x > 0 && x <= 49);
      if (toRoman) {
        const wrongs = [roman(near[0]), roman(near[1]), roman(n).split('').reverse().join('')];
        const { opts, ans } = pack(r, roman(n), wrongs.concat(near.slice(2).map(roman)));
        return { q: `How is ${n} written in Roman numerals?`, opts, ans, exp: `${n} = ${roman(n).split('').join(' ')} = ${roman(n)}. A smaller numeral before a larger one is subtracted (IV = 4, IX = 9, XL = 40).` };
      }
      const { opts, ans } = pack(r, n, near);
      return { q: `What number is ${roman(n)}?`, opts, ans, exp: `Read from the left: X = 10, V = 5, I = 1, L = 50; a smaller numeral before a larger one is subtracted. ${roman(n)} = ${n}.` };
    },
  },
  {
    id: 'add', topic: 'IMO.MR.operations', cls: 4, diff: 2, gen(r) {
      const a = r.int(1000, 59999), b = r.int(1000, 39999), key = a + b;
      const noCarry = Number(String(a).padStart(5, '0').split('').map((d, i) => (Number(d) + Number(String(b).padStart(5, '0')[i])) % 10).join(''));
      const { opts, ans } = pack(r, inr(key), [inr(noCarry), inr(key + 100), inr(key - 10)]);
      return { q: `${inr(a)} + ${inr(b)} = ?`, opts, ans, exp: `Add column by column from the ones place, carrying when a column adds to 10 or more. ${inr(a)} + ${inr(b)} = ${inr(key)}.` };
    },
  },
  {
    id: 'subtract', topic: 'IMO.MR.operations', cls: 4, diff: 2, gen(r) {
      const a = r.int(20000, 99999), b = r.int(1000, a - 1000), key = a - b;
      const sa = String(a), sb = String(b).padStart(sa.length, '0');
      const noBorrow = Number(sa.split('').map((d, i) => Math.abs(Number(d) - Number(sb[i]))).join(''));
      const { opts, ans } = pack(r, inr(key), [inr(noBorrow), inr(key + 1000), inr(key - 100)]);
      return { q: `${inr(a)} − ${inr(b)} = ?`, opts, ans, exp: `Subtract from the ones place, borrowing 1 from the next place when the top digit is smaller. ${inr(a)} − ${inr(b)} = ${inr(key)}. Check: ${inr(key)} + ${inr(b)} = ${inr(a)}.` };
    },
  },
  {
    id: 'multiply', topic: 'IMO.MR.operations', cls: 4, diff: 3, gen(r) {
      const a = r.int(102, 999), b = r.pick([r.int(3, 9), r.int(12, 48)]), key = a * b;
      const t = Math.floor(b / 10), o = b % 10;
      const err = t ? a * o + a * t : key + a; // tens part not shifted
      const { opts, ans } = pack(r, inr(key), [inr(err), inr(key + a), inr(key - 10)]);
      return { q: `${inr(a)} × ${b} = ?`, opts, ans, exp: t ? `${inr(a)} × ${o} = ${inr(a * o)} and ${inr(a)} × ${t * 10} = ${inr(a * t * 10)}. Add: ${inr(a * o)} + ${inr(a * t * 10)} = ${inr(key)}.` : `Multiply each place by ${b} and carry: ${inr(a)} × ${b} = ${inr(key)}.` };
    },
  },
  {
    id: 'remainder', topic: 'IMO.MR.operations', cls: 4, diff: 3, gen(r) {
      const d = r.int(3, 9), q = r.int(25, 400), rem = r.int(1, d - 1), n = d * q + rem;
      const askQ = r() < 0.5;
      const key = askQ ? q : rem;
      const { opts, ans } = askQ ? pack(r, q, [q + 1, q - 1, q + 10]) : pack(r, rem, [d - rem, rem + 1, 0], 1);
      return { q: `When ${inr(n)} is divided by ${d}, what is the ${askQ ? 'quotient' : 'remainder'}?`, opts, ans, exp: `${d} × ${q} = ${inr(d * q)}, and ${inr(n)} − ${inr(d * q)} = ${rem}. So the quotient is ${q} and the remainder is ${rem}.`, key };
    },
  },
  {
    id: 'missingdigit', topic: 'IMO.MR.operations', cls: 4, diff: 3, gen(r) {
      const a = r.int(100, 799), b = r.int(100, 199), s = a + b;
      const sa = String(a), pos = r.int(0, 2), d = Number(sa[pos]);
      const shown = sa.slice(0, pos) + '_' + sa.slice(pos + 1);
      const { opts, ans } = pack(r, d, [(d + 1) % 10, (d + 9) % 10, (d + 2) % 10], 1);
      return { q: `Find the missing digit: ${shown} + ${b} = ${s}`, opts, ans, exp: `${s} − ${b} = ${a}, so the missing digit is ${d}.` };
    },
  },
  {
    id: 'factors', topic: 'IMO.MR.factors', cls: 4, diff: 2, gen(r) {
      const n = r.pick([12, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60, 63, 64, 72, 81, 84, 90, 96]);
      const f = []; for (let i = 2; i < n; i++) if (n % i === 0) f.push(i);
      const key = r.pick(f);
      const non = []; for (let i = 2; i < n; i++) if (n % i !== 0) non.push(i);
      const { opts, ans } = pack(r, key, r.sample(non.filter((x) => Math.abs(x - key) < 15), 3).concat(r.sample(non, 3)));
      return { q: `Which of these is a factor of ${n}?`, opts, ans, exp: `${n} ÷ ${key} = ${n / key} with nothing left over, so ${key} is a factor of ${n}. The other numbers leave a remainder.` };
    },
  },
  {
    id: 'multiples', topic: 'IMO.MR.factors', cls: 4, diff: 2, gen(r) {
      const a = r.int(3, 9), b = r.int(2, 6);
      const lcm = (a * b) / gcd(a, b);
      const { opts, ans } = pack(r, lcm, [a * b === lcm ? lcm + a : a * b, lcm * 2, lcm + b]);
      return { q: `What is the smallest number that is a multiple of both ${a} and ${b}?`, opts, ans, exp: `Multiples of ${a}: ${[1, 2, 3, 4, 5, 6].map((k) => a * k).join(', ')}… The first that ${b} also divides is ${lcm}.` };
    },
  },
  {
    id: 'em-multiply', topic: 'IMO.EM.operations', cls: 4, diff: 2, gen(r) {
      const buses = r.int(12, 35), seats = r.int(28, 52), key = buses * seats;
      const { opts, ans } = pack(r, inr(key), [inr(buses + seats), inr(key - seats), inr(key + buses)]);
      return { q: `A school sends ${buses} buses on a trip. Each bus carries ${seats} children. How many children go on the trip?`, opts, ans, exp: `Equal groups means multiply: ${buses} × ${seats} = ${inr(key)}.` };
    },
  },
  {
    id: 'em-share', topic: 'IMO.EM.operations', cls: 4, diff: 2, gen(r) {
      const kids = r.int(4, 9), each = r.int(12, 45), left = r.int(0, kids - 1), total = kids * each + left;
      const { opts, ans } = pack(r, each, [each + 1, total - kids, each - 1]);
      return { q: `${r.pick(NAMES)} shares ${total} stickers equally among ${kids} friends${left ? ` and keeps the ${left} left over` : ''}. How many stickers does each friend get?`, opts, ans, exp: `${total} ÷ ${kids} = ${each}${left ? ` remainder ${left}` : ''}. Each friend gets ${each}.` };
    },
  },
  {
    id: 'em-shopping', topic: 'IMO.EM.money', cls: 4, diff: 3, gen(r) {
      const n = r.int(2, 6), price = r.int(5, 60) * 100 + r.pick([0, 25, 50, 75]);
      const key = n * price;
      const item = r.pick(['notebooks', 'pencil boxes', 'storybooks', 'water bottles', 'mangoes']);
      const { opts, ans } = pack(r, rupees(key), [rupees(key - price), rupees(n * Math.floor(price / 100) * 100), rupees(key + 50)]);
      const who = r.pick(NAMES);
      return { q: `${who} buys ${n} ${item} at ${rupees(price)} each. How much does ${who} pay?`, opts, ans, exp: `${n} × ${rupees(price)} = ${rupees(key)}. Tip: work in paise (${inr(price)} × ${n} = ${inr(key)} paise), then change back to rupees.` };
    },
  },
  {
    id: 'em-change', topic: 'IMO.EM.money', cls: 4, diff: 3, gen(r) {
      const a = r.int(40, 180) * 100 + r.pick([0, 50, 25]), b = r.int(30, 150) * 100 + r.pick([0, 50, 75]);
      const note = [50000, 100000].find((x) => x > a + b + 1000) || 200000;
      const key = note - a - b;
      const { opts, ans } = pack(r, rupees(key), [rupees(note - a), rupees(key + 100), rupees(a + b)]);
      return { q: `A shopkeeper sells a toy for ${rupees(a)} and a game for ${rupees(b)}. The buyer pays with a ${rupees(note).replace('.00', '')} note. How much change should the buyer get?`, opts, ans, exp: `Total cost: ${rupees(a)} + ${rupees(b)} = ${rupees(a + b)}. Change: ${rupees(note)} − ${rupees(a + b)} = ${rupees(key)}.` };
    },
  },
  {
    id: 'paise', topic: 'IMO.MR.money', cls: 3, diff: 1, gen(r) {
      const p = r.int(1, 99) * 100 + r.int(0, 99);
      const toP = r() < 0.5;
      if (toP) { const { opts, ans } = pack(r, `${inr(p)} paise`, [`${inr(Math.floor(p / 100) * 10 + (p % 100))} paise`, `${inr(p * 10)} paise`, `${inr(p + 100)} paise`]); return { q: `${rupees(p)} = ? paise`, opts, ans, exp: `₹1 = 100 paise, so ${rupees(p)} = ${Math.floor(p / 100)} × 100 + ${p % 100} = ${inr(p)} paise.` }; }
      const { opts, ans } = pack(r, rupees(p), [rupees(p * 10), rupees(Math.round(p / 10)), rupees(p + 1000)]);
      return { q: `${inr(p)} paise = ?`, opts, ans, exp: `Divide by 100 because ₹1 = 100 paise: ${inr(p)} paise = ${rupees(p)}.` };
    },
  },
  {
    id: 'fractionof', topic: 'IMO.MR.fractions', cls: 4, diff: 2, gen(r) {
      const d = r.pick([2, 3, 4, 5, 6, 8, 10]), n = r.int(1, d - 1), whole = d * r.int(3, 15), key = (whole / d) * n;
      const { opts, ans } = pack(r, key, [whole / d, whole - key, key + n]);
      return { q: `What is ${n}/${d} of ${whole}?`, opts, ans, exp: `First find 1/${d}: ${whole} ÷ ${d} = ${whole / d}. Then ${n} parts: ${whole / d} × ${n} = ${key}.` };
    },
  },
  {
    id: 'equivfraction', topic: 'IMO.MR.fractions', cls: 4, diff: 2, gen(r) {
      let n = r.int(1, 5), d = r.int(n + 1, 9); const g = gcd(n, d); n /= g; d /= g;
      const k = r.int(2, 5);
      const key = `${n * k}/${d * k}`;
      const { opts, ans } = pack(r, key, [`${n + k}/${d + k}`, `${n * k}/${d + k}`, `${n * k + 1}/${d * k}`, `${d * k}/${n * k}`]);
      return { q: `Which fraction is equal to ${n}/${d}?`, opts, ans, exp: `Multiply top and bottom by the same number: ${n}/${d} = (${n}×${k})/(${d}×${k}) = ${key}. Adding the same number to top and bottom does not keep it equal.` };
    },
  },
  {
    id: 'comparefraction', topic: 'IMO.MR.fractions', cls: 4, diff: 2, gen(r) {
      const same = r.pick(['den', 'num']);
      let fr;
      if (same === 'den') { const d = r.int(5, 12); fr = r.sample(Array.from({ length: d - 1 }, (_, i) => i + 1), 4).map((n) => [n, d]); }
      else { const n = r.int(1, 5); fr = r.sample(Array.from({ length: 10 }, (_, i) => n + 1 + i), 4).map((d) => [n, d]); }
      const val = (f) => f[0] / f[1];
      const big = r() < 0.5;
      const best = fr.reduce((a, b) => (big ? (val(b) > val(a) ? b : a) : (val(b) < val(a) ? b : a)));
      const opts = r.shuffle(fr.map((f) => `${f[0]}/${f[1]}`));
      return { q: `Which fraction is the ${big ? 'greatest' : 'smallest'}?`, opts, ans: opts.indexOf(`${best[0]}/${best[1]}`), exp: same === 'den' ? `The bottoms are the same, so the fraction with the ${big ? 'bigger' : 'smaller'} top is ${big ? 'greater' : 'smaller'}: ${best[0]}/${best[1]}.` : `The tops are the same. Cutting into more parts makes each part smaller, so the ${big ? 'smallest' : 'largest'} bottom gives the ${big ? 'greatest' : 'smallest'} fraction: ${best[0]}/${best[1]}.` };
    },
  },
  {
    id: 'shaded', topic: 'IMO.MR.fractions', cls: 3, diff: 1, gen(r) {
      const d = r.pick([4, 5, 6, 8, 10, 12]), n = r.int(1, d - 1);
      const cells = r.shuffle(Array.from({ length: d }, (_, i) => i < n));
      const cols = d <= 6 ? d : d / 2, rows = d <= 6 ? 1 : 2, w = 200 / cols, hh = rows === 1 ? 60 : 50;
      const rects = cells.map((on, i) => `<rect x="${10 + (i % cols) * w}" y="${10 + Math.floor(i / cols) * hh}" width="${w}" height="${hh}" fill="${on ? '#ffb703' : '#fff'}" stroke="${INK}" stroke-width="2.5"/>`).join('');
      const fig = `<svg viewBox="0 0 220 ${20 + rows * hh}" width="220">${rects}</svg>`;
      const { opts, ans } = pack(r, `${n}/${d}`, [`${d - n}/${d}`, `${n}/${d - n}`, `${n + 1}/${d}`]);
      return { q: 'What fraction of the shape is shaded?', fig, opts, ans, anim: { kind: 'imoShaded', cells, cols, rows }, exp: `There are ${d} equal parts and ${n} are shaded, so the fraction is ${n}/${d}.` };
    },
  },
  {
    id: 'addfraction', topic: 'IMO.MR.fractions', cls: 4, diff: 2, gen(r) {
      const d = r.int(5, 12), a = r.int(1, d - 2), b = r.int(1, d - 1 - a);
      const { opts, ans } = pack(r, `${a + b}/${d}`, [`${a + b}/${d * 2}`, `${a * b}/${d}`, `${a + b + 1}/${d}`]);
      return { q: `${a}/${d} + ${b}/${d} = ?`, opts, ans, exp: `The parts are the same size (${d}ths), so add the tops only: ${a} + ${b} = ${a + b}. Answer ${a + b}/${d}.` };
    },
  },
  {
    id: 'lengthconv', topic: 'IMO.MR.conversions', cls: 4, diff: 2, gen(r) {
      if (r() < 0.5) {
        const km = r.int(1, 9), m = r.int(5, 995), key = km * 1000 + m;
        const { opts, ans } = pack(r, `${inr(key)} m`, [`${inr(km * 100 + m)} m`, `${inr(km * 1000 + m * 10)} m`, `${inr(Number(`${km}${m}`))} m`]);
        return { q: `${km} km ${m} m = ? m`, opts, ans, exp: `1 km = 1,000 m, so ${km} km = ${inr(km * 1000)} m. Add ${m} m: ${inr(key)} m.` };
      }
      const mt = r.int(1, 30), cm = r.int(5, 95), key = mt * 100 + cm;
      const { opts, ans } = pack(r, `${inr(key)} cm`, [`${inr(mt * 10 + cm)} cm`, `${inr(mt * 1000 + cm)} cm`, `${inr(Number(`${mt}${cm}0`))} cm`]);
      return { q: `${mt} m ${cm} cm = ? cm`, opts, ans, exp: `1 m = 100 cm, so ${mt} m = ${inr(mt * 100)} cm. Add ${cm} cm: ${inr(key)} cm.` };
    },
  },
  {
    id: 'weightconv', topic: 'IMO.MR.weight', cls: 4, diff: 2, gen(r) {
      const g = r.int(1050, 9950);
      const kg = Math.floor(g / 1000), rest = g % 1000;
      const key = `${kg} kg ${rest} g`;
      const { opts, ans } = pack(r, key, [`${Math.floor(g / 100)} kg ${g % 100} g`, `${kg} kg ${inr(rest * 10)} g`, `${kg + 1} kg ${rest} g`]);
      return { q: `${inr(g)} g = ?`, opts, ans, exp: `1 kg = 1,000 g. ${inr(g)} g = ${kg} × 1,000 g + ${rest} g = ${key}.` };
    },
  },
  {
    id: 'capacityconv', topic: 'IMO.MR.capacity', cls: 4, diff: 2, gen(r) {
      const l = r.int(1, 12), ml = r.int(25, 975), key = l * 1000 + ml;
      const { opts, ans } = pack(r, `${inr(key)} mL`, [`${inr(l * 100 + ml)} mL`, `${inr(l * 1000 + ml * 10)} mL`, `${inr(key + 1000)} mL`]);
      return { q: `A jug holds ${l} L ${ml} mL of juice. How many millilitres is that?`, opts, ans, exp: `1 L = 1,000 mL, so ${l} L = ${inr(l * 1000)} mL. Add ${ml} mL: ${inr(key)} mL.` };
    },
  },
  {
    id: 'em-ribbon', topic: 'IMO.EM.length', cls: 4, diff: 3, gen(r) {
      const total = r.int(4, 12) * 100 + r.int(1, 9) * 10, used = r.int(1, Math.floor(total / 100) - 1) * 100 + r.int(1, 9) * 10;
      const key = total - used;
      const f = (cm) => `${Math.floor(cm / 100)} m ${cm % 100} cm`;
      const { opts, ans } = pack(r, f(key), [f(total + used), f(key + 100), f(key - 10)]);
      const who = r.pick(NAMES);
      return { q: `${who} has a ribbon ${f(total)} long. ${who} cuts off ${f(used)}. How long is the ribbon now?`, opts, ans, exp: `Change to centimetres: ${inr(total)} cm − ${inr(used)} cm = ${inr(key)} cm = ${f(key)}.` };
    },
  },
  {
    id: 'em-weight', topic: 'IMO.EM.weight', cls: 4, diff: 3, gen(r) {
      const bags = r.int(3, 8), each = r.int(2, 9) * 250, key = bags * each;
      const f = (g) => (g % 1000 ? `${Math.floor(g / 1000)} kg ${g % 1000} g` : `${g / 1000} kg`);
      const { opts, ans } = pack(r, f(key), [f(key - each), f(key + 500), f(bags * 1000 + each)]);
      return { q: `A shop packs rice in bags of ${each} g. How much rice is in ${bags} bags?`, opts, ans, exp: `${bags} × ${each} g = ${inr(key)} g = ${f(key)}.` };
    },
  },
  {
    id: 'endtime', topic: 'IMO.EM.time', cls: 4, diff: 3, gen(r) {
      const start = r.int(8, 19) * 60 + r.pick([0, 10, 15, 20, 30, 40, 45, 50]);
      const dur = r.int(1, 2) * 60 + r.pick([10, 15, 20, 25, 35, 40, 50, 55]);
      const key = fmt12(start + dur);
      const { opts, ans } = pack(r, key, [fmt12(start + dur - 60), fmt12(start + Math.floor(dur / 60) * 60 + (dur % 60) + 40), fmt12(start + dur + 10)]);
      return { q: `A film starts at ${fmt12(start)} and runs for ${Math.floor(dur / 60)} h ${dur % 60} min. When does it end?`, opts, ans, exp: `Add the hours, then the minutes: ${fmt12(start)} + ${Math.floor(dur / 60)} h = ${fmt12(start + Math.floor(dur / 60) * 60)}; then + ${dur % 60} min = ${key}.` };
    },
  },
  {
    id: 'twentyfour', topic: 'IMO.MR.time', cls: 4, diff: 2, gen(r) {
      const t = r.int(13, 23) * 60 + r.int(0, 59);
      const s24 = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      const key = fmt12(t);
      const { opts, ans } = pack(r, key, [key.replace('pm', 'am'), fmt12(t - 120), fmt12(t + 60)]);
      return { q: `A train leaves at ${s24} (24-hour clock). What is this time on a 12-hour clock?`, opts, ans, exp: `Times after 12:00 noon are pm. Subtract 12 from the hour: ${Math.floor(t / 60)} − 12 = ${Math.floor(t / 60) - 12}. So ${s24} is ${key}.` };
    },
  },
  {
    id: 'hrsmins', topic: 'IMO.MR.time', cls: 3, diff: 2, gen(r) {
      const h = r.int(1, 6), m = r.int(5, 55), key = h * 60 + m;
      const { opts, ans } = pack(r, `${key} minutes`, [`${h * 100 + m} minutes`, `${h + m} minutes`, `${key + 60} minutes`]);
      return { q: `${h} hours ${m} minutes = ? minutes`, opts, ans, exp: `1 hour = 60 minutes, so ${h} hours = ${h * 60} minutes. Add ${m}: ${key} minutes.` };
    },
  },
  {
    id: 'calendar', topic: 'IMO.LR.clockcal', cls: 4, diff: 3, gen(r) {
      const [mon, len] = r.pick(MONTHS);
      const d1 = r.int(1, 12), add = r.int(8, len - d1);
      const day1 = r.int(0, 6), key = DAYS[(day1 + add) % 7];
      const opts = r.shuffle([key, DAYS[(day1 + add + 1) % 7], DAYS[(day1 + add + 6) % 7], DAYS[(day1 + add + 2) % 7]]);
      return { q: `${d1} ${mon} is a ${DAYS[day1]}. What day of the week is ${d1 + add} ${mon}?`, opts, ans: opts.indexOf(key), exp: `${d1 + add} − ${d1} = ${add} days. ${add} = ${Math.floor(add / 7)} week${Math.floor(add / 7) === 1 ? '' : 's'} and ${add % 7} day${add % 7 === 1 ? '' : 's'}. Count ${add % 7} day${add % 7 === 1 ? '' : 's'} on from ${DAYS[day1]}: ${key}.` };
    },
  },
  {
    id: 'perimeter-rect', topic: 'IMO.MR.perimeter', cls: 4, diff: 2, gen(r) {
      const l = r.int(5, 40), w = r.int(3, l - 1);
      if (r() < 0.6) {
        const key = 2 * (l + w);
        const { opts, ans } = pack(r, `${key} cm`, [`${l + w} cm`, `${l * w} cm`, `${2 * l + w} cm`]);
        return { q: `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter?`, opts, ans, exp: `Perimeter = 2 × (length + width) = 2 × (${l} + ${w}) = ${key} cm.` };
      }
      const s = r.int(4, 30), p = 4 * s;
      const { opts, ans } = pack(r, `${s} cm`, [`${p / 2} cm`, `${s * 2} cm`, `${s + 4} cm`]);
      return { q: `A square has a perimeter of ${p} cm. How long is each side?`, opts, ans, exp: `A square has 4 equal sides: ${p} ÷ 4 = ${s} cm.` };
    },
  },
  {
    id: 'perimeter-l', topic: 'IMO.MR.perimeter', cls: 4, diff: 3, gen(r) {
      const A = r.int(6, 12), B = r.int(5, 10), a = r.int(2, A - 2), b = r.int(2, B - 2);
      const key = 2 * (A + B);
      const s = 14;
      const pts = [[0, 0], [A, 0], [A, B - b], [A - a, B - b], [A - a, B], [0, B]].map(([x, y]) => `${10 + x * s},${10 + y * s}`).join(' ');
      const lab = (x, y, t) => `<text x="${10 + x * s}" y="${10 + y * s}" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>`;
      const fig = `<svg viewBox="0 0 ${A * s + 40} ${B * s + 34}" width="${Math.min(260, A * s + 40)}"><polygon points="${pts}" fill="#bfe6e2" stroke="${INK}" stroke-width="2.5"/>${lab(A / 2, -0.2, A + ' cm')}${lab(-0.6, B / 2, B + ' cm')}${lab(A + 1.1, (B - b) / 2, (B - b) + ' cm')}${lab((A - a) / 2, B + 1, (A - a) + ' cm')}</svg>`;
      const { opts, ans } = pack(r, `${key} cm`, [`${A + B + (B - b) + (A - a)} cm`, `${key - 2} cm`, `${A * B} cm`]);
      return { q: 'Find the perimeter of the shape. All corners are right angles.', fig, opts, ans, exp: `The missing sides add up to the long sides: across the top is ${A} cm, so both bottom pieces add to ${A} cm; down the side is ${B} cm, so the two right pieces add to ${B} cm. Perimeter = 2 × (${A} + ${B}) = ${key} cm.` };
    },
  },
  {
    id: 'solids', topic: 'IMO.MR.geometry', cls: 4, diff: 2, gen(r) {
      const S = [['a cube', 6, 12, 8], ['a cuboid', 6, 12, 8], ['a square pyramid', 5, 8, 5], ['a triangular prism', 5, 9, 6], ['a cylinder', 3, 2, 0], ['a cone', 2, 1, 1]];
      const [name, f, e, v] = r.pick(S.slice(0, 4));
      const what = r.pick([['faces', f], ['edges', e], ['corners (vertices)', v]]);
      const { opts, ans } = pack(r, what[1], [f, e, v, what[1] + 2].filter((x) => x !== what[1]), 2);
      return { q: `How many ${what[0]} does ${name} have?`, opts, ans, exp: `${name[0].toUpperCase() + name.slice(1)} has ${f} faces, ${e} edges and ${v} corners.` };
    },
  },
  {
    id: 'pictograph', topic: 'IMO.MR.data', cls: 4, diff: 2, gen(r) {
      const per = r.pick([2, 5, 10]);
      const fruits = r.sample(['Mango', 'Apple', 'Banana', 'Guava', 'Orange'], 4);
      const counts = fruits.map(() => r.int(1, 7));
      const halfIdx = -1; // whole symbols only
      const val = counts.map((c, i) => c * per + (i === halfIdx ? per / 2 : 0));
      const rows = fruits.map((f, i) => `<text x="8" y="${30 + i * 30}" font-size="13" font-weight="700" fill="${INK}">${f}</text>` + Array.from({ length: counts[i] }, (_, k) => `<text x="${80 + k * 22}" y="${31 + i * 30}" font-size="18">😊</text>`).join('') + (i === halfIdx ? `<text x="${80 + counts[i] * 22}" y="${31 + i * 30}" font-size="18" clip-path="url(#half)">😊</text>` : '')).join('');
      const fig = `<svg viewBox="0 0 270 150" width="270"><defs><clipPath id="half"><rect x="0" y="0" width="${80 + 0}" height="150"/></clipPath></defs><text x="8" y="12" font-size="11" fill="${INK}">Each 😊 = ${per} children who like the fruit</text>${rows}</svg>`;
      const [a, b] = r.sample([0, 1, 2, 3], 2);
      const askMore = r() < 0.5;
      if (askMore && val[a] !== val[b]) {
        const hi = val[a] > val[b] ? a : b, lo = hi === a ? b : a, key = val[hi] - val[lo];
        const { opts, ans } = pack(r, key, [counts[hi] - counts[lo], val[hi], key + per], per);
        return { q: `How many more children like ${fruits[hi]} than ${fruits[lo]}?`, fig: fig.replace(/clip-path="url\(#half\)"/, ''), opts, ans, exp: `${fruits[hi]}: ${val[hi]}, ${fruits[lo]}: ${val[lo]}. Difference: ${val[hi]} − ${val[lo]} = ${key}.` };
      }
      const key = val[a];
      const { opts, ans } = pack(r, key, [counts[a], key + per, key - per > 0 ? key - per : key + 2 * per], per);
      return { q: `How many children like ${fruits[a]}?`, fig: fig.replace(/clip-path="url\(#half\)"/, ''), opts, ans, exp: `Count the faces for ${fruits[a]} and multiply by ${per}${a === halfIdx ? ' (half a face = ' + per / 2 + ')' : ''}: ${key}.` };
    },
  },
  {
    id: 'bargraph', topic: 'IMO.MR.data', cls: 4, diff: 2, gen(r) {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const vals = days.map(() => r.int(2, 18) * 5);
      while (new Set(vals).size < 5) vals[r.int(0, 4)] = r.int(2, 18) * 5;
      const bars = vals.map((v, i) => `<rect x="${40 + i * 44}" y="${110 - v}" width="30" height="${v}" fill="#0c8f8f" stroke="${INK}" stroke-width="2"/><text x="${55 + i * 44}" y="125" font-size="11" text-anchor="middle" fill="${INK}">${days[i]}</text>`).join('');
      const ticks = [0, 20, 40, 60, 80].map((t) => `<text x="30" y="${114 - t}" font-size="10" text-anchor="end" fill="${INK}">${t}</text><line x1="34" y1="${110 - t}" x2="260" y2="${110 - t}" stroke="#ccc" stroke-width="1"/>`).join('');
      const fig = `<svg viewBox="0 0 270 135" width="290">${ticks}${bars}<text x="150" y="12" font-size="11" text-anchor="middle" fill="${INK}">Books read in a class library</text></svg>`;
      const kind = r.pick(['max', 'total', 'diff']);
      if (kind === 'max') {
        const i = vals.indexOf(Math.max(...vals));
        const opts = r.shuffle(days.slice()).slice(0, 4);
        if (!opts.includes(days[i])) opts[0] = days[i];
        const o2 = r.shuffle(opts);
        return { q: 'On which day were the most books read?', fig, opts: o2, ans: o2.indexOf(days[i]), exp: `The tallest bar is ${days[i]} with ${vals[i]} books.` };
      }
      if (kind === 'total') {
        const key = vals.reduce((a, b) => a + b, 0);
        const { opts, ans } = pack(r, key, [key - vals[0], key + 5, key - 10], 5);
        return { q: 'How many books were read in all five days?', fig, opts, ans, exp: `Add the bars: ${vals.join(' + ')} = ${key}.` };
      }
      const [a, b] = r.sample([0, 1, 2, 3, 4], 2);
      const key = Math.abs(vals[a] - vals[b]);
      const { opts, ans } = pack(r, key, [vals[a] + vals[b], key + 5, key + 10], 5);
      return { q: `What is the difference between the books read on ${days[a]} and ${days[b]}?`, fig, opts, ans, exp: `${days[a]}: ${vals[a]}, ${days[b]}: ${vals[b]}. Difference ${key}.` };
    },
  },
  {
    id: 'numseries', topic: 'IMO.LR.patterns', cls: 4, diff: 2, gen(r) {
      const kind = r.pick(['add', 'mul', 'grow', 'alt']);
      let seq;
      if (kind === 'add') { const a = r.int(2, 40), d = r.int(3, 15); seq = Array.from({ length: 6 }, (_, i) => a + i * d); }
      else if (kind === 'mul') { const a = r.int(1, 5), m = r.pick([2, 3]); seq = Array.from({ length: 6 }, (_, i) => a * m ** i); }
      else if (kind === 'grow') { const a = r.int(1, 10), d = r.int(1, 4); seq = [a]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + d * i); }
      else { const a = r.int(10, 40), p = r.int(5, 9), q = r.int(1, 4); seq = [a]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? p : -q)); }
      const key = seq[5];
      const { opts, ans } = pack(r, key, [key + 1, seq[4] + (seq[4] - seq[3]) + (kind === 'add' ? 2 : 0), key - 2]);
      const rule = { add: `add ${seq[1] - seq[0]} each time`, mul: `multiply by ${seq[1] / seq[0]} each time`, grow: 'the jump grows by the same amount each time', alt: `add ${seq[1] - seq[0]}, then subtract ${seq[1] - seq[2]}, in turn` }[kind];
      return { q: `What comes next? ${seq.slice(0, 5).join(', ')}, ?`, opts, ans, exp: `Rule: ${rule}. So the next number is ${key}.` };
    },
  },
  {
    id: 'alphabet', topic: 'IMO.LR.alphabet', cls: 4, diff: 2, gen(r) {
      const i = r.int(4, 21), k = r.int(2, 6), right = r() < 0.5;
      const j = right ? i + k : i - k;
      if (j < 0 || j > 25) return this.gen(r);
      const key = ALPHA[j];
      const { opts, ans } = pack(r, key, [ALPHA[right ? i - k : i + k], ALPHA[j + (j < 25 ? 1 : -1)], ALPHA[j - (j > 0 ? 1 : -1)], ALPHA[(j + 2) % 26], ALPHA[(j + 24) % 26], ALPHA[(j + 3) % 26]].filter(Boolean));
      return { q: `In the English alphabet, which letter is ${k}${k === 2 ? 'nd' : k === 3 ? 'rd' : 'th'} to the ${right ? 'right' : 'left'} of ${ALPHA[i]}?`, opts, ans, exp: `${ALPHA[i]} is letter ${i + 1}. Count ${k} ${right ? 'forward' : 'back'}: letter ${j + 1}, which is ${key}.` };
    },
  },
  {
    id: 'coding', topic: 'IMO.LR.coding', cls: 4, diff: 3, gen(r) {
      const words = ['CAT', 'DOG', 'SUN', 'PEN', 'BOX', 'MAP', 'RAIN', 'FISH', 'BIRD', 'TREE', 'LAMP', 'COLD', 'KITE', 'MILK'];
      const [w1, w2] = r.sample(words, 2);
      const sh = r.pick([1, 2, -1, 3]);
      const enc = (w) => w.split('').map((c) => ALPHA[(ALPHA.indexOf(c) + sh + 26) % 26]).join('');
      const key = enc(w2);
      const wrong1 = w2.split('').map((c) => ALPHA[(ALPHA.indexOf(c) - sh + 26) % 26]).join('');
      const wrong2 = w2.split('').map((c, i) => ALPHA[(ALPHA.indexOf(c) + sh + (i === 1 ? 1 : 0) + 26) % 26]).join('');
      const wrong3 = key.split('').reverse().join('');
      const { opts, ans } = pack(r, key, [wrong1, wrong2, wrong3, enc(w2.split('').reverse().join(''))]);
      return { q: `If ${w1} is written as ${enc(w1)}, how is ${w2} written in the same code?`, opts, ans, exp: `Each letter moves ${Math.abs(sh)} place${Math.abs(sh) > 1 ? 's' : ''} ${sh > 0 ? 'forward' : 'back'} in the alphabet (${w1[0]} → ${enc(w1)[0]}). So ${w2} → ${key}.` };
    },
  },
  {
    id: 'ranking', topic: 'IMO.LR.ranking', cls: 4, diff: 3, gen(r) {
      const a = r.int(4, 20), b = r.int(4, 20), n = a + b - 1, who = r.pick(NAMES);
      const askTotal = r() < 0.6;
      if (askTotal) {
        const { opts, ans } = pack(r, n, [a + b, a + b - 2, a + b + 1], 1);
        return { q: `In a row of children, ${who} is ${a}th from the left and ${b}th from the right. How many children are in the row?`, opts, ans, exp: `${who} is counted from both ends, so subtract 1: ${a} + ${b} − 1 = ${n}.` };
      }
      const { opts, ans } = pack(r, b, [n - a, n - a + 2, b + 1], 1);
      return { q: `There are ${n} children in a row. ${who} is ${a}th from the left. What is ${who}'s position from the right?`, opts, ans, exp: `Position from the right = total − position from the left + 1 = ${n} − ${a} + 1 = ${b}.` };
    },
  },
  {
    id: 'direction', topic: 'IMO.LR.direction', cls: 4, diff: 3, gen(r) {
      const dirs = ['North', 'East', 'South', 'West'];
      let face = r.int(0, 3);
      const start = face;
      const steps = [];
      for (let i = 0; i < r.int(2, 4); i++) { const t = r.pick(['right', 'left']); face = (face + (t === 'right' ? 1 : 3)) % 4; steps.push(t); }
      const key = dirs[face];
      const opts = r.shuffle(dirs.slice());
      const who = r.pick(NAMES);
      return { q: `${who} faces ${dirs[start]}, then turns ${steps.join(', then ')}. Which direction is ${who} facing now?`, opts, ans: opts.indexOf(key), exp: `Right turns go North → East → South → West; left turns go the other way. ${dirs[start]} → ${steps.map((t, i) => { let f = start; for (let k = 0; k <= i; k++) f = (f + (steps[k] === 'right' ? 1 : 3)) % 4; return dirs[f]; }).join(' → ')}.` };
    },
  },
  {
    id: 'combinations', topic: 'IMO.LR.combinations', cls: 4, diff: 2, gen(r) {
      const a = r.int(2, 6), b = r.int(2, 5), withC = r() < 0.35, c = r.int(2, 3);
      const key = a * b * (withC ? c : 1);
      const { opts, ans } = pack(r, key, [a + b + (withC ? c : 0), key + a, key - b], 2);
      const who = r.pick(NAMES);
      return { q: `${who} has ${a} T-shirts and ${b} pairs of shorts${withC ? ` and ${c} caps` : ''}. How many different outfits of one T-shirt and one pair of shorts${withC ? ' and one cap' : ''} can ${who} make?`, opts, ans, exp: `Each T-shirt goes with each pair of shorts${withC ? ' and each cap' : ''}: ${a} × ${b}${withC ? ' × ' + c : ''} = ${key}.` };
    },
  },
  {
    id: 'numanalogy', topic: 'IMO.LR.analogy', cls: 4, diff: 3, gen(r) {
      const rules = [
        { f: (x) => x * x, t: 'number × itself' }, { f: (x) => x * 3, t: 'number × 3' }, { f: (x) => x * 2 + 1, t: 'number × 2, then + 1' }, { f: (x) => x * x + 1, t: 'number × itself, then + 1' },
      ];
      const ru = r.pick(rules), a = r.int(2, 9); let b; do b = r.int(2, 12); while (b === a);
      const key = ru.f(b);
      const { opts, ans } = pack(r, key, [key + 1, ru.f(b) - b, b * 2 + 2]);
      return { q: `${a} : ${ru.f(a)} :: ${b} : ?`, opts, ans, exp: `Rule: ${ru.t}. ${a} → ${ru.f(a)}, so ${b} → ${key}.` };
    },
  },
  // Achievers: multi-step, higher order
  {
    id: 'ach-reverse', topic: 'IMO.ACH.multistep', cls: 4, diff: 4, gen(r) {
      const x = r.int(4, 30), m = r.int(3, 9), add = r.int(5, 60), res = x * m + add;
      const { opts, ans } = pack(r, x, [Math.floor(res / m), (res + add) / m, x + 1].map((v) => (Number.isInteger(v) ? v : Math.round(v))));
      return { q: `${r.pick(NAMES)} thinks of a number, multiplies it by ${m} and then adds ${add}. The answer is ${res}. What was the number?`, opts, ans, exp: `Undo the steps backwards: ${res} − ${add} = ${res - add}; then ${res - add} ÷ ${m} = ${x}.` };
    },
  },
  {
    id: 'ach-ages', topic: 'IMO.ACH.multistep', cls: 4, diff: 4, gen(r) {
      const kid = r.int(6, 12), times = r.int(3, 5), parent = kid * times, yrs = r.int(2, 8);
      const key = parent + kid + 2 * yrs;
      const { opts, ans } = pack(r, key, [parent + kid + yrs, parent + kid, key + 2], 2);
      const who = r.pick(NAMES);
      return { q: `${who} is ${kid} years old. ${who}'s mother is ${times} times as old. What will be the sum of their ages after ${yrs} years?`, opts, ans, exp: `Mother is ${kid} × ${times} = ${parent}. Now the sum is ${parent + kid}. In ${yrs} years both grow ${yrs} years older: ${parent + kid} + ${yrs} + ${yrs} = ${key}.` };
    },
  },
  {
    id: 'ach-money', topic: 'IMO.ACH.multistep', cls: 4, diff: 5, gen(r) {
      const p1 = r.int(12, 40), n1 = r.int(2, 5), p2 = r.int(30, 90), n2 = r.int(1, 3), save = r.int(50, 200);
      const pocket = p1 * n1 + p2 * n2 + save;
      const key = save;
      const { opts, ans } = pack(r, key, [pocket - p1 * n1, pocket - p2 * n2, save + p1], 10);
      const who = r.pick(NAMES);
      return { q: `${who} had ₹${pocket}. ${who} bought ${n1} pens at ₹${p1} each and ${n2} book${n2 > 1 ? 's' : ''} at ₹${p2} each. How much money is left?`, opts: opts.map((o) => '₹' + o), ans, exp: `Pens: ${n1} × ${p1} = ₹${p1 * n1}. Books: ${n2} × ${p2} = ₹${p2 * n2}. Spent ₹${p1 * n1 + p2 * n2}. Left: ₹${pocket} − ₹${p1 * n1 + p2 * n2} = ₹${key}.` };
    },
  },
  {
    id: 'ach-perimeter', topic: 'IMO.ACH.multistep', cls: 4, diff: 4, gen(r) {
      const l = r.int(10, 30), w = r.int(5, l - 2), cost = r.pick([5, 10, 12, 15, 20]);
      const per = 2 * (l + w), key = per * cost;
      const { opts, ans } = pack(r, key, [(l + w) * cost, l * w * cost, key + cost * 2], cost);
      return { q: `A rectangular garden is ${l} m long and ${w} m wide. Fencing costs ₹${cost} per metre. What is the cost of fencing the whole garden?`, opts: opts.map((o) => '₹' + inr(Number(o))), ans, exp: `Perimeter = 2 × (${l} + ${w}) = ${per} m. Cost = ${per} × ₹${cost} = ₹${inr(key)}.` };
    },
  },
];

// NSO Logical Reasoning reuses the reasoning templates under NSO topic keys.
const NSO_LR = ['alphabet', 'coding', 'ranking', 'direction', 'numseries', 'combinations', 'calendar'];
for (const id of NSO_LR) {
  const t = TEMPLATES.find((x) => x.id === id);
  TEMPLATES.push({ ...t, id: 'nso-' + id, topic: 'NSO.LR.' + t.topic.split('.')[2] });
}
// Everyday Mathematics versions of a few MR templates in daily-life wording.
TEMPLATES.push({ ...TEMPLATES.find((x) => x.id === 'capacityconv'), id: 'em-capacity', topic: 'IMO.EM.capacity' });
TEMPLATES.push({ ...TEMPLATES.find((x) => x.id === 'perimeter-rect'), id: 'em-perimeter', topic: 'IMO.EM.perimeter' });
