// Stars, streak, badges, pet growth and specific praise.
// Rewards follow effort and showing up, never rank or raw score.
import { app, touch } from './state.js';
import { todayIST, addDays, weekday, mondayOf, R } from './util.js';
import { stageFor, petSessions, TOP_STAGE, NEXT_PETS, PETS, petKind } from './pet.js';
import { noteProgress, allowedStage, startNewMark, GATE_FROM } from './progress.js';
import { BRIDGE_IDS, MACHINE_IDS, SOUND_SHAPE_IDS } from './builds/specs.js';

export const BADGES = [
  { id: 'first', icon: '🥚', name: 'First session', test: (r) => r.sessionsDone >= 1 },
  { id: 's10', icon: '🌱', name: '10 sessions', test: (r) => r.sessionsDone >= 10 },
  { id: 's30', icon: '🌳', name: '30 sessions', test: (r) => r.sessionsDone >= 30 },
  { id: 's100', icon: '🏔️', name: '100 sessions', test: (r) => r.sessionsDone >= 100 },
  { id: 'streak6', icon: '🔥', name: 'One full week', test: (r) => r.bestStreak >= 6 },
  { id: 'streak24', icon: '🌟', name: '4-week streak', test: (r) => r.bestStreak >= 24 },
  { id: 'span6', icon: '🧠', name: 'Held 6 steps', test: (r, s) => maxSpan(s) >= 6 },
  { id: 'span8', icon: '🚀', name: 'Held 8 steps', test: (r, s) => maxSpan(s) >= 8 },
  { id: 'twoback', icon: '⭐', name: 'First 2-back', test: (r, s) => (s.levels.starcatcher?.best || 0) >= 4 },
  { id: 'allgames', icon: '🎮', name: 'Tried 8 games', test: (r, s) => Object.keys(s.levels).length >= 8 },
  { id: 'fix10', icon: '🔧', name: '10 mistakes fixed', test: (r) => (r.counters.retired || 0) >= 10 },
  { id: 'fix50', icon: '🛠️', name: '50 mistakes fixed', test: (r) => (r.counters.retired || 0) >= 50 },
  { id: 'q100', icon: '📘', name: '100 questions', test: (r) => (r.counters.answered || 0) >= 100 },
  { id: 'q500', icon: '📚', name: '500 questions', test: (r) => (r.counters.answered || 0) >= 500 },
  { id: 'imoall', icon: '➗', name: 'Every IMO topic tried', test: (r, s) => topicsTried(s, 'IMO') >= 20 },
  { id: 'nsoall', icon: '🔬', name: 'Every NSO topic tried', test: (r, s) => topicsTried(s, 'NSO') >= 15 },
  { id: 'minitest', icon: '⏱️', name: 'First mini-test', test: (r) => (r.counters.minitests || 0) >= 1 },
  { id: 'mock', icon: '🏆', name: 'First full mock', test: (r) => (r.counters.mocks || 0) >= 1 },
  { id: 'gold1', icon: '🥇', name: 'First gold chapter', test: (r) => Object.values(r.learn?.ch || {}).some((c) => c.gold) },
  { id: 'gold10', icon: '👑', name: '10 gold chapters', test: (r) => Object.values(r.learn?.ch || {}).filter((c) => c.gold).length >= 10 },
  { id: 'puzzle5', icon: '💎', name: '5 treasure puzzles', test: (r) => Object.values(r.learn?.pz || {}).filter((p) => p.solved).length >= 5 },
  { id: 'detective', icon: '🕵️', name: 'Detective: a 4-child grid', test: (r) => (r.counters.lgBig || 0) >= 1 },
  { id: 'codebreaker', icon: '🦫', name: 'Code Breaker: 10 Beaver Lab puzzles', test: (r) => (r.counters.beaverlabSolved || 0) >= 10 },
  { id: 'bridges5', icon: '🌉', name: 'Bridge builder: 5 bridges built', test: (r, s) => builtCount(s, BRIDGE_IDS) >= 5 },
  { id: 'machines8', icon: '⚙️', name: 'Machine maker: 8 machines built', test: (r, s) => builtCount(s, MACHINE_IDS) >= 8 },
  { id: 'soundshape4', icon: '🎵', name: 'Sound and shape explorer: 4 builds', test: (r, s) => builtCount(s, SOUND_SHAPE_IDS) >= 4 },
  { id: 'master18', icon: '🏗️', name: 'Master maker: all 18 builds', test: (r, s) => builtCount(s, [...BRIDGE_IDS, 'tower', ...MACHINE_IDS, ...SOUND_SHAPE_IDS]) >= 18 },
  { id: 'strategist', icon: '♟️', name: 'Strategist: beat the bird at the top level', test: (r) => (r.counters.beatBirdTop || 0) >= 1 },
];

function maxSpan(s) {
  const span = (lv) => [0, 3, 4, 5, 6, 4, 7, 5, 8, 6, 9, 7, 8, 9][lv] || 0;
  return Math.max(span(s.levels.skysteps?.best || 0), span(s.levels.numberecho?.best || 0));
}
function builtCount(s, ids) { const cr = (s.builds && s.builds.cr) || {}; return ids.filter((id) => cr[id]).length; }
function topicsTried(s, paper) { return Object.keys(s.ratings).filter((t) => t.startsWith(paper + '.')).length; }

export function addStars(n) { app.state.rewards.stars += n; touch(); }
export function count(key, by = 1) { const c = app.state.rewards.counters; c[key] = (c[key] || 0) + by; }

/** Scheduled days are Monday to Saturday. */
function scheduledBetween(a, b) {
  // days strictly between a and b that are not Sundays
  const out = [];
  for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) if (weekday(d) !== 0) out.push(d);
  return out;
}

