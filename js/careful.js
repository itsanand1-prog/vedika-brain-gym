// Careful answering in Olympiad practice (approved by Prasad, Dec 25).
// A careless miss is a wrong answer given faster than the question can be read,
// on a kind of question she has already got wrong: a topic she missed earlier in
// the same session, or a question from her Mistake box (she has seen its reason).
// A quick guess on something new is not counted: she may simply not know it yet.
// When she keeps missing one topic while answering carefully, a button to practise
// that topic's Learn chapter is offered on her home screen instead.
// Within one session (one practice run, or the two Olympiad blocks of a daily
// session together), careless misses lead to:
//   1st: a spoken reminder
//   2nd: a pop-up warning with audio, naming what will be lost
//   3rd: 5 stars lost
//   4th: the item bought most recently goes back to the shop (to buy again);
//        5 stars instead if she owns no item
//   5th and later: 5 stars each
// 5 careful answers in a row clear the count. Badges are never taken away.
// Nothing here changes game levels or question difficulty.
import { app, touch } from './state.js';
import { mondayOf, todayIST } from './util.js';
import { ITEM } from './shop.js';
import { PETS, petKind } from './pet.js';
import { CHAPTERS } from './learn/chapters.js';

export const STAR_LOSS = 5;
export const CLEAR_AFTER = 5;
const WEEKS_KEPT = 12;

/** Time needed to read a question and its options: a quarter second a word, 3 to 10 seconds. */
export function readTimeMs(item) {
  const text = [item.q || '', ...(item.svgOpts ? [] : (item.opts || []))].join(' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.min(10000, Math.max(3000, words * 250));
}

export function isCareless(item, ok, ms) { return !ok && ms < readTimeMs(item); }

function record(sessionId) {
  const r = app.state.rewards;
  const c = r.careful = r.careful || { sid: '', misses: 0, okRun: 0, topics: {}, week: {} };
  if (c.sid !== sessionId) { c.sid = sessionId; c.misses = 0; c.okRun = 0; c.topics = {}; c.tried = {}; }
  c.week = c.week || {}; c.topics = c.topics || {};
  return c;
}

function loseStars(r) {
  const n = Math.min(STAR_LOSS, r.stars || 0);
  r.stars = (r.stars || 0) - n;
  return n;
}

/** The item bought most recently goes back to the shop. Returns it, or null when she owns none. */
function loseItem(r) {
  const id = (r.owned || []).slice().reverse().find((x) => ITEM[x]);
  if (!id) return null;
  r.owned = r.owned.filter((x) => x !== id);
  for (const k of Object.keys(r.wearing || {})) if (r.wearing[k] === id) r.wearing[k] = null;
  r.lostItems = (r.lostItems || []).concat({ id, on: todayIST() }).slice(-20);
  return ITEM[id];
}

/** The Learn chapter that teaches a topic, if there is one. */
export function chapterFor(topic) { return CHAPTERS.find((c) => (c.topics || []).includes(topic)) || null; }

function suggest(r, topic) {
  const ch = chapterFor(topic);
  if (!ch) return null;
  r.suggest = (r.suggest || []).filter((x) => x.ch !== ch.id).concat({ ch: ch.id, topic, on: todayIST() }).slice(-4);
  return ch;
}
/** Put a topic's chapter on the home screen's "Practise these" card. */
export function suggestChapter(topic) { return suggest(app.state.rewards, topic); }
/** Practice done in a chapter: its suggestion is no longer needed. */
export function clearSuggestion(chId, rewards = app.state.rewards) {
  rewards.suggest = (rewards.suggest || []).filter((x) => x.ch !== chId);
}
export function suggestions(rewards = app.state.rewards) {
  return (rewards.suggest || []).map((x) => CHAPTERS.find((c) => c.id === x.ch)).filter(Boolean);
}

/**
 * Note one practice answer. `mode` is the practice mode ('review' and 'extra' are Mistake box questions).
 * Returns what the screen should do:
 * { kind: 'none' | 'remind' | 'popup' | 'stars' | 'item' | 'cleared', careless, stars, item, practise }
 */
export function noteAnswer(sessionId, item, ok, ms, mode = 'new') {
  const r = app.state.rewards;
  const c = record(sessionId);
  const out = { kind: 'none', careless: false, stars: 0, item: null, practise: null };
  const t = item.topic || '?';
  const seenBefore = (c.topics[t] || 0) > 0 || mode === 'review' || mode === 'extra';
  const careless = isCareless(item, ok, ms) && seenBefore;
  if (!ok) c.topics[t] = (c.topics[t] || 0) + 1;
  if (!careless) {
    if (!ok) {
      // a wrong answer after reading: count it towards a practice suggestion
      c.tried = c.tried || {};
      c.tried[t] = (c.tried[t] || 0) + 1;
      if (c.tried[t] === 2) out.practise = suggest(r, t);
    }
    c.okRun += 1;
    if (c.misses > 0 && c.okRun >= CLEAR_AFTER) { c.misses = 0; c.okRun = 0; out.kind = 'cleared'; }
    touch();
    return out;
  }
  out.careless = true;
  c.okRun = 0;
  c.misses += 1;
  const wk = mondayOf(todayIST());
  c.week[wk] = (c.week[wk] || 0) + 1;
  const keys = Object.keys(c.week).sort();
  while (keys.length > WEEKS_KEPT) delete c.week[keys.shift()];
  if (c.misses === 1) out.kind = 'remind';
  else if (c.misses === 2) out.kind = 'popup';
  else if (c.misses === 4) {
    out.item = loseItem(r);
    if (out.item) out.kind = 'item'; else { out.kind = 'stars'; out.stars = loseStars(r); }
  } else { out.kind = 'stars'; out.stars = loseStars(r); }
  touch();
  return out;
}

/** The words for each step, spoken and shown. */
export function message(res) {
  const name = app.profile.name || 'Vedika';
  const pet = PETS[petKind(app.state.rewards)].name;
  switch (res.kind) {
    case 'remind': return 'You got this kind of question wrong before, and you answered very quickly. Read the question fully and remember the reason before you choose.';
    case 'popup': return `${name}, slow down and read why you went wrong. If you guess again, you will lose ${STAR_LOSS} stars, and then one of your ${pet}'s things.`;
    case 'stars': return res.stars
      ? `You guessed again, so you lose ${res.stars} star${res.stars === 1 ? '' : 's'}.${res.item === null && app.state.rewards.careful.misses === 3 ? ` Next time your ${pet} will lose one of its things.` : ''}`
      : 'You guessed again. Slow down and read why you went wrong.';
    case 'item': return `You guessed again, so your ${pet} loses its ${res.item.name.toLowerCase()}. It has gone back to the shop, and you can buy it again with stars.`;
    case 'cleared': return 'Five careful answers in a row. Your warning is cleared. Well done!';
    default: return '';
  }
}

/** Careless misses in the week that starts on a Monday (for the parent page). */
export function carelessThisWeek(rewards = app.state.rewards) {
  const c = rewards.careful;
  return c && c.week ? c.week[mondayOf(todayIST())] || 0 : 0;
}
