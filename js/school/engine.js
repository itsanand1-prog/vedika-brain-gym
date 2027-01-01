// School revision engine (approved by Prasad, 26 Dec 2026).
// Content: chapters split into parts (short summaries). Every question is built
// from a fact in a part she has read. Within a chapter no fact is asked again
// until every read fact has been asked once; a returning fact comes in a form
// not used before. Mistakes here are kept apart from the Olympiad mistake box.
// Pure logic, no DOM: the screens are in ui.js.
import { rng, addDays } from '../util.js';
import { GENS } from './maths.js';

/* ------------------------------------------------------------ content --- */
const MARK = /\[\[([^\]]+)\]\]/;
const FORM_BITS = { blank: 1, tfT: 2, tfF: 4, q: 8, type: 16, match: 1, askR: 2, askL: 4, tfP: 8, sort: 1, which: 2, tfS: 4, order: 1, after: 2, before: 4, gen: 1, hear: 1, spell: 2, speak: 4 };

/** Options set by the screens: speak = "Say it" questions allowed (Parent page switch and the browser can listen). */
export const OPT = { speak: false };

// Built-in words for question wording, by chapter language.
export const TX = {
  en: { match: 'Match each one: ', sort: 'Sort them: ', order: 'Put these in the right order: ', after: (n, x) => `${n}: what comes just after "${x}"?`, before: (n, x) => `${n}: what comes just before "${x}"?`, hear: 'Listen. Which spelling is right?', spell: 'Listen and spell the word.', speak: 'Say this word aloud.' },
  hi: { match: 'मिलान करो: ', sort: 'सही समूह में रखो: ', order: 'सही क्रम में लगाओ: ', after: (n, x) => `${n}: "${x}" के ठीक बाद क्या आता है?`, before: (n, x) => `${n}: "${x}" के ठीक पहले क्या आता है?`, hear: 'सुनो। सही वर्तनी कौन-सी है?', spell: 'सुनो और शब्द बनाओ।', speak: 'यह शब्द बोलकर पढ़ो।' },
};
const tx = (lang) => TX[lang] || TX.en;

/** Split "text [[ans|w1|w2|w3]] text" into parts. */
export function parseLine(x) {
  const m = MARK.exec(x);
  if (!m) return { text: x, ans: null, wrong: [], pre: x, post: '' };
  const [ans, ...wrong] = m[1].split('|').map((s) => s.trim());
  return { text: x.replace(MARK, ans), ans, wrong, pre: x.slice(0, m.index), post: x.slice(m.index + m[0].length) };
}
/** Plain text of a summary line, with the key word marked for bold display. */
export const lineParts = (x) => { const p = parseLine(x); return p.ans ? [p.pre, { b: p.ans }, p.post] : [p.text]; };

/** Build the fact list of a chapter. Fact ids are stable: chapter.part.kind+index. */
export function chapterFacts(ch) {
  const out = [];
  ch.parts.forEach((p, pi) => {
    (p.lines || []).forEach((ln, li) => {
      const L = typeof ln === 'string' ? { x: ln } : ln;
      const pl = parseLine(L.x);
      if (!pl.ans) return; // a line without a key word is reading only
      out.push({ id: `${ch.id}.${pi}.l${li}`, ch: ch.id, part: pi, kind: 'line', x: L.x, q: L.q || null, typed: L.typed !== false && (ch.lang || 'en') !== 'hi', ...pl }); // no typing in Hindi: tiles and choices only
    });
    (p.sets || []).forEach((s, si) => {
      if (s.pairs) s.pairs.forEach((pr, k) => out.push({ id: `${ch.id}.${pi}.p${si}.${k}`, ch: ch.id, part: pi, kind: 'pair', set: s, l: pr[0], r: pr[1] }));
      else if (s.cats) Object.entries(s.cats).forEach(([c, items]) => items.forEach((it, k) => out.push({ id: `${ch.id}.${pi}.s${si}.${c}.${k}`, ch: ch.id, part: pi, kind: 'sort', set: s, item: it, cat: c })));
      else if (s.steps) s.steps.forEach((st, k) => out.push({ id: `${ch.id}.${pi}.o${si}.${k}`, ch: ch.id, part: pi, kind: 'step', set: s, step: st, k }));
      else if (s.words) s.words.forEach((wd, k) => { const W = typeof wd === 'string' ? { w: wd } : wd; out.push({ id: `${ch.id}.${pi}.w${si}.${k}`, ch: ch.id, part: pi, kind: 'word', set: s, w: W.w, m: W.m || '', alt: W.alt || [], lang: s.lang || ch.lang || 'en' }); });
    });
    (p.gens || []).forEach((g) => { if (GENS[g]) out.push({ id: `${ch.id}.${pi}.g.${g}`, ch: ch.id, part: pi, kind: 'gen', gen: g }); });
  });
  return out;
}

