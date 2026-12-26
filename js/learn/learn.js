// Learn: chapters with explanations, worked examples and practice, a gold
// challenge that unlocks after a good practice score, and treasure puzzles
// that unlock as sessions are completed.
import { h, clear, uid, todayIST, R, toast, rng as seeded } from '../util.js';
import { app, touch } from '../state.js';
import { enqueue, sync } from '../api.js';
import { CHAPTERS, chapterById } from './chapters.js';
import { PUZZLES, unlockAt, GRIDS, gridUnlockAt, SPECIALS, specialUnlockAt } from './puzzles.js';
import { makeSudoku, playSudoku } from '../games/sudoku.js';
import { playTakeaway } from '../games/takeaway.js';
import { generate } from '../games/logicgrid-core.js';
import { playPuzzle } from '../games/logicgrid.js';
import { pickTopics, loadBank } from '../olympiad/engine.js';
import { practice } from '../olympiad/quiz.js';
import { say, stop } from '../speech.js';
import { addStars, checkBadges } from '../rewards.js';
import { setHomeMode } from '../homebtn.js';
import { clearSuggestion } from '../careful.js';

const PRACTICE_N = 5;
const GOLD_N = 5;
const GOLD_NEEDS = 4;

function store() {
  const r = app.state.rewards;
  r.learn = r.learn || { ch: {}, pz: {} };
  r.learn.ch = r.learn.ch || {};
  r.learn.pz = r.learn.pz || {};
  return r.learn;
}

/* ----------------------------------------------------------- chapter list --- */
export function learnHome(root, nav, paper = 'IMO') {
  setHomeMode('nav');
  clear(root);
  const L = store();
  const tabs = h('div.tabs', ['IMO', 'NSO'].map((p) => h('button' + (p === paper ? '.on' : ''), { type: 'button', onclick: () => learnHome(root, nav, p) }, p === 'IMO' ? 'IMO Maths' : 'NSO Science')));
  const groups = {};
  CHAPTERS.filter((c) => c.paper === paper).forEach((c) => { (groups[c.group] = groups[c.group] || []).push(c); });
  const body = h('div.card.tabview');
  for (const [g, list] of Object.entries(groups)) {
    body.appendChild(h('h3', g));
    body.appendChild(h('div.chgrid', list.map((c) => {
      const s = L.ch[c.id] || {};
      const badge = s.gold ? '🥇' : s.best >= GOLD_NEEDS ? '🔓' : s.best !== undefined ? `${s.best}/${PRACTICE_N}` : s.read ? '👀' : '';
      return h('button.chtile' + (s.gold ? '.gold' : ''), { type: 'button', onclick: () => chapterScreen(root, nav, c.id) }, h('span.gicon', c.icon), h('span', c.title), h('span.small', badge));
    })));
  }
  root.append(h('div.screen-in',
    h('div.topbar', h('h2.title', '📖 Learn'), h('button.btn.btn-sm.btn-sun', { type: 'button', onclick: () => puzzlesScreen(root, nav) }, '🗝️ Treasure puzzles')),
    h('p.small', 'Read a chapter, try the worked examples, then practise 5 questions. Score 4 or 5 to unlock the gold challenge.'),
    nav && nav.free ? h('div.card.slcard', h('b', '🔗 Step and Link'), h('p.small', 'Put the steps of a job in order, and find words that belong together. Good practice for analogy and classification questions.'),
      h('button.btn.btn-sm.btn-teal', { type: 'button', onclick: () => nav.free('steplink') }, 'Play Step and Link')) : null,
    tabs, body));
}

