// The child's progress state. The server keeps the authoritative copy in the
// Sheet; this module holds the in-memory copy for the current visit.
import { todayIST, mondayOf } from './util.js';

export const app = {
  state: null,
  settings: { cutoff: '20:30', streakPausedUntil: '', flagged: '', schoolFocus: '' },
  profile: { name: 'Vedika', classLevel: 4 },
};

export function freshState() {
  return {
    meta: { v: 1, updatedAt: 0, week: {} },
    levels: {},
    ratings: {},
    mistakes: {},
    rewards: { stars: 0, streak: 0, bestStreak: 0, lastDay: '', freezeWeek: '', sessionsDone: 0, petStage: 0, pet: { kind: 'bird', start: 0 }, garden: [], owned: [], wearing: {}, badges: [], counters: {} },
    rotation: { next: 0 },
    seen: [],
    checks: { last: '', history: [] },
    school: {},
    builds: {},
  };
}

/** Fill any missing keys so older saved states keep working. */
export function normalise(s) {
  const f = freshState();
  const out = Object.assign(f, s || {});
  out.meta = Object.assign(freshState().meta, out.meta || {});
  out.rewards = Object.assign(freshState().rewards, out.rewards || {});
  out.rewards.counters = out.rewards.counters || {};
  if (!out.rewards.pet || !out.rewards.pet.kind) out.rewards.pet = { kind: 'bird', start: 0 };
  if (!Array.isArray(out.rewards.garden)) out.rewards.garden = [];
  if (!out.rewards.wearing) out.rewards.wearing = {};
  out.checks = Object.assign(freshState().checks, out.checks || {});
  out.rotation = Object.assign(freshState().rotation, out.rotation || {});
  if (!Array.isArray(out.seen)) out.seen = [];
  if (!out.school || typeof out.school !== 'object') out.school = {};
  if (!out.builds || typeof out.builds !== 'object') out.builds = {};
  return out;
}

export function touch() {
  app.state.meta.updatedAt = Date.now();
  return app.state;
}

export function weekCounter(key, by = 1) {
  const wk = mondayOf(todayIST());
  const w = app.state.meta.week;
  w[wk] = w[wk] || {};
  w[wk][key] = (w[wk][key] || 0) + by;
  // keep 16 weeks
  const keys = Object.keys(w).sort();
  while (keys.length > 16) delete w[keys.shift()];
}

export function flaggedSet() {
  return new Set(String(app.settings.flagged || '').split(',').filter(Boolean));
}
