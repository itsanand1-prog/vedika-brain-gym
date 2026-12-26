// Suggested chapter (approved by Prasad, Dec 26). Her data showed she opens the
// reasoning chapters but not the science or measurement ones, which are also where
// her Mistake box questions are. When she has not opened one of those chapters for
// 3 days, the home screen suggests one she has not read yet.
import { app } from './state.js';
import { todayIST, daysBetween } from './util.js';
import { CHAPTERS } from './learn/chapters.js';

// Measurement and science chapters, taken in turn.
export const TARGET = ['mr-money', 'sci-plants', 'mr-perimeter', 'sci-animals', 'mr-measure', 'sci-food', 'mr-time',
  'sci-body', 'sci-force', 'sci-matter', 'sci-environment', 'sci-lightsound', 'sci-earth', 'sci-birds', 'sci-needs'];
export const GAP_DAYS = 3;

/** The chapter to suggest today, or null. */
export function chapterOfDay(state = app.state, today = todayIST()) {
  const ch = (state.rewards.learn && state.rewards.learn.ch) || {};
  const last = TARGET.map((id) => ch[id] && (ch[id].opened || ch[id].read)).filter(Boolean).sort().pop();
  if (last && daysBetween(last, today) < GAP_DAYS) return null;
  const unread = TARGET.filter((id) => !(ch[id] && ch[id].read)).map((id) => CHAPTERS.find((c) => c.id === id)).filter(Boolean);
  if (!unread.length) return null;
  // A chapter that teaches a topic with questions in her Mistake box comes first.
  const boxTopics = new Set(Object.values(state.mistakes || {}).map((m) => m.topic));
  const suggested = new Set((state.rewards.suggest || []).map((x) => x.ch));
  const list = unread.filter((c) => !suggested.has(c.id));
  return list.find((c) => (c.topics || []).some((t) => boxTopics.has(t))) || list[0] || null;
}