/* ---------------------------------------------------------------- chapter --- */
export function chapterScreen(root, nav, id) {
  setHomeMode('nav');
  const c = chapterById(id);
  const L = store();
  const s = L.ch[id] = L.ch[id] || {};
  if (!s.read) s.read = todayIST();
  if (s.opened !== todayIST()) { s.opened = todayIST(); touch(); enqueue(null, app.state); }
  clear(root);
  const read = () => say([c.title, c.intro, ...c.points].join('. '), { force: true });
  const examples = c.examples.map((ex, i) => {
    const steps = h('ol.steps', ex.steps.map((t) => h('li', t)));
    const ans = h('p.exans', 'Answer: ', h('b', ex.ans));
    steps.hidden = true; ans.hidden = true;
    let shown = 0;
    const btn = h('button.btn.btn-sm.btn-teal', { type: 'button' }, 'Show the first step');
    btn.addEventListener('click', () => {
      steps.hidden = false;
      const lis = steps.querySelectorAll('li');
      lis.forEach((li, k) => { li.hidden = k > shown; });
      say(ex.steps[shown], { force: true });
      shown++;
      if (shown >= ex.steps.length) { ans.hidden = false; btn.remove(); }
      else btn.textContent = 'Next step';
    });
    return h('div.example', h('b', `Example ${i + 1}: `), ex.q, steps, ans, btn);
  });
  const goldOpen = (s.best || 0) >= GOLD_NEEDS;
  root.append(h('div.screen-in',
    h('div.topbar', h('h2.title', `${c.icon} ${c.title}`), h('button.btn.btn-sm', { type: 'button', onclick: () => { stop(); learnHome(root, nav, c.paper); } }, '◀ Chapters')),
    h('div.card.lesson',
      h('div.q-head', h('span.pill', `${c.paper} · ${c.group}`), h('button.say-again', { type: 'button', 'aria-label': 'Read aloud', onclick: read }, '🔊')),
      h('p.lead', c.intro),
      h('ul.points', c.points.map((p) => h('li', p)))),
    examples,
    h('div.card.row-btns',
      h('button.btn.btn-primary', { type: 'button', onclick: () => runPractice(root, nav, c, false) }, `✏️ Practice ${PRACTICE_N} questions`),
      h('button.btn' + (goldOpen ? '.btn-sun' : ''), { type: 'button', disabled: !goldOpen, onclick: () => runPractice(root, nav, c, true) }, goldOpen ? (s.gold ? '🥇 Gold challenge (done)' : '🥇 Gold challenge') : `🔒 Gold challenge (score ${GOLD_NEEDS}+ in practice)`),
      s.best !== undefined ? h('span.small', `Best practice score: ${s.best}/${PRACTICE_N}`) : null)));
}

async function runPractice(root, nav, c, gold) {
  stop();
  await loadBank();
  const items = pickTopics(c.topics, gold ? GOLD_N : PRACTICE_N, gold ? 3 : 0);
  if (!items.length) { toast('No questions for this chapter yet.'); return; }
  setHomeMode('activity');
  const ctx = { sessionId: uid('l'), date: todayIST() };
  let i = 0;
  const res = await practice(root, { title: (gold ? '🥇 ' : '✏️ ') + c.title, getNext: () => items[i++] || null, seconds: 1800, maxItems: items.length, mode: gold ? 'gold' : 'learn', ctx });
  const s = store().ch[c.id];
  let msg;
  if (gold) {
    if (res.right >= GOLD_NEEDS && !s.gold) { s.gold = todayIST(); addStars(5); msg = `Gold! ${res.right}/${res.total}. You earned 5 stars and a gold medal for this chapter.`; }
    else msg = `${res.right}/${res.total} in the gold challenge.` + (s.gold ? '' : ` Score ${GOLD_NEEDS} or more to win the gold medal.`);
  } else {
    const before = s.best || 0;
    s.best = Math.max(before, res.right);
    if (res.right > before) addStars(1);
    msg = `${res.right}/${res.total} correct.` + (s.best >= GOLD_NEEDS && before < GOLD_NEEDS ? ' The gold challenge is now unlocked!' : '');
  }
  if (res.total) clearSuggestion(c.id);
  touch();
  checkBadges();
  enqueue({ answers: res.rows }, app.state);
  sync();
  clear(root);
  setHomeMode('nav');
  say(msg);
  root.append(h('div.screen-in', h('div.card.party', h('h2.title', gold ? 'Gold challenge done' : 'Practice done'), h('p.lead', msg),
    h('div.row-btns', h('button.btn.btn-primary', { type: 'button', onclick: () => chapterScreen(root, nav, c.id) }, 'Back to the chapter'), h('button.btn', { type: 'button', onclick: () => learnHome(root, nav, c.paper) }, 'All chapters')))));
}