export function indexContent(content) {
  const chapters = new Map();
  const facts = new Map();
  for (const ch of (content && content.chapters) || []) {
    const fs = chapterFacts(ch);
    chapters.set(ch.id, { ...ch, facts: fs });
    fs.forEach((f, i) => { f.idx = i; facts.set(f.id, f); });
  }
  return { chapters, facts, version: (content && content.version) || '' };
}

/* -------------------------------------------------------------- state --- */
// state.school = { c: { [ch]: { lvl, att, cor, tot, last, rd (bits of parts read), cy (round), dn (asked-this-round string), fu (forms-used string) } },
//                  m: { [factId]: [box, dueYmd, misses] }, n: sessions done, st: stars earned here }
export function freshSchool() { return { c: {}, m: {}, n: 0, st: 0, ix: {}, sj: {} }; } // sj: subject -> last day she answered it here (1 Jan 2027: subjects rotate)
/** Fills missing keys in place, so every caller keeps working on the same object. */
export function normaliseSchool(s) {
  const o = s && typeof s === 'object' ? s : {};
  const f = freshSchool();
  for (const k of Object.keys(f)) if (o[k] === undefined || o[k] === null) o[k] = f[k];
  return o;
}
export function chState(school, chId) {
  return school.c[chId] || (school.c[chId] = { lvl: 1, att: 0, cor: 0, tot: 0, last: '', rd: 0, cy: 0, dn: '', fu: '' });
}
const getC = (s, i) => (i < s.length ? parseInt(s[i], 36) || 0 : 0);
const setC = (s, i, v) => { while (s.length <= i) s += '0'; return s.slice(0, i) + v.toString(36) + s.slice(i + 1); };

export const partRead = (cs, pi) => !!(cs.rd & (1 << pi));
export function markRead(school, chId, pi) { const cs = chState(school, chId); cs.rd |= 1 << pi; }
export const partsRead = (ch, cs) => ch.parts.map((_, i) => partRead(cs, i));
export const nextUnread = (ch, cs) => { const i = ch.parts.findIndex((_, k) => !partRead(cs, k)); return i < 0 ? null : i; };

/**
 * A chapter whose content was revised carries rv (revision number) and redo (part numbers changed).
 * Once on her device: those parts count as unread again, their old mistakes go (their question
 * ids now point at new lines), and the asked/forms marks from the first changed fact on are cleared.
 * Level, answer counts, stars and every other chapter stay as they are. Returns true if anything changed.
 */
export function reviseSchool(ix, school) {
  if (!ix) return false;
  let changed = false;
  for (const ch of ix.chapters.values()) {
    const cs = school.c[ch.id];
    if (!ch.rv || !cs || (cs.rv || 0) >= ch.rv) continue;
    const redo = Array.isArray(ch.redo) ? ch.redo : ch.parts.map((_, i) => i);
    for (const pi of redo) {
      cs.rd &= ~(1 << pi);
      for (const k of Object.keys(school.m)) if (k.startsWith(`${ch.id}.${pi}.`)) delete school.m[k];
    }
    const first = ch.facts.findIndex((f) => redo.includes(f.part));
    if (first >= 0) { cs.fu = (cs.fu || '').slice(0, first); cs.dn = (cs.dn || '').slice(0, first); }
    cs.rv = ch.rv;
    changed = true;
  }
  return changed;
}