/** Called once a session's "Olympiad: new" block is finished. Returns events for praise. */
export function completeSessionDay() {
  const r = app.state.rewards;
  const today = todayIST();
  const ev = [];
  if (r.lastDay === today) return ev;
  if (!r.lastDay) r.streak = 1;
  else {
    const missed = scheduledBetween(r.lastDay, today);
    const paused = app.settings.streakPausedUntil || '';
    const unpaused = missed.filter((d) => !(paused && d <= paused));
    const wk = mondayOf(today);
    if (unpaused.length === 0) r.streak += 1;
    else if (unpaused.length === 1 && r.freezeWeek !== wk) { r.streak += 1; r.freezeWeek = wk; ev.push('freeze'); }
    else { r.streak = 1; ev.push('restart'); }
  }
  r.lastDay = today;
  r.bestStreak = Math.max(r.bestStreak, r.streak);
  r.sessionsDone += 1;
  const before = r.petStage;
  noteProgress(app.state);
  r.petStage = allowedStage(app.state, stageFor(petSessions(r)));
  if (r.petStage > before) {
    ev.push('grew');
    if (r.petStage >= GATE_FROM) startNewMark(app.state, today);
    if (r.petStage >= TOP_STAGE) ev.push('fullyGrown');
  } else if (stageFor(petSessions(r)) > r.petStage) ev.push('waitAreas');
  touch();
  return ev;
}

/* ------------------------------------------------------- next pet --- */
/** Animals she can pick next: those not raised yet, or all four once each has been raised. */
export function petChoices(r = app.state.rewards) {
  const had = new Set([petKind(r), ...(r.garden || []).map((g) => g.kind)]);
  const fresh = NEXT_PETS.filter((k) => !had.has(k));
  return fresh.length ? fresh : NEXT_PETS.slice();
}
export function canChoosePet(r = app.state.rewards) { return (r.petStage || 0) >= TOP_STAGE; }

/**
 * The fully grown pet moves to the Friends garden, wearing its things, and the new
 * baby starts at stage 0 with its own session count. Owned items, stars, streak,
 * badges, game levels and Olympiad ratings are untouched.
 */
export function chooseNextPet(kind) {
  const r = app.state.rewards;
  if (!canChoosePet(r) || !PETS[kind] || kind === 'bird') return false;
  r.garden = (r.garden || []).concat({ kind: petKind(r), wearing: { ...(r.wearing || {}) }, on: todayIST() });
  r.pet = { kind, start: r.sessionsDone };
  r.petStage = 0;
  delete r.growth;
  const keep = r.wearing || {};
  r.wearing = { bg: keep.bg || null, nest: keep.nest || null };
  touch();
  return true;
}

/** Award any newly earned badges; returns the new ones. */
export function checkBadges() {
  const r = app.state.rewards;
  const have = new Set(r.badges.map((b) => b.id));
  const fresh = BADGES.filter((b) => !have.has(b.id) && b.test(r, app.state));
  fresh.forEach((b) => r.badges.push({ id: b.id, on: todayIST() }));
  if (fresh.length) touch();
  return fresh;
}

/* ------------------------------------------------------------ praise --- */
// Specific, informative lines tied to what happened (Deci, Koestner and Ryan 1999).
const LINES = {
  levelUp: [
    'You reached level {lv} in {game} today.',
    '{game}: level {lv}. Your best ever.',
    'New best in {game}: level {lv}.',
    'Your focus took {game} up to level {lv}.',
  ],
  heldSteps: [
    'You held {n} steps in your head today.',
    '{n} steps remembered in a row. That takes focus.',
  ],
  steady: [
    'You kept trying in {game} even when it got harder.',
    'Hard levels mean your brain is stretching. You stayed with {game}.',
    'You played {game} carefully, one step at a time.',
  ],
  fixed: [
    'You fixed {n} old mistake{s} today.',
    'Mistake box: {n} question{s} you got wrong before are right now.',
    'You came back to an old mistake and got it right.',
  ],
  accuracy: [
    'You answered {r} of {n} Olympiad questions correctly.',
    '{r} right out of {n}. Each explanation you read helps the next one.',
  ],
  newTopic: [
    'You tried a new topic today: {topic}.',
    'First time on {topic}. Well tried.',
  ],
  streak: [
    'That is {n} session days in a row.',
    'Streak: {n} days. Showing up is the hard part, and you did it.',
  ],
  freeze: ['You missed one day, so your weekly freeze kept your streak safe.'],
  restart: ['A fresh streak starts today. Day 1 is the most important one.'],
  grew: ['Your {pet} has grown! It is now a {stage}.', 'Look at your {pet}: it grew into a {stage}.'],
  generic: [
    'You finished all of today’s blocks.',
    'Session done: games, breaks and questions.',
    'You gave today’s session your full attention.',
  ],
};

export function praise(events) {
  // events: [{type, ...vars}] in priority order; picks the first that has a line
  for (const e of events) {
    const bank = LINES[e.type];
    if (!bank) continue;
    let line = R.pick(bank);
    line = line.replace(/\{(\w+)\}/g, (_, k) => (e[k] !== undefined ? e[k] : k === 'pet' ? 'pet' : ''));
    return line;
  }
  return R.pick(LINES.generic);
}

export function allPraise(events, max = 3) {
  const seen = new Set();
  const out = [];
  for (const e of events) {
    if (seen.has(e.type) || !LINES[e.type]) continue;
    seen.add(e.type);
    out.push(praise([e]));
    if (out.length >= max) break;
  }
  return out.length ? out : [praise([])];
}