/* --------------------------------------------------------- treasure puzzles --- */
export function puzzlesScreen(root, nav) {
  setHomeMode('nav');
  clear(root);
  const L = store();
  const done = app.state.rewards.sessionsDone;
  root.append(h('div.screen-in',
    h('div.topbar', h('h2.title', '🗝️ Treasure puzzles'), h('button.btn.btn-sm', { type: 'button', onclick: () => learnHome(root, nav) }, '📖 Chapters')),
    h('p.small', 'A new puzzle unlocks after your 1st session and then after every 2 sessions. Solve it on the first try for 5 stars.'),
    h('div.chgrid', PUZZLES.map((p, i) => {
      const open = done >= unlockAt(i);
      const st = L.pz[p.id] || {};
      return h('button.chtile' + (st.solved ? '.gold' : '') + (open ? '' : '.locked'), { type: 'button', disabled: !open, onclick: () => puzzleScreen(root, nav, i) },
        h('span.gicon', open ? (st.solved ? '💎' : '🗝️') : '🔒'), h('span', open ? p.title : `Puzzle ${i + 1}`),
        h('span.small', open ? (st.solved ? 'Solved' : 'Open') : `after ${unlockAt(i)} session${unlockAt(i) === 1 ? '' : 's'}`));
    })),
    h('h3.title', '🧩 Detective grids'),
    h('p.small', 'Logic grid puzzles. One unlocks after every 2 sessions. Solve it with no hints for 5 stars.'),
    h('div.chgrid', GRIDS.map((g, i) => {
      const open = done >= gridUnlockAt(i);
      const st = L.pz[g.id] || {};
      return h('button.chtile' + (st.solved ? '.gold' : '') + (open ? '' : '.locked'), { type: 'button', disabled: !open, onclick: () => gridScreen(root, nav, i) },
        h('span.gicon', open ? (st.solved ? '💎' : '🧩') : '🔒'), h('span', open ? g.title : `Grid ${i + 1}`),
        h('span.small', open ? (st.solved ? 'Solved' : 'Open') : `after ${gridUnlockAt(i)} sessions`));
    })),
    h('h3.title', '🔢 Sudoku and strategy'),
    h('p.small', 'Mini Sudokus and games against a careful bird. One unlocks after every 4 sessions. Solve or win with no hints for 5 stars.'),
    h('div.chgrid', SPECIALS.map((c, i) => {
      const open = done >= specialUnlockAt(i);
      const st = L.pz[c.id] || {};
      return h('button.chtile' + (st.solved ? '.gold' : '') + (open ? '' : '.locked'), { type: 'button', disabled: !open, onclick: () => specialScreen(root, nav, i) },
        h('span.gicon', open ? (st.solved ? '💎' : c.kind === 'sudoku' ? '🔢' : '🪨') : '🔒'), h('span', open ? c.title : `Challenge ${i + 1}`),
        h('span.small', open ? (st.solved ? 'Solved' : 'Open') : `after ${specialUnlockAt(i)} sessions`));
    }))));
}