/** Share of the chapter's facts she has been asked at least once (any round). */
export function coverage(ch, cs) {
  const n = ch.facts.length;
  if (!n) return 0;
  let asked = 0;
  for (let i = 0; i < n; i++) if (getC(cs.fu, i)) asked++;
  return asked / n;
}

/* -------------------------------------------------------------- forms --- */
function formsFor(f, lvl) {
  switch (f.kind) {
    case 'line': return [f.wrong.length >= 2 ? 'blank' : null, 'tfT', f.wrong.length ? 'tfF' : null, f.q ? 'q' : null, lvl >= 2 && f.typed && f.ans.length <= 16 ? 'type' : null].filter(Boolean);
    case 'pair': return [lvl >= 2 && f.set.pairs.length >= 3 ? 'match' : null, f.set.ask ? 'askR' : null, lvl >= 2 && f.set.askl ? 'askL' : null, f.set.say ? 'tfP' : null].filter(Boolean);
    case 'sort': return [lvl >= 2 ? 'sort' : null, f.set.ask ? 'which' : null, f.set.say ? 'tfS' : null].filter(Boolean);
    case 'step': return [lvl >= 2 && f.set.steps.length >= 4 ? 'order' : null, f.k < f.set.steps.length - 1 ? 'after' : null, lvl >= 2 && f.k > 0 ? 'before' : null].filter(Boolean);
    case 'gen': return ['gen'];
    case 'word': return [f.set.hear !== false && variants(f.w, f.lang).length >= 2 ? 'hear' : null, (lvl >= 2 || f.set.hear === false) && f.set.spell !== false ? 'spell' : null, OPT.speak && f.set.speak !== false ? 'speak' : null].filter(Boolean);
    default: return [];
  }
}
function chooseForm(f, cs, lvl, R) {
  let forms = formsFor(f, lvl);
  if (!forms.length) forms = formsFor(f, 3);
  if (!forms.length) return null;
  const used = getC(cs.fu, f.idx);
  const fresh = forms.filter((x) => !(used & FORM_BITS[x]));
  // true/false forms are picked half as often as the others
  const pool = (fresh.length ? fresh : forms).flatMap((x) => (/^tf/.test(x) ? [x] : [x, x]));
  return R.pick(pool);
}

/* ------------------------------------------------------------ builders --- */
const uniq = (a) => [...new Set(a)];
function optsWith(R, ans, wrong, n = 4) {
  const w = R.shuffle(uniq(wrong.filter((x) => x && x !== ans))).slice(0, n - 1);
  const opts = R.shuffle([ans, ...w]);
  return { opts, ans: opts.indexOf(ans) };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => (o[k] !== undefined ? o[k] : ''));

/** Other answers of the same kind in the chapter, used as extra distractors. */
function siblings(ch, f) {
  return ch.facts.filter((g) => g.kind === 'line' && g.id !== f.id && g.ans && g.ans.split(' ').length === f.ans.split(' ').length).map((g) => g.ans);
}

