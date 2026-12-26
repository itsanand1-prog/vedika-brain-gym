// Olympiad engine: item pool, per-topic rating (Elo), item selection near
// 70-80% predicted success, and the mistake box (returns after 1, 3, 7, 14 days).
import { rng, newSeed, R, todayIST, addDays } from '../util.js';
import { TEMPLATES } from './templates.js';
import { FIGURE_GENS } from './figures.js';
import { app, flaggedSet, weekCounter } from '../state.js';

const START_RATING = 1100;
const TARGET_P = 0.75;
const INTERVALS = [1, 3, 7, 14];
const SEEN_KEEP = 400;

let BANK = [];
let BANK_BY_ID = new Map();
const TPL = new Map(TEMPLATES.map((t) => [t.id, t]));
const FIG = new Map(FIGURE_GENS.map((t) => [t.id, t]));

export async function loadBank(base = './data/bank/') {
  if (BANK.length) return BANK;
  try {
    const idx = await (await fetch(base + 'index.json')).json();
    const parts = await Promise.all(idx.files.map((f) => fetch(base + f.file).then((r) => r.json())));
    BANK = parts.flat();
  } catch (e) {
    console.warn('Question bank could not load; using templates only.', e);
    BANK = [];
  }
  BANK_BY_ID = new Map(BANK.map((q) => [q.id, q]));
  return BANK;
}
export function setBankForTests(items) { BANK = items; BANK_BY_ID = new Map(items.map((q) => [q.id, q])); }

const itemRating = (diff) => 800 + 100 * diff;
export const predict = (r, diff) => 1 / (1 + 10 ** ((itemRating(diff) - r) / 400));

/** Build a full item from its id: bank id, T:template:seed or F:figure:seed. */
export function materialise(qid) {
  if (qid.startsWith('T:') || qid.startsWith('F:')) {
    const [kind, gid, seed] = qid.split(':');
    const g = (kind === 'T' ? TPL : FIG).get(gid);
    if (!g) return null;
    const out = g.gen.call(g, rng(Number(seed)));
    return { id: qid, paper: g.topic.split('.')[0], section: g.topic.split('.')[1], topic: g.topic, cls: g.cls, diff: g.diff, source: kind === 'T' ? 'template' : 'figure', svgOpts: !!out.svgOpts, ...out };
  }
  const b = BANK_BY_ID.get(qid);
  if (!b) return null;
  // Written items are plain text only: no markup is ever taken from the bank files.
  return { id: b.id, paper: b.paper, section: b.section, topic: b.topic, cls: b.cls, diff: b.diff, q: String(b.q), opts: b.opts.map(String), ans: b.ans, exp: String(b.exp), source: 'bank' };
}

function topicsIndex() {
  const idx = new Map();
  const add = (topic, entry) => { if (!idx.has(topic)) idx.set(topic, []); idx.get(topic).push(entry); };
  for (const q of BANK) add(q.topic, { kind: 'bank', id: q.id, diff: q.diff, cls: q.cls });
  for (const t of TEMPLATES) add(t.topic, { kind: 'T', id: t.id, diff: t.diff, cls: t.cls });
  for (const f of FIGURE_GENS) add(f.topic, { kind: 'F', id: f.id, diff: f.diff, cls: f.cls });
  return idx;
}

const ratingOf = (topic) => (app.state.ratings[topic] ? app.state.ratings[topic].r : START_RATING);

function topicWeight(topic) {
  const r = app.state.ratings[topic];
  const sec = topic.split('.')[1];
  let w = 1;
  if (!r) w *= 1.6;                                   // not tried yet: bring it in
  else w *= 1 + Math.max(0, (START_RATING + 50 - r.r) / 150); // weak topics weighted up
  if (sec === 'ACH') {
    const avg = averageRating(topic.split('.')[0]);
    w *= avg >= 1150 ? 0.6 : 0.15;                    // Achievers once the basics are steady
  }
  return w;
}
function averageRating(paper) {
  const vs = Object.entries(app.state.ratings).filter(([k]) => k.startsWith(paper + '.') && !k.includes('.ACH.')).map(([, v]) => v.r);
  return vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : START_RATING;
}

function weightedPick(entries, weightFn) {
  const ws = entries.map(weightFn);
  const tot = ws.reduce((a, b) => a + b, 0);
  let x = R() * tot;
  for (let i = 0; i < entries.length; i++) { x -= ws[i]; if (x <= 0) return entries[i]; }
  return entries[entries.length - 1];
}

/** Choose one item for a topic, near 75% predicted success, avoiding recent repeats. */
function chooseInTopic(topic, idx, exclude, minDiff = 0) {
  const flagged = flaggedSet();
  const seen = new Set(app.state.seen);
  const r = ratingOf(topic);
  const cls4 = R() < 0.6; // Level 1 mix: 60% current class, 40% previous class
  let cands = idx.get(topic).filter((e) => e.kind !== 'bank' || (!seen.has(e.id) && !flagged.has(e.id) && !exclude.has(e.id) && !app.state.mistakes[e.id]));
  if (!cands.length) cands = idx.get(topic).filter((e) => e.kind !== 'bank' || (!flagged.has(e.id) && !exclude.has(e.id)));
  if (minDiff) { const hard = cands.filter((e) => e.diff >= minDiff); if (hard.length) cands = hard; }
  if (!cands.length) return null;
  const clsMatch = cands.filter((e) => (cls4 ? e.cls === 4 : e.cls === 3));
  if (clsMatch.length) cands = clsMatch;
  // prefer written items when available (they cover what templates cannot), then closeness to target
  cands.sort((a, b) => Math.abs(predict(r, a.diff) - TARGET_P) - Math.abs(predict(r, b.diff) - TARGET_P) || (a.kind === 'bank' ? -1 : 1) - (b.kind === 'bank' ? -1 : 1));
  const best = cands.filter((c) => Math.abs(predict(r, c.diff) - TARGET_P) <= Math.abs(predict(r, cands[0].diff) - TARGET_P) + 0.08);
  const e = R.pick(best);
  const qid = e.kind === 'bank' ? e.id : `${e.kind}:${e.id}:${newSeed()}`;
  return materialise(qid);
}

