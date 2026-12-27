// Game registry and the 4-day rotation from the plan.
import skysteps from './skysteps.js';
import numberecho from './numberecho.js';
import whichsecond from './whichsecond.js';
import starcatcher from './starcatcher.js';
import quickspot from './quickspot.js';
import switchtrail from './switchtrail.js';
import stopgo from './stopgo.js';
import clocklab from './clocklab.js';
import logicgrid from './logicgrid.js';
import beaverlab from './beaverlab.js';
import pairs from './pairs.js';
import takeaway from './takeaway.js';
import sudoku from './sudoku.js';
import steplink from './steplink.js';
import earspy from './earspy.js';
import gardenorders from './gardenorders.js';
import { registerGames } from '../progress.js';

export const GAMES = [skysteps, numberecho, whichsecond, starcatcher, quickspot, switchtrail, stopgo, clocklab, pairs, logicgrid, beaverlab, sudoku, takeaway, steplink, gardenorders, earspy];
// Thinking puzzles: take the second game slot on thinking days.
export const THINKING = ['logicgrid', 'beaverlab'];
// Games offered as the second choice on choice days, in turn.
export const SECOND_POOL = ['quickspot', 'switchtrail', 'stopgo', 'clocklab', 'pairs', 'earspy'];
// Games she has never played are offered as one of the two choices on choice days,
// one at a time, until each has had a turn (approved by Prasad, Dec 26).
export const SPOTLIGHT = ['pairs', 'sudoku', 'takeaway', 'steplink', 'stopgo', 'clocklab', 'whichsecond', 'earspy'];
export const neverPlayed = (state, id) => !(state.levels[id] && state.levels[id].plays > 0);
export function spotlightGame(state, exclude = []) {
  return SPOTLIGHT.find((id) => !exclude.includes(id) && neverPlayed(state, id)) || null;
}
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));
registerGames(GAME);

// day 1 Sky Steps + Quick Spot; day 2 Number Echo + Switch Trail;
// day 3 Star Catcher + Stop-Go; day 4 Which Came Second? + Clock and Mirror Lab;
// day 5 (listening day, added 27 Dec 2026) Garden Orders + Ear Spy.
export const ROTATION = [
  ['skysteps', 'quickspot'],
  ['numberecho', 'switchtrail'],
  ['starcatcher', 'stopgo'],
  ['whichsecond', 'clocklab'],
  ['gardenorders', 'earspy'],
];

export function startLevelFor(state, id) {
  const lv = state.levels[id];
  if (!lv) return (GAME[id] && GAME[id].firstLevel) || 1;
  if (GAME[id] && GAME[id].keepLevel) return Math.max(1, lv.level || 1);
  return Math.max(1, (lv.best || lv.level || 1) - 1);
}

export function recordLevel(state, id, res) {
  const lv = state.levels[id] || { level: 1, best: 1, plays: 0 };
  lv.level = res.endLevel;
  lv.best = Math.max(lv.best || 1, res.maxLevel);
  lv.plays = (lv.plays || 0) + 1;
  state.levels[id] = lv;
}