export function buildQuestion(ix, chId, f, form, R, cs) {
  const ch = ix.chapters.get(chId);
  const base = { fids: [f.id], ch: chId, part: f.part, form, subject: ch.subject, lang: ch.lang || 'en', look: [] };
  const lookPart = ch.parts[f.part];
  if (f.kind === 'line') {
    base.look = [f.x];
    const wrong = f.wrong.length >= 3 ? f.wrong : [...f.wrong, ...siblings(ch, f)];
    if (form === 'blank' || form === 'q') {
      const o = optsWith(R, f.ans, wrong);
      return { ...base, key: `${f.id}:${form}`, type: 'mcq', prompt: form === 'q' ? f.q : cap((f.pre + '____' + f.post).trim()), ...o };
    }
    if (form === 'tfT') return { ...base, key: `${f.id}:tfT`, type: 'tf', prompt: f.text, ans: true };
    if (form === 'tfF') {
      const w = R.pick(f.wrong.length ? f.wrong : wrong);
      return { ...base, key: `${f.id}:tfF:${w}`, type: 'tf', prompt: cap((f.pre + w + f.post).trim()), ans: false, fix: f.text };
    }
    if (form === 'type') return { ...base, key: `${f.id}:type`, type: 'type', prompt: f.q || cap((f.pre + '____' + f.post).trim()), accept: [f.ans, ...(f.alt || [])], answerText: f.ans, hintLen: f.ans.length };
  }
  if (f.kind === 'pair') {
    const s = f.set;
    base.look = [fill(s.say || '{l}: {r}', { l: f.l, r: f.r })];
    const others = s.pairs.filter((p) => p[0] !== f.l);
    if (form === 'match') {
      const pick = [[f.l, f.r], ...R.sample(others, Math.min(3, others.length))];
      const fids = pick.map((p) => `${chId}.${f.part}.p${lookPart.sets.indexOf(s)}.${s.pairs.findIndex((q) => q[0] === p[0])}`);
      return { ...base, fids, key: `${f.id}:match:${pick.map((p) => p[0]).sort().join('/')}`, type: 'match', prompt: s.matchq || tx(base.lang).match + s.name, pairs: pick, look: pick.map((p) => fill(s.say || '{l}: {r}', { l: p[0], r: p[1] })) };
    }
    if (form === 'askR') return { ...base, key: `${f.id}:askR`, type: 'mcq', prompt: cap(fill(s.ask, { l: f.l })), ...optsWith(R, f.r, others.map((p) => p[1]).concat(s.extraR || [])) };
    if (form === 'askL') return { ...base, key: `${f.id}:askL`, type: 'mcq', prompt: cap(fill(s.askl, { r: f.r })), ...optsWith(R, f.l, others.map((p) => p[0])) };
    if (form === 'tfP') {
      const fake = R() < 0.5 && others.length ? R.pick(others) : null;
      if (!fake) return { ...base, key: `${f.id}:tfP:T`, type: 'tf', prompt: cap(fill(s.say, { l: f.l, r: f.r })), ans: true };
      return { ...base, key: `${f.id}:tfP:${fake[1]}`, type: 'tf', prompt: cap(fill(s.say, { l: f.l, r: fake[1] })), ans: false, fix: cap(fill(s.say, { l: f.l, r: f.r })) };
    }
  }
  if (f.kind === 'sort') {
    const s = f.set;
    const cats = Object.keys(s.cats);
    base.look = [fill(s.say || '{i}: {c}', { i: f.item, c: f.cat })];
    if (form === 'sort') {
      const bins = cats.length > 3 ? [f.cat, ...R.sample(cats.filter((c) => c !== f.cat), 2)] : cats;
      const pool = bins.flatMap((c) => s.cats[c].map((it) => ({ t: it, bin: c })));
      const chosen = [{ t: f.item, bin: f.cat }, ...R.sample(pool.filter((p) => p.t !== f.item), Math.min(5, pool.length - 1))];
      // make sure at least two bins are used
      const items = R.shuffle(chosen);
      const fids = items.map((it) => `${chId}.${f.part}.s${lookPart.sets.indexOf(s)}.${it.bin}.${s.cats[it.bin].indexOf(it.t)}`);
      return { ...base, fids, key: `${f.id}:sort:${items.map((i) => i.t).sort().join('/')}`, type: 'sort', prompt: s.sortq || tx(base.lang).sort + s.name, bins, items: items.map((i) => ({ t: i.t, bin: bins.indexOf(i.bin) })), look: items.map((i) => fill(s.say || '{i}: {c}', { i: i.t, c: i.bin })) };
    }
    if (form === 'which') {
      const wrong = cats.filter((c) => c !== f.cat).flatMap((c) => s.cats[c]);
      return { ...base, key: `${f.id}:which`, type: 'mcq', prompt: cap(fill(s.ask, { c: f.cat })), ...optsWith(R, f.item, wrong) };
    }
    if (form === 'tfS') {
      const other = cats.filter((c) => c !== f.cat);
      const lie = R() < 0.5 && other.length ? R.pick(other) : null;
      return lie
        ? { ...base, key: `${f.id}:tfS:${lie}`, type: 'tf', prompt: cap(fill(s.say, { i: f.item, c: lie })), ans: false, fix: cap(fill(s.say, { i: f.item, c: f.cat })) }
        : { ...base, key: `${f.id}:tfS:T`, type: 'tf', prompt: cap(fill(s.say, { i: f.item, c: f.cat })), ans: true };
    }
  }
  if (f.kind === 'step') {
    const s = f.set;
    base.look = s.steps.map((x, k) => `${k + 1}. ${x}`);
    if (form === 'order') {
      const n = Math.min(s.steps.length, 4 + (R() < 0.4 ? 1 : 0));
      const start = Math.max(0, Math.min(f.k - R.int(0, n - 1), s.steps.length - n));
      const seq = s.steps.slice(start, start + n);
      const fids = seq.map((_, j) => `${chId}.${f.part}.o${lookPart.sets.indexOf(s)}.${start + j}`);
      return { ...base, fids, key: `${f.id}:order:${start}:${n}`, type: 'order', prompt: s.orderq || tx(base.lang).order + s.name, seq };
    }
    if (form === 'after') return { ...base, key: `${f.id}:after`, type: 'mcq', prompt: tx(base.lang).after(s.name, f.step), ...optsWith(R, s.steps[f.k + 1], s.steps.filter((_, j) => j !== f.k + 1 && j !== f.k)) };
    if (form === 'before') return { ...base, key: `${f.id}:before`, type: 'mcq', prompt: tx(base.lang).before(s.name, f.step), ...optsWith(R, s.steps[f.k - 1], s.steps.filter((_, j) => j !== f.k - 1 && j !== f.k)) };
  }
  if (f.kind === 'word') {
    const T = tx(f.lang);
    base.lang = f.lang;
    base.look = [f.m ? `${f.w}: ${f.m}` : f.w];
    if (form === 'hear') {
      const w = R.sample(variants(f.w, f.lang), 3);
      return { ...base, key: `${f.id}:hear:${w.join('/')}`, type: 'mcq', prompt: T.hear + (f.m ? ` (${f.m})` : ''), audio: f.w, ...optsWith(R, f.w, w) };
    }
    if (form === 'spell') {
      const parts = splitWord(f.w, f.lang);
      const want = Math.min(3, Math.max(2, Math.round(parts.length / 3)));
      let extra = R.sample(uniq(variants(f.w, f.lang).flatMap((v) => splitWord(v, f.lang)).filter((t) => !parts.includes(t))), want);
      if (extra.length < want) extra = extra.concat(R.sample(uniq(f.set.words.map((x) => (typeof x === 'string' ? x : x.w)).filter((x) => x !== f.w).flatMap((x) => splitWord(x, f.lang)).filter((t) => !parts.includes(t) && !extra.includes(t))), want - extra.length));
      return { ...base, key: `${f.id}:spell`, type: 'tiles', prompt: T.spell + (f.m ? ` (${f.m})` : ''), audio: f.w, answerText: f.w, tiles: R.shuffle([...parts, ...extra]), need: parts.length };
    }
    if (form === 'speak') return { ...base, key: `${f.id}:speak`, type: 'speak', prompt: T.speak, word: f.w, hint: f.m, accept: [f.w, ...f.alt], answerText: f.w };
  }
  if (f.kind === 'gen') {
    const lvl = cs ? cs.lvl : 1;
    const q = GENS[f.gen](R, lvl);
    return { ...base, ...q, key: `${f.id}:${q.key || ''}`, look: q.look || (lookPart.lines || []).slice(0, 2) };
  }
  return null;
}