/**
 * Pick n new items, interleaving topics and mixing IMO and NSO (about 60:40).
 * opts.papers limits papers; opts.sections limits sections (for mocks).
 */
export function pickNew(n, opts = {}) {
  const idx = topicsIndex();
  let topics = [...idx.keys()];
  if (opts.papers) topics = topics.filter((t) => opts.papers.includes(t.split('.')[0]));
  if (opts.sections) topics = topics.filter((t) => opts.sections.includes(t.split('.').slice(0, 2).join('.')));
  const out = [];
  const used = new Set();
  let lastTopic = null, lastPaper = null, run = 0;
  let guard = 0;
  while (out.length < n && guard++ < n * 20) {
    let paper;
    const papers = [...new Set(topics.map((t) => t.split('.')[0]))];
    if (papers.length === 1) paper = papers[0];
    else { paper = R() < 0.6 ? 'IMO' : 'NSO'; if (paper === lastPaper && run >= 2) paper = paper === 'IMO' ? 'NSO' : 'IMO'; }
    const pool = topics.filter((t) => t.startsWith(paper + '.') && t !== lastTopic);
    if (!pool.length) break;
    const topic = weightedPick(pool, topicWeight);
    const item = chooseInTopic(topic, idx, used);
    if (!item) continue;
    used.add(item.id);
    out.push(item);
    run = paper === lastPaper ? run + 1 : 1;
    lastPaper = paper; lastTopic = topic;
  }
  return out;
}

/** Items from a chapter's topics, rotating through the topics; minDiff for the gold challenge. */
export function pickTopics(topics, n, minDiff = 0) {
  const idx = topicsIndex();
  const avail = topics.filter((t) => idx.has(t));
  const out = [];
  const used = new Set();
  let guard = 0;
  let order = R.shuffle(avail);
  while (out.length < n && avail.length && guard++ < n * 10) {
    if (!order.length) order = R.shuffle(avail);
    const item = chooseInTopic(order.shift(), idx, used, minDiff);
    if (item && !used.has(item.id)) { used.add(item.id); out.push(item); }
  }
  return out;
}

/** SOF Level 1 paper layout for a full mock. */
export const MOCK_LAYOUT = {
  IMO: [['IMO.LR', 10, 1], ['IMO.MR', 10, 1], ['IMO.EM', 10, 1], ['IMO.ACH', 5, 2]],
  NSO: [['NSO.LR', 5, 1], ['NSO.SCI', 25, 1], ['NSO.ACH', 5, 2]],
};
export function buildMock(paper) {
  const items = [];
  for (const [sec, count, marks] of MOCK_LAYOUT[paper]) {
    const part = pickNew(count, { sections: [sec] });
    part.forEach((q) => (q.marks = marks));
    items.push(...part);
  }
  return items;
}

/** Items due from the mistake box today, oldest due first. */
export function dueMistakes(limit = 8) {
  const today = todayIST();
  return Object.entries(app.state.mistakes)
    .filter(([, m]) => m.due <= today)
    .sort((a, b) => (a[1].due < b[1].due ? -1 : 1))
    .slice(0, limit)
    .map(([qid]) => materialise(qid))
    .filter(Boolean)
    .filter((q) => !flaggedSet().has(q.id));
}

/** Update rating, seen list and mistake box after an answer. Returns events. */
export function recordAnswer(item, correct, mode) {
  const s = app.state;
  const ev = [];
  if (mode !== 'mock') {
    const cur = s.ratings[item.topic] || { r: START_RATING, n: 0 };
    if (!s.ratings[item.topic]) ev.push({ type: 'newTopic', topic: item.topic });
    const p = predict(cur.r, item.diff);
    const k = cur.n < 10 ? 40 : 24;
    cur.r = Math.round((cur.r + k * ((correct ? 1 : 0) - p)) * 10) / 10;
    cur.n += 1;
    s.ratings[item.topic] = cur;
  }
  if (!item.id.startsWith('T:') && !item.id.startsWith('F:')) {
    s.seen = s.seen.filter((x) => x !== item.id).concat(item.id).slice(-SEEN_KEEP);
  }
  const today = todayIST();
  const m = s.mistakes[item.id];
  if (mode === 'review' && m) {
    if (correct) {
      m.wins = (m.wins || 0) + 1;
      if (m.wins >= 2) { delete s.mistakes[item.id]; ev.push({ type: 'retired' }); weekCounter('mRetired'); s.rewards.counters.retired = (s.rewards.counters.retired || 0) + 1; }
      else { m.box = Math.min(INTERVALS.length - 1, (m.box || 0) + 1); m.due = addDays(today, INTERVALS[m.box]); }
    } else { m.box = 0; m.wins = 0; m.due = addDays(today, INTERVALS[0]); m.misses = (m.misses || 1) + 1; }
  } else if (!correct) {
    // misses: how many times this question has been got wrong (the first miss put it in the box)
    s.mistakes[item.id] = { box: 0, wins: 0, due: addDays(today, INTERVALS[0]), added: m ? m.added : today, topic: item.topic, misses: m ? (m.misses || 1) + 1 : 1 };
    weekCounter('mAdded');
  }
  s.rewards.counters.answered = (s.rewards.counters.answered || 0) + 1;
  return ev;
}
