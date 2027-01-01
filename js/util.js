// Shared helpers: DOM building, randomness, dates in IST, small maths.

export const TZ = 'Asia/Kolkata';

// The browser's own append()/prepend() write an empty child (null, undefined, false) as the text
// "null"/"undefined"/"false". Many screens pass "cond ? h(...) : null" straight to append(), so
// empty children are skipped everywhere, the same way h() skips them (fix of 1 Jan 2027).
const ElProto = typeof Element !== 'undefined' ? Element.prototype : typeof HTMLElement !== 'undefined' ? Object.getPrototypeOf(HTMLElement.prototype) : null;
if (ElProto && !ElProto.__vbgAppend) {
  const keep = (k) => k.filter((x) => x !== null && x !== undefined && x !== false);
  const Frag = typeof document !== 'undefined' ? Object.getPrototypeOf(document.createDocumentFragment()) : null;
  for (const P of [ElProto, Frag].filter(Boolean)) {
    const a = P.append, p = P.prepend;
    P.append = function (...k) { return a.apply(this, keep(k)); };
    P.prepend = function (...k) { return p.apply(this, keep(k)); };
  }
  ElProto.__vbgAppend = true;
}

/** h('div.card#id', {onclick}, children...) */
export function h(sel, attrs, ...kids) {
  const m = /^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i.exec(sel) || [];
  const el = document.createElement(m[1] || 'div');
  (m[2] || '').replace(/([.#])([\w-]+)/g, (_, t, v) => {
    if (t === '.') el.classList.add(v); else el.id = v;
  });
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  return el;
}

function append(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

export function svg(markup, cls = '') {
  const d = document.createElement('div');
  d.className = 'svgwrap ' + cls;
  d.innerHTML = markup;
  return d;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------- random --- */
// Seeded PRNG (mulberry32) so generated questions can be rebuilt from a seed.
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.shuffle = (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
  f.sample = (arr, n) => f.shuffle(arr).slice(0, n);
  return f;
}
export const R = rng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
export const newSeed = () => (Math.random() * 2 ** 31) >>> 0 || 7;

export function uid(prefix = '') {
  const a = new Uint8Array(8);
  (globalThis.crypto || { getRandomValues: (x) => x.map(() => Math.random() * 256) }).getRandomValues(a);
  return prefix + Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

/* -------------------------------------------------------------- dates --- */
export function istParts(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || {}).value;
  const hour = g('hour') === '24' ? '00' : g('hour');
  return { ymd: `${g('year')}-${g('month')}-${g('day')}`, hm: `${hour}:${g('minute')}`, weekday: g('weekday') };
}
export const todayIST = () => istParts().ymd;
export function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function weekday(ymd) { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
export function mondayOf(ymd) { const w = weekday(ymd); return addDays(ymd, w === 0 ? -6 : 1 - w); }
export function daysBetween(a, b) {
  const t = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86400000);
}
export const isoNow = () => new Date().toISOString();

/* -------------------------------------------------------------- maths --- */
export function median(xs) {
  if (!xs.length) return 0;
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const fmt = (n) => Number(n).toLocaleString('en-IN');

/** Wait for a tap on any of the given elements; resolves with the element's data value. */
export function waitTap(els, valueOf = (e) => e.dataset.v) {
  return new Promise((res) => {
    const handlers = els.map((e) => {
      const f = (ev) => { ev.preventDefault(); handlers.forEach(([el, fn]) => el.removeEventListener('click', fn)); res({ value: valueOf(e), el: e, t: performance.now() }); };
      e.addEventListener('click', f);
      return [e, f];
    });
  });
}

export function toast(msg, ms = 2200) {
  const t = h('div.toast', msg);
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}

/** The Sheet stores "20:30" as a time value and dates as dates; turn them back into HH:MM and YYYY-MM-DD. */
export function normaliseSettings(st) {
  const m = String(st.cutoff || '').match(/(\d{1,2}):(\d{2})/);
  st.cutoff = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '20:30';
  const pu = String(st.streakPausedUntil || '');
  if (pu && !/^\d{4}-\d{2}-\d{2}$/.test(pu)) {
    const d = new Date(pu);
    st.streakPausedUntil = isNaN(d) ? '' : istParts(d).ymd;
  }
  return st;
}