/* ------------------------------------------------------------ picking --- */
/**
 * Picks the next question for a school sub-session.
 * sess = { chapters: [chId], part: {ch, pi} | null (the part just read), asked: Set(keys), since: Map(fid -> n at miss), n }
 */
/** A maths generator fact can come back up to this many times in one sub-session, each time with new numbers. */
export const GEN_MAX = 4;
export function pickQuestion(ix, school, sess, today, R = rng(Date.now() >>> 0)) {
  const readFacts = (chId) => {
    const ch = ix.chapters.get(chId); const cs = chState(school, chId);
    return ch ? ch.facts.filter((f) => partRead(cs, f.part)) : [];
  };
  const tryFact = (f) => {
    if (!f) return null;
    const cs = chState(school, f.ch);
    for (let t = 0; t < 4; t++) {
      const form = chooseForm(f, cs, cs.lvl, R);
      if (!form) return null;
      const q = buildQuestion(ix, f.ch, f, form, R, cs);
      if (q && !sess.asked.has(q.key)) return q;
    }
    return null;
  };
  const capped = (f) => f && f.kind === 'gen' && (sess.gn ? sess.gn[f.id] || 0 : 0) >= GEN_MAX; // a maths generator asked enough times today
  // 1. a fact missed earlier in this sub-session, after 3 other questions
  for (const [fid, at] of sess.since) {
    if (sess.n - at >= 3) { const f = ix.facts.get(fid); sess.since.delete(fid); const q = capped(f) ? null : tryFact(f); if (q) return { ...q, why: 'again' }; }
  }
  // 2-4 go chapter by chapter, starting with the chapter she was NOT asked last, so the two
  // chapters of a session take turns (1 Jan 2027: one big EVS part used to fill the whole session).
  // In each chapter: a part just read (each of its facts once), then school mistakes due today
  // (separate from the Olympiad box), then revision of facts not yet asked in this round.
  const parts = [...(sess.parts || []), ...(sess.part && !(sess.parts || []).some((x) => x.ch === sess.part.ch && x.pi === sess.part.pi) ? [sess.part] : [])];
  const order = R.shuffle(sess.chapters.slice());
  order.sort((x, y) => (x === sess.lastCh) - (y === sess.lastCh) || (sess.per[x] ? sess.per[x].t : 0) - (sess.per[y] ? sess.per[y].t : 0));
  const genOk = (f) => f.kind === 'gen' && !capped(f); // maths: the same kind again, with new numbers
  const fresh = (f) => !sess.used.has(f.id) || genOk(f);
  for (const chId of order) {
    const ch = ix.chapters.get(chId); if (!ch) continue;
    for (const pt of parts.filter((x) => x.ch === chId)) {
      const pool = ch.facts.filter((f) => f.part === pt.pi && !sess.used.has(f.id) && !capped(f));
      if (pool.length) { const q = tryFact(R.pick(pool)); if (q) return { ...q, why: 'new' }; }
    }
    const due = Object.entries(school.m).filter(([fid, m]) => m[1] <= today && ix.facts.has(fid) && ix.facts.get(fid).ch === chId && !sess.used.has(fid) && !capped(ix.facts.get(fid)));
    if (due.length && R() < 0.6) { const q = tryFact(ix.facts.get(R.pick(due)[0])); if (q) return { ...q, why: 'fix' }; }
    const cs = chState(school, chId);
    const firstOf = (pool) => { for (const f of R.shuffle(pool)) { const q = tryFact(f); if (q) return q; } return null; };
    let pool = readFacts(chId).filter((f) => !getC(cs.dn, f.idx) && fresh(f));
    let q = pool.length ? firstOf(pool) : null;
    if (!q && readFacts(chId).length) {
      // round complete, or what is left of it gives no new question today: start the next round
      if (readFacts(chId).every((f) => getC(cs.dn, f.idx)) || pool.length) { cs.cy++; cs.dn = ''; }
      pool = readFacts(chId).filter((f) => !getC(cs.dn, f.idx) && fresh(f));
      q = pool.length ? firstOf(pool) : null;
    }
    if (q) return { ...q, why: 'revise' };
  }
  return null;
}

