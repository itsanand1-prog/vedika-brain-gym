// Balanced progress for pet growth.
// From the Fledgling stage on, the bird grows to its next stage only when the
// session count is met AND, since the bird last grew, Vedika has shown progress
// in all five areas below. Progress in a game area = a new best level in any
// game of that area (or, for a game already at its top level, playing it again).
// Progress in Olympiad = a higher average rating in IMO maths and in NSO science
// than when the bird last grew. A mark, once earned, stays until the bird grows.
import { app } from './state.js';

// The game registry fills this in (games/index.js), so this module imports no games
// and rewards.js can import it without an import cycle.
let GAME = {};
export function registerGames(g) { GAME = g; }

export const GATE_FROM = 3;      // stage index of Fledgling (7 sessions)
export const RATING_STEP = 15;   // rating points above the mark that count as "higher"
const RATING_CEILING = 1500;     // above this, 10 answers in the paper count instead
const CEILING_ANSWERS = 10;

export const AREAS = [
  { id: 'memory', icon: '🧠', name: 'Memory', games: ['skysteps', 'numberecho', 'whichsecond', 'pairs', 'gardenorders'] },
  { id: 'focus', icon: '🎯', name: 'Focus', games: ['starcatcher', 'quickspot', 'stopgo', 'earspy'] },
  { id: 'flex', icon: '🔀', name: 'Flexible thinking', games: ['switchtrail', 'clocklab', 'steplink'] },
  { id: 'puzzles', icon: '🧩', name: 'Puzzles', games: ['logicgrid', 'beaverlab', 'sudoku', 'takeaway'] },
  { id: 'olympiad', icon: '✏️', name: 'Olympiad', papers: ['IMO', 'NSO'] },
];
const PAPER_NAME = { IMO: 'maths', NSO: 'science' };

function paperStats(state, paper) {
  const vs = Object.entries(state.ratings || {}).filter(([k]) => k.startsWith(paper + '.') && !k.includes('.ACH.')).map(([, v]) => v);
  if (!vs.length) return { avg: 0, n: 0 };
  return { avg: vs.reduce((a, v) => a + v.r, 0) / vs.length, n: vs.reduce((a, v) => a + (v.n || 0), 0) };
}

/** A fresh mark: the levels and ratings to beat, taken when the bird grows. */
export function snapshot(state = app.state, date = '') {
  const levels = {};
  for (const [id, lv] of Object.entries(state.levels || {})) levels[id] = { best: lv.best || 1, plays: lv.plays || 0 };
  const papers = {};
  for (const p of ['IMO', 'NSO']) papers[p] = paperStats(state, p);
  return { since: date, base: { levels, papers }, done: {} };
}

function gameProgress(state, base, id) {
  const lv = state.levels[id];
  if (!lv) return false;
  const b = base.levels[id];
  if (!b) return true;                                   // first time playing this game
  if ((lv.best || 1) > b.best) return true;              // new best level
  const top = GAME[id] ? GAME[id].maxLevel : Infinity;
  return b.best >= top && (lv.plays || 0) > b.plays;     // already at the top: playing again counts
}

function paperProgress(state, base, paper) {
  const now = paperStats(state, paper);
  const b = base.papers[paper] || { avg: 0, n: 0 };
  if (!b.n) return now.n > 0 && now.avg >= 1100 + RATING_STEP;   // no rating yet at the mark
  if (now.avg >= b.avg + RATING_STEP) return true;
  return b.avg >= RATING_CEILING && now.n - b.n >= CEILING_ANSWERS;
}

/** Make sure the growth record exists (older saved states have none). */
// Kept inside state.rewards, because the data service stores only its listed state keys.
export function ensureGrowth(state = app.state) {
  const r = state.rewards;
  if (state.growth && !r.growth) r.growth = state.growth;   // older local copies
  delete state.growth;
  if (!r.growth && (r.petStage || 0) >= GATE_FROM) r.growth = snapshot(state, '');
  return r.growth || null;
}

/** Check all areas now and keep any newly earned marks. Returns the marks. */
export function noteProgress(state = app.state) {
  const g = ensureGrowth(state);
  if (!g) return null;
  for (const a of AREAS) {
    if (a.games) { if (!g.done[a.id] && a.games.some((id) => gameProgress(state, g.base, id))) g.done[a.id] = true; }
    else for (const p of a.papers) if (!g.done[p] && paperProgress(state, g.base, p)) g.done[p] = true;
  }
  return g.done;
}

/** Status of every area for the screens. */
export function areaStatus(state = app.state) {
  const done = noteProgress(state) || {};
  return AREAS.map((a) => {
    if (a.games) return { ...a, ok: !!done[a.id], parts: null };
    const parts = a.papers.map((p) => ({ paper: p, label: PAPER_NAME[p], ok: !!done[p] }));
    return { ...a, ok: parts.every((x) => x.ok), parts };
  });
}

export function allAreasDone(state = app.state) {
  return areaStatus(state).every((a) => a.ok);
}

/**
 * The stage the bird may reach now. Below Fledgling, sessions alone decide.
 * From Fledgling on, at most one stage at a time and only when all areas are done.
 */
export function allowedStage(state, sessionStage) {
  const cur = state.rewards.petStage || 0;
  if (sessionStage <= cur) return cur;                   // never shrinks
  if (sessionStage <= GATE_FROM) return sessionStage;
  if (cur < GATE_FROM) return GATE_FROM;                 // reach Fledgling first; the gate starts there
  return allAreasDone(state) ? cur + 1 : cur;
}

/** Start a new mark after the bird grows to or past Fledgling. */
export function startNewMark(state, date) {
  delete state.growth;
  state.rewards.growth = snapshot(state, date);
}

/** Games of an area, by name, for the hint line. */
export function areaGames(a) {
  return (a.games || []).map((id) => GAME[id]?.name).filter(Boolean);
}