async function specialScreen(root, nav, i) {
  setHomeMode('nav');
  const c = SPECIALS[i];
  const L = store();
  const st = L.pz[c.id] = L.pz[c.id] || { tries: 0 };
  clear(root);
  const area = h('div.card.lgcard');
  root.append(h('div.screen-in',
    h('div.topbar', h('h2.title', `${c.kind === 'sudoku' ? '🔢' : '🪨'} ${c.title}`), h('button.btn.btn-sm', { type: 'button', onclick: () => { stop(); puzzlesScreen(root, nav); } }, '◀ Puzzles')), area));
  const r = c.kind === 'sudoku' ? await playSudoku(makeSudoku(c.level, seeded(c.seed)), area) : await playTakeaway(c.level, area, seeded(c.seed + st.tries * 101));
  st.tries += 1;
  if (r.solved && !st.solved) {
    st.solved = todayIST();
    if (r.correct) addStars(5);
  }
  touch(); checkBadges(); enqueue(null, app.state); sync();
  if (c.kind === 'takeaway' && root.contains(area)) {
    const back = h('button.btn.btn-primary', { type: 'button', onclick: () => puzzlesScreen(root, nav) }, r.solved ? 'Back to puzzles' : 'Try again later');
    area.appendChild(back);
    return;
  }
  if (root.contains(area)) puzzlesScreen(root, nav);
}

async function gridScreen(root, nav, i) {
  setHomeMode('nav');
  const g = GRIDS[i];
  const L = store();
  const st = L.pz[g.id] = L.pz[g.id] || { tries: 0 };
  clear(root);
  const area = h('div.card.lgcard');
  root.append(h('div.screen-in',
    h('div.topbar', h('h2.title', `🧩 ${g.title}`), h('button.btn.btn-sm', { type: 'button', onclick: () => { stop(); puzzlesScreen(root, nav); } }, '◀ Puzzles')), area));
  const pz = generate(g.level, seeded(g.seed));
  const r = await playPuzzle(pz, area);
  st.tries += 1;
  if (r.solved && !st.solved) {
    st.solved = todayIST();
    if (r.correct && st.tries === 1) addStars(5);
  }
  touch(); checkBadges(); enqueue(null, app.state); sync();
  if (root.contains(area)) puzzlesScreen(root, nav);
}

function puzzleScreen(root, nav, i) {
  setHomeMode('nav');
  const p = PUZZLES[i];
  const L = store();
  const st = L.pz[p.id] = L.pz[p.id] || { tries: 0 };
  clear(root);
  const opts = R.shuffle(p.opts);
  const fb = h('div');
  const hint = h('p.exp', p.hint); hint.hidden = true;
  const grid = h('div.opt-grid', opts.map((o) => h('button.opt', { type: 'button', onclick: (e) => answer(e.currentTarget, o) }, h('span', o))));
  function answer(btn, o) {
    const ok = o === p.opts[0];
    st.tries += 1;
    if (ok) {
      grid.querySelectorAll('button').forEach((b) => (b.disabled = true));
      btn.classList.add('right');
      const first = st.tries === 1 && !st.solved;
      if (!st.solved) { st.solved = todayIST(); if (first) addStars(5); }
      touch(); checkBadges(); enqueue(null, app.state); sync();
      fb.replaceChildren(h('div.fb.ok', h('b', first ? 'Solved on the first try! +5 stars' : 'Solved!'), h('p', p.sol)));
      say('Solved! ' + p.sol);
    } else {
      btn.classList.add('wrong'); btn.disabled = true;
      touch(); enqueue(null, app.state);
      fb.replaceChildren(h('div.fb.bad', h('b', 'Not this one. Try again, or open the hint.')));
    }
  }
  root.append(h('div.screen-in',
    h('div.topbar', h('h2.title', `🗝️ ${p.title}`), h('button.btn.btn-sm', { type: 'button', onclick: () => { stop(); puzzlesScreen(root, nav); } }, '◀ Puzzles')),
    h('div.card.qcard', h('div.q-head', h('span.pill', `Puzzle ${i + 1}`), h('button.say-again', { type: 'button', 'aria-label': 'Read aloud', onclick: () => say(p.q, { force: true }) }, '🔊')),
      h('div.qprompt', p.q), grid,
      h('button.link', { type: 'button', onclick: () => { hint.hidden = false; } }, 'Show a hint'), hint, fb)));
}