/* ----------------------------------------------------------- recording --- */
/** Record an answer: forms used, round progress, levels, separate school mistakes. */
export function recordSchool(ix, school, q, correct, today, sess, { self = false } = {}) {
  const cs = chState(school, q.ch);
  if (!self) { cs.tot++; if (correct) cs.cor++; }
  cs.last = today;
  if (!school.sj) school.sj = {};
  if (q.subject) school.sj[q.subject] = today;
  for (const fid of q.fids) {
    const f = ix.facts.get(fid);
    if (!f) continue;
    const fc = chState(school, f.ch);
    fc.dn = setC(fc.dn, f.idx, 1);
    fc.fu = setC(fc.fu, f.idx, getC(fc.fu, f.idx) | (FORM_BITS[q.form] || 1));
    if (sess) { sess.used.add(fid); if (f.kind === 'gen') { sess.gn = sess.gn || {}; sess.gn[fid] = (sess.gn[fid] || 0) + 1; } }
  }
  if (sess) sess.lastCh = q.ch;
  const main = q.fids[0];
  const m = school.m[main];
  if (self) { if (sess) { sess.asked.add(q.key); sess.n++; } return; } // "I said it": counted as asked, never moves levels or mistakes
  if (!correct) {
    school.m[main] = [0, addDays(today, 1), (m ? m[2] : 0) + 1];
    if (sess) sess.since.set(main, sess.n);
  } else if (m) {
    // fixed after two correct answers on separate days (1 day, then 3 days)
    if (m[0] >= 1) delete school.m[main];
    else school.m[main] = [1, addDays(today, 3), m[2]];
  }
  // keep the list short
  const keys = Object.keys(school.m);
  if (keys.length > 300) keys.sort((a, b) => (school.m[a][1] < school.m[b][1] ? -1 : 1)).slice(0, keys.length - 300).forEach((k) => delete school.m[k]);
  if (sess) { sess.asked.add(q.key); sess.n++; const p = sess.per[q.ch] || (sess.per[q.ch] = { c: 0, t: 0 }); p.t++; if (correct) p.c++; }
}

/** At the end of a sub-session: chapter levels move as in Revision Nest. Returns chapters that went up. */
export function closeSession(school, sess) {
  const ups = [];
  for (const [chId, p] of Object.entries(sess.per)) {
    const cs = chState(school, chId);
    cs.att++;
    if (p.t >= 3) {
      const acc = p.c / p.t;
      if (acc >= 0.8 && cs.lvl < 3) { cs.lvl++; ups.push(chId); } else if (acc <= 0.4 && cs.lvl > 1) cs.lvl--;
    }
  }
  school.n++;
  return ups;
}

export function newSess(chapters) { return { chapters, part: null, parts: [], lastCh: null, gn: {}, asked: new Set(), used: new Set(), since: new Map(), n: 0, per: {} }; }

/** Chapters for today's sub-session: two subjects, the ones least recently answered first; in each, the weakest or longest-unseen ticked chapter. */
export function chooseChapters(ix, school, focus, today, R = rng(Date.now() >>> 0), n = 2) {
  const ids = focus.filter((id) => ix.chapters.has(id));
  const scored = ids.map((id) => {
    const cs = chState(school, id); const ch = ix.chapters.get(id);
    const acc = cs.tot ? cs.cor / cs.tot : 0.5;
    const stale = cs.last ? Math.min(7, Math.max(0, (Date.parse(today) - Date.parse(cs.last)) / 86400000)) / 7 : 1;
    const unread = nextUnread(ch, cs) !== null ? 0.6 : 0;
    // an open Revision Nest mistake brings its chapter up sooner, until she has answered 10 questions in it here
    const rnOpen = school.rn && school.rn.mistakes && (cs.tot - ((school.rn.base || {})[id] || 0)) < 10 ? school.rn.mistakes.filter((x) => x.chapter === id).length : 0;
    const misses = Object.keys(school.m).filter((k) => k.startsWith(id + '.')).length + rnOpen;
    return { id, subject: ch.subject, v: (1 - acc) * 2 + stale + unread + Math.min(misses, 4) * 0.2 + R() * 0.5 };
  }).sort((a, b) => b.v - a.v);
  // Subjects take turns across days (1 Jan 2027): the subject she answered longest ago here comes
  // first (never answered here = first of all), ties by its best chapter; then the best chapter of each.
  const sj = school.sj || {};
  const best = new Map();
  for (const s of scored) if (!best.has(s.subject)) best.set(s.subject, s);
  const subjects = [...best.keys()].sort((a, b) => ((sj[a] || '') < (sj[b] || '') ? -1 : (sj[a] || '') > (sj[b] || '') ? 1 : best.get(b).v - best.get(a).v));
  const out = subjects.slice(0, n).map((x) => best.get(x));
  for (const s of scored) { if (out.length >= n) break; if (!out.includes(s)) out.push(s); }
  return out.map((s) => s.id);
}

/* ------------------------------------------------------------ marking --- */
export function normText(s) {
  return String(s || '').toLowerCase().normalize('NFC').replace(/[.,!?;:'"()]/g, '').replace(/\s+/g, ' ').trim();
}
/** Typed answer: exact after tidying, or one letter off for words of 6+ letters. */
export function typedOk(given, accept) {
  const g = normText(given);
  return accept.some((a) => { const t = normText(a); return g === t || (t.length >= 6 && lev(g, t) <= 1); });
}
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/* ------------------------------------------------- spellings and tiles --- */
const HI_SWAP = [['ि', 'ी'], ['ी', 'ि'], ['ु', 'ू'], ['ू', 'ु'], ['े', 'ै'], ['ै', 'े'], ['ो', 'ौ'], ['ौ', 'ो'], ['ं', 'ँ'], ['ँ', 'ं'], ['श', 'स'], ['स', 'श'], ['ष', 'श'], ['ब', 'व'], ['व', 'ब'], ['ण', 'न'], ['न', 'ण'], ['ड़', 'ड'], ['ढ़', 'ढ'], ['ृ', 'ि'], ['इ', 'ई'], ['ई', 'इ'], ['उ', 'ऊ'], ['ऊ', 'उ']];
const EN_SWAP = [['ee', 'ea'], ['ea', 'ee'], ['ie', 'ei'], ['ei', 'ie'], ['ph', 'f'], ['ck', 'k'], ['c', 'k'], ['k', 'c'], ['s', 'c'], ['tion', 'shun'], ['ou', 'ow'], ['ow', 'ou'], ['ai', 'ay'], ['ay', 'ai'], ['oa', 'o'], ['er', 'ar'], ['ar', 'er'], ['y', 'ie'], ['le', 'el'], ['a', 'e'], ['e', 'a'], ['i', 'e'], ['o', 'u'], ['u', 'o']];
/** Wrong spellings of a word, one change each (a vowel sign, a doubled letter, a look-alike letter). */
export function variants(w, lang = 'en') {
  const out = new Set();
  const swaps = lang === 'hi' ? HI_SWAP : EN_SWAP;
  for (const [a, b] of swaps) {
    let i = w.indexOf(a);
    while (i >= 0) { out.add(w.slice(0, i) + b + w.slice(i + a.length)); i = w.indexOf(a, i + 1); }
  }
  if (lang !== 'hi') {
    for (let i = 1; i < w.length; i++) if (w[i] === w[i - 1] && /[a-z]/.test(w[i])) out.add(w.slice(0, i) + w.slice(i + 1)); // drop a double letter
    for (let i = 1; i < w.length - 1; i++) if (/[bcdfglmnprst]/.test(w[i]) && /[aeiou]/.test(w[i - 1]) && w[i + 1] !== w[i] && /[aeiouy]/.test(w[i + 1])) { out.add(w.slice(0, i + 1) + w[i] + w.slice(i + 1)); break; } // double a letter
    if (/e$/.test(w) && w.length > 3) out.add(w.slice(0, -1));
  }
  out.delete(w);
  return [...out].filter((v) => v && v.trim() && !/^\s|\s$/.test(v) && v.replace(/\s/g, '').length >= 2);
}
/** Split a word into tiles: letters in English, written syllables (aksharas) in Hindi. */
export function splitWord(w, lang = 'en') {
  if (lang !== 'hi') return [...w.replace(/\s+/g, ' ')].filter((c) => c !== ' ');
  // akshara: a consonant cluster (joined by ्) with its vowel sign and nasal marks, or a vowel letter
  const re = /(?:[\u0915-\u0939\u0958-\u095F]\u093C?\u094D)*[\u0915-\u0939\u0958-\u095F]\u093C?[\u093E-\u094C\u0962\u0963]?[\u0901\u0902\u0903]?|[\u0904-\u0914\u0960\u0961][\u0901\u0902\u0903]?|\S/gu;
  return (w.replace(/\s+/g, '').match(re) || []);
}
