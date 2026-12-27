// Daily session flow (25 minutes): hello and breathing, two games, movement
// break, new Olympiad questions (Saturday: timed mini-test), review, wrap-up.
// A session can stop at any block and resume the same day.
import { h, clear, uid, todayIST, istParts, weekday, daysBetween, isoNow, sleep } from './util.js';
import { app, touch } from './state.js';
import { enqueue, sync } from './api.js';
import { GAME, ROTATION, THINKING, SECOND_POOL, startLevelFor, recordLevel, spotlightGame, neverPlayed } from './games/index.js';
import { runBlock } from './games/engine.js';
import { spanTrial } from './games/numberecho.js';
import { balloonBreathing, moveLikeMe, freezePose } from './breaks.js';
import { pickNew, dueMistakes, buildMock, materialise } from './olympiad/engine.js';
import { flaggedSet } from './state.js';
import { practice, timedTest } from './olympiad/quiz.js';
import { addStars, completeSessionDay, checkBadges, allPraise, count } from './rewards.js';
import { myPetSVG, stageFor, petSessions, petKind, PETS, stageName, TOP_STAGE } from './pet.js';
import { areaStatus, noteProgress, GATE_FROM } from './progress.js';
import { say } from './speech.js';
import { topicName } from './olympiad/topics.js';
import * as C from './config.js';
import { setHomeMode } from './homebtn.js';

const PKEY = 'vbg_progress';

export function progress() { try { return JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) { return null; } }
function saveProgress(p) { if (p) localStorage.setItem(PKEY, JSON.stringify(p)); else localStorage.removeItem(PKEY); }

/** Today's session status for the home screen. */
export function todayStatus() {
  const today = todayIST();
  const p = progress();
  const doneToday = app.state.rewards.lastDay === today && (!p || p.date !== today || p.finished);
  const sunday = weekday(today) === 0;
  const late = istParts().hm >= (app.settings.cutoff || C.DEFAULT_CUTOFF);
  const resumable = p && p.date === today && !p.finished;
  return { today, sunday, late, resumable, doneToday, progress: p };
}

/** Close an unfinished session from an earlier day. */
export function closeStale() {
  const p = progress();
  if (p && p.date !== todayIST() && !p.finished && !p.wrapped) {
    enqueue({ sessions: [{ sessionId: p.sessionId, date: p.date, type: p.type, startedAt: p.startedAt, endedAt: p.lastAt || p.startedAt, minutes: +(p.activeSec / 60).toFixed(1), completed: false, stars: p.stars, games: p.games.join(',') }] }, touch());
    saveProgress(null);
  } else if (p && (p.finished || p.wrapped) && p.date !== todayIST()) saveProgress(null);
}

function plan(today) {
  const sat = weekday(today) === 6;
  const pair = ROTATION[app.state.rotation.next % ROTATION.length];
  const lastCheck = app.state.checks.last;
  const needCheck = !lastCheck || daysBetween(lastCheck, today) >= 28;
  const blocks = ['hello'];
  if (needCheck) blocks.push('check');
  // Second slot: a thinking puzzle on Wednesday and Friday; on other days a choice of two games.
  const wd = weekday(today);
  const second = THINKING_DAYS.includes(wd)
    ? 'game:' + THINKING[(app.state.rotation.think || 0) % THINKING.length]
    : 'pick:' + pair[1] + '|' + altGame(pair[1]);
  blocks.push('game:' + pair[0], second, 'move', sat ? 'minitest' : 'oly-new', 'oly-review', 'wrap');
  return blocks;
}
export const THINKING_DAYS = [3, 5]; // Wednesday, Friday
function altGame(first) {
  const fresh = spotlightGame(app.state, [first]);
  if (fresh) return fresh;
  const pool = SECOND_POOL.filter((g) => g !== first);
  return pool[(app.state.rotation.next + (app.state.rewards.sessionsDone || 0)) % pool.length];
}

const BLOCK_LABEL = (b) => ({
  hello: 'Hello and Balloon Breathing', check: 'Monthly memory check', move: 'Movement break', 'oly-new': 'Olympiad: new questions',
  minitest: 'Saturday mini-test', 'oly-review': 'Olympiad: mistake box', wrap: 'Stars and your pet',
}[b] || (b.startsWith('game:') ? GAME[b.slice(5)].name : b.startsWith('pick:') ? 'Your choice of game' : b));

/** Planned seconds per part, used for the on-screen countdown. */
const BLOCK_SEC = (b) => ({ hello: 90, check: 150, move: 60, 'oly-new': C.OLY_NEW_SEC, minitest: C.MINITEST_SEC, 'oly-review': C.OLY_REVIEW_SEC, wrap: 45 }[b] || (b.startsWith('game:') || b.startsWith('pick:') ? C.GAME_BLOCK_SEC + 30 : 60));
export const planSec = (today) => plan(today).reduce((t, b) => t + BLOCK_SEC(b), 0);
export const remainingSec = (p, from = p.idx) => p.blocks.slice(from).reduce((t, b) => t + BLOCK_SEC(b), 0);
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/* ------------------------------------------------------------ runner --- */
export async function runDaily(root, onExit) {
  const today = todayIST();
  let p = progress();
  if (!p || p.date !== today || p.finished) {
    p = { sessionId: uid('s'), date: today, type: 'daily', startedAt: isoNow(), blocks: plan(today), idx: 0, stars: 0, games: [], events: [], activeSec: 0, finished: false };
    saveProgress(p);
  }
  const ctx = { sessionId: p.sessionId, date: p.date };
  const wrap = h('div.session');
  clear(root).appendChild(wrap);
  const stepper = h('div.steps3');
  const clock = h('span.sbar-clock');
  const part = h('span.sbar-part');
  const fill = h('div.sbar-fill');
  const sbar = h('div.sbar', h('div.sbar-row', h('span.sbar-ic', '⏱'), clock, part), h('div.sbar-track', fill));
  const stage = h('div.stage');
  const stopBtn = h('button.link', { type: 'button' }, 'Stop for now (you can carry on later today)');
  wrap.append(sbar, stepper, stage, stopBtn);
  const total = remainingSec(p, 0);
  let blockStart = performance.now();
  const tick = () => {
    if (!sbar.isConnected) { clearInterval(timer); return; }
    if (p.idx >= p.blocks.length) return;
    const later = remainingSec(p, p.idx + 1);
    const left = Math.max(later, remainingSec(p) - (performance.now() - blockStart) / 1000);
    clock.textContent = left < 1 ? 'Almost done' : `${mmss(left)} left`;
    part.textContent = `Part ${p.idx + 1} of ${p.blocks.length}: ${BLOCK_LABEL(p.blocks[p.idx])}`;
    fill.style.width = `${Math.min(100, Math.round(100 * (1 - left / total)))}%`;
  };
  const timer = setInterval(tick, 1000);
  let stopped = false;
  stopBtn.addEventListener('click', async () => {
    stopped = true; saveProgress(p);
    stopBtn.disabled = true; stopBtn.textContent = 'Saving…';
    await Promise.race([sync(), sleep(4000)]);
    location.reload(); // ends any game still running in the background
  });

  const drawSteps = () => {
    clear(stepper);
    p.blocks.forEach((b, i) => stepper.appendChild(h('span' + (i === p.idx ? '.on' : i < p.idx ? '.done' : ''), { title: BLOCK_LABEL(b) }, String(i + 1))));
  };

  while (p.idx < p.blocks.length && !stopped) {
    drawSteps();
    let b = p.blocks[p.idx];
    if (b.startsWith('pick:')) {
      const chosen = await chooseGame(stage, b.slice(5).split('|'));
      b = p.blocks[p.idx] = 'game:' + chosen;
      saveProgress(p);
      drawSteps();
    }
    const t0 = performance.now();
    blockStart = t0;
    tick();
    if (b === 'wrap') { stopBtn.hidden = true; sbar.classList.add('done'); clock.textContent = '✅ Session done'; part.textContent = 'Well done!'; fill.style.width = '100%'; clearInterval(timer); }
    const rows = { blocks: [], answers: [] };
    if (b === 'hello') await hello(stage);
    else if (b === 'check') rows.blocks.push(...(await fixedCheck(stage, ctx)));
    else if (b.startsWith('game:')) {
      const g = GAME[b.slice(5)];
      await intro(stage, g.icon + ' ' + g.name, g.intro, g.skill);
      const prevBest = app.state.levels[g.id]?.best || 0;
      let ups = 0;
      const res = await runBlock(g, stage, { startLevel: startLevelFor(app.state, g.id), durationSec: C.GAME_BLOCK_SEC, onLevel: (l, d) => { if (d === 'up') ups++; } });
      recordLevel(app.state, g.id, res);
      const rv = await maybeReview(stage, g, ups, ctx);
      if (rv) { rows.blocks.push(rv.row); if (rv.stars) { p.stars += rv.stars; addStars(rv.stars); } }
      p.games.push(g.id);
      rows.blocks.push({ blockId: uid('k'), sessionId: ctx.sessionId, date: ctx.date, mode: 'train', ...res });
      if (res.maxLevel > prevBest && prevBest) p.events.push({ type: 'levelUp', game: g.name, lv: res.maxLevel });
      if ((g.id === 'skysteps' || g.id === 'numberecho') && res.maxLevel >= 4) p.events.push({ type: 'heldSteps', n: [0, 3, 4, 5, 6, 4, 7, 5, 8, 6, 9, 7, 8, 9][res.maxLevel] });
      if (res.accuracy < 0.7 && res.trials >= 4 && !THINKING.includes(g.id)) p.events.push({ type: 'steady', game: g.name });
      if (res.stars) { p.stars += res.stars; addStars(res.stars); }
      if (res.solved) count(g.id + 'Solved', res.solved);
      if (THINKING.includes(g.id)) app.state.rotation.think = (app.state.rotation.think || 0) + 1;
    } else if (b === 'move') await ((app.state.rotation.next % 2) ? freezePose(stage, 60) : moveLikeMe(stage, 60));
    else if (b === 'oly-new') {
      const items = pickNew(C.OLY_NEW_MAX);
      let i = 0;
      const r = await practice(stage, { title: 'Olympiad practice', getNext: () => items[i++] || null, seconds: C.OLY_NEW_SEC, maxItems: C.OLY_NEW_MAX, mode: 'new', ctx });
      rows.answers.push(...r.rows);
      p.events.push(...r.events);
      if (r.total) p.events.push({ type: 'accuracy', r: r.right, n: r.total });
    } else if (b === 'minitest') {
      const items = pickNew(C.MINITEST_QUESTIONS);
      const r = await timedTest(stage, { title: 'Saturday mini-test', items, seconds: C.MINITEST_SEC, mode: 'minitest', ctx });
      rows.answers.push(...r.rows);
      count('minitests');
      p.events.push({ type: 'accuracy', r: r.right, n: items.length });
      rows.sessions = [{ sessionId: uid('m'), date: ctx.date, type: 'minitest', startedAt: isoNow(), endedAt: isoNow(), minutes: 0, completed: true, stars: 0, games: '', score: r.marks, maxScore: r.maxMarks }];
    } else if (b === 'oly-review') {
      const due = dueMistakes(6);
      if (due.length) {
        let i = 0;
        const r = await practice(stage, { title: 'Mistake box', getNext: () => due[i++] || null, seconds: C.OLY_REVIEW_SEC, maxItems: due.length, mode: 'review', ctx });
        rows.answers.push(...r.rows);
        const fixed = r.events.filter((e) => e.type === 'retired').length;
        if (fixed) p.events.push({ type: 'fixed', n: fixed, s: fixed > 1 ? 's' : '' });
      } else await note(stage, 'Mistake box is empty', 'No old mistakes are due today. Well done!');
    } else if (b === 'wrap') {
      await wrapUp(stage, p, ctx);
    }
    if (stopped) break;
    p.activeSec += (performance.now() - t0) / 1000;
    p.lastAt = isoNow();
    if (b !== 'wrap') { p.stars += 1; addStars(1); }
    if (b === 'oly-new' || b === 'minitest') {
      const ev = completeSessionDay();
      ev.forEach((type) => p.events.push(type === 'grew' ? { type, stage: stageName(petKind(app.state.rewards), app.state.rewards.petStage), pet: PETS[petKind(app.state.rewards)].name } : { type }));
      p.events.push({ type: 'streak', n: app.state.rewards.streak });
      app.state.rotation.next = (app.state.rotation.next + 1) % ROTATION.length;
    }
    p.idx += 1;
    if (p.idx >= p.blocks.length) p.finished = true;
    noteProgress(app.state);
    saveProgress(p);
    enqueue(rows, touch());
    sync();
  }
  clearInterval(timer);
  if (!stopped) onExit();
}

/** Let the child pick the second game of the day. */
async function chooseGame(stage, ids) {
  clear(stage);
  const fresh = ids.filter((id) => GAME[id] && neverPlayed(app.state, id));
  const tiles = ids.filter((id) => GAME[id]).map((id) => h('button.gametile.choice' + (fresh.includes(id) ? '.isnew' : ''), { type: 'button', 'data-v': id },
    fresh.includes(id) ? h('span.newtag', 'New!') : null, h('span.gicon', GAME[id].icon), h('b', GAME[id].name), h('span.small', GAME[id].skill)));
  const line = fresh.length ? `You choose! ${GAME[fresh[0]].name} is a new game you have not tried yet. Which one would you like to play?` : 'You choose! Which game would you like to play next?';
  stage.append(h('div.card', h('h2.title', 'You choose!'), h('p.lead', fresh.length ? `${GAME[fresh[0]].name} is new for you. Which game would you like to play?` : 'Which game would you like to play next?'), h('div.gamegrid.choicegrid', tiles)));
  say(line);
  return new Promise((res) => tiles.forEach((t) => t.addEventListener('click', () => res(t.dataset.v), { once: true })));
}

async function intro(stage, title, text, skill) {
  clear(stage);
  const go = h('button.btn.btn-primary.btn-lg', { type: 'button' }, "Let's play");
  stage.append(h('div.card.intro', h('h2.title', title), h('p.lead', text), h('p.small', 'Practises: ' + skill), go));
  say(text);
  await new Promise((r) => go.addEventListener('click', r, { once: true }));
}

/**
 * Quick review (Fast ForWord review, 27 Dec 2026): after every two level-ups in a game,
 * a 45-second round at a level already mastered. Stars only; the level never moves.
 * The level-ups are counted across plays in levels[id].ups.
 */
export const REVIEW_SEC = 45;
export async function maybeReview(stage, g, ups, ctx) {
  const lv = app.state.levels[g.id];
  if (!lv) return null;
  lv.ups = (lv.ups || 0) + ups;
  if (!g.review || lv.ups < 2) return null;
  lv.ups = 0;
  const level = Math.max(1, (lv.level || 1) - 1);
  clear(stage);
  const go = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Go!');
  const text = `Quick review! ${REVIEW_SEC} seconds of a level you have already beaten. Go as fast as you can without mistakes. Each right answer gives a star, up to 5. Your level stays the same.`;
  stage.append(h('div.card.intro.reviewcard', h('h2.title', '⚡ Quick review: ' + g.name), h('p.lead', text), go));
  say(text);
  await new Promise((r) => go.addEventListener('click', r, { once: true }));
  const res = await runBlock(g, stage, { fixedLevel: level, durationSec: REVIEW_SEC });
  const stars = Math.min(5, res.correct);
  count('quickReviews');
  return { stars, row: { blockId: uid('k'), sessionId: ctx.sessionId, date: ctx.date, mode: 'review', ...res, stars } };
}

async function note(stage, title, text) {
  clear(stage);
  const go = h('button.btn.btn-primary', { type: 'button' }, 'Next');
  stage.append(h('div.card', h('h2.title', title), h('p', text), go));
  await new Promise((r) => go.addEventListener('click', r, { once: true }));
}

async function hello(stage) {
  clear(stage);
  const r = app.state.rewards;
  const go = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Start breathing');
  const line = r.sessionsDone === 0 ? `Hello ${app.profile.name}! I am your egg. Play with me every day and I will hatch.` : `Hello ${app.profile.name}! Ready for today's session?`;
  stage.append(h('div.hello', h('div.bob', { html: myPetSVG(r, { talking: true }) }), h('div.bubble', line)), go);
  say(line);
  await new Promise((res) => go.addEventListener('click', res, { once: true }));
  await balloonBreathing(stage, 60);
}

/** Two-minute fixed check on day 1 and every 4 weeks: digit span and Quick Spot at a set level. */
async function fixedCheck(stage, ctx) {
  await intro(stage, '🧪 Memory check', 'Two short tests to see how your memory and speed grow over the month. Just try your best.', 'the same check every 4 weeks');
  clear(stage);
  stage.appendChild(h('h2.title', 'Number check'));
  const area = h('div.game-area');
  stage.appendChild(area);
  let best = 0, len = 3, fails = 0, trials = 0, correct = 0;
  const t0 = performance.now();
  while (len <= 9) {
    let okAny = false;
    for (let k = 0; k < 2; k++) {
      clear(area);
      area.appendChild(h('div.game-note', `${len} numbers`));
      const r = await spanTrial(len, false, area);
      trials++; if (r.correct) { correct++; okAny = true; }
    }
    if (okAny) { best = len; len++; fails = 0; } else { fails++; break; }
  }
  const span = { blockId: uid('k'), sessionId: ctx.sessionId, date: ctx.date, game: 'numberecho', mode: 'check', startLevel: 3, endLevel: best, maxLevel: best, trials, correct, accuracy: trials ? +(correct / trials).toFixed(3) : 0, medianRtMs: 0, durationSec: Math.round((performance.now() - t0) / 1000) };
  const qs = await runBlock(GAME.quickspot, stage, { fixedLevel: 5, durationSec: 60 });
  const quick = { blockId: uid('k'), sessionId: ctx.sessionId, date: ctx.date, mode: 'check', ...qs, maxLevel: qs.correct };
  app.state.checks.last = ctx.date;
  app.state.checks.history = (app.state.checks.history || []).concat({ date: ctx.date, span: best, quick: qs.correct }).slice(-24);
  return [span, quick];
}

/** Kid-facing name of an area that still needs progress. */
export function areaLabel(a) {
  if (!a.parts) return `${a.icon} ${a.name}`;
  const miss = a.parts.filter((x) => !x.ok).map((x) => x.label);
  return `${a.icon} ${a.name} ${miss.join(' and ')}`;
}

async function wrapUp(stage, p, ctx) {
  clear(stage);
  // The end screen can open twice (a reload before "Back to home" is tapped):
  // the 3 stars and the session row are sent the first time only.
  let newBadges = [];
  if (!p.wrapped) {
    addStars(3);
    p.stars += 3;
    newBadges = checkBadges();
    p.wrapped = true;
    saveProgress(p);
    const sessionRow = { sessionId: ctx.sessionId, date: ctx.date, type: 'daily', startedAt: p.startedAt, endedAt: isoNow(), minutes: +(p.activeSec / 60).toFixed(1), completed: true, stars: p.stars, games: p.games.join(',') };
    enqueue({ sessions: [sessionRow] }, touch());
  }
  const r = app.state.rewards;
  const lines = allPraise(p.events, 3);
  const grew = p.events.some((e) => e.type === 'grew');
  stage.append(
    h('div.card.party', h('h2.title', '✅ Session done for today!'),
      h('div.wrap-row', h('div' + (grew ? '.grow-anim' : '.bob'), { html: myPetSVG(r, { size: 170 }) }),
        h('div', h('div.statline', `⭐ ${p.stars} stars today · ${r.stars} in all`), h('div.statline', `🔥 Streak: ${r.streak} day${r.streak === 1 ? '' : 's'}`),
          h('ul.praise', lines.map((l) => h('li', l)))))));
  const waiting = r.petStage >= GATE_FROM && stageFor(petSessions(r)) > r.petStage;
  const petName = PETS[petKind(r)].name;
  const need = waiting ? areaStatus().filter((a) => !a.ok) : [];
  if (need.length) stage.appendChild(h('div.card.growcard', h('b', `🪺 Your ${petName} is ready to grow!`), h('p.small', `It grows when you show progress in: ${need.map(areaLabel).join(', ')}. Beat your best level in a game, or get more Olympiad questions right.`)));
  if (newBadges.length) stage.appendChild(h('div.card', h('b', 'New badge' + (newBadges.length > 1 ? 's' : '') + ': '), newBadges.map((b) => h('span.badge.got.inline', b.icon + ' ' + b.name))));
  if (grew && r.petStage >= TOP_STAGE) stage.appendChild(h('div.card.growcard', h('b', `🎉 Your ${petName} is fully grown!`), h('p.small', 'On the home screen you can now choose your next friend.')));
  say(lines[0] + (grew ? ` Your ${petName} has grown!` : ''));
  const syncNote = h('p.small', 'Saving your progress…');
  const done = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Back to home');
  stage.append(syncNote, done);
  sync().then((res) => { syncNote.textContent = res.ok ? 'Progress saved.' : 'Saved on this device; it will upload next time you are online.'; });
  await new Promise((res) => done.addEventListener('click', res, { once: true }));
}

/* --------------------------------------------------- weekend and free --- */
export async function runMock(root, paper, onExit) {
  const ctx = { sessionId: uid('s'), date: todayIST() };
  clear(root);
  const go = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Start the 60-minute test');
  const back = h('button.link', { type: 'button', onclick: onExit }, 'Not now');
  root.append(h('div.card', h('h2.title', `Full ${paper} mock test`), h('p', `35 questions, 60 minutes, like the real ${paper} Level 1 paper. Achievers questions carry 2 marks. Answers and explanations come at the end.`), go, back));
  await new Promise((r) => go.addEventListener('click', r, { once: true }));
  const items = buildMock(paper);
  const startedAt = isoNow();
  const r = await timedTest(root, { title: `${paper} mock`, items, seconds: 3600, mode: 'mock', ctx });
  count('mocks');
  checkBadges();
  enqueue({ answers: r.rows, sessions: [{ sessionId: ctx.sessionId, date: ctx.date, type: 'mock-' + paper.toLowerCase(), startedAt, endedAt: isoNow(), minutes: 60, completed: true, stars: 5, games: '', score: r.marks, maxScore: r.maxMarks }] }, touch());
  addStars(5);
  sync();
  onExit();
}

export async function freePlay(root, gameId, onExit) {
  const g = GAME[gameId];
  const ctx = { sessionId: uid('f'), date: todayIST() };
  await intro(root, g.icon + ' ' + g.name, g.intro, g.skill);
  let ups = 0;
  const res = await runBlock(g, root, { startLevel: startLevelFor(app.state, g.id), durationSec: 180, onLevel: (l, d) => { if (d === 'up') ups++; } });
  const had = { ...(noteProgress(app.state) || {}) };
  recordLevel(app.state, g.id, res);
  const rv = await maybeReview(root, g, ups, { ...ctx, free: true });
  if (rv && rv.stars) addStars(rv.stars);
  if (rv) enqueue({ blocks: [rv.row] }, touch());
  const now = noteProgress(app.state) || {};
  const newMark = Object.keys(now).some((k) => now[k] && !had[k]);
  if (res.stars) addStars(res.stars);
  if (res.solved) count(g.id + 'Solved', res.solved);
  enqueue({ blocks: [{ blockId: uid('k'), sessionId: ctx.sessionId, date: ctx.date, mode: 'free', ...res }] }, touch());
  checkBadges();
  sync();
  clear(root);
  setHomeMode('nav');
  const back = h('button.btn.btn-primary', { type: 'button', onclick: onExit }, 'Back to home');
  const area = newMark ? areaStatus().find((a) => a.games && a.games.includes(g.id)) : null;
  root.append(h('div.card', h('h2.title', 'Nice practice!'), h('p', `${g.name}: you reached level ${res.maxLevel}.`), area ? h('p.note', `${area.icon} ${area.name}: done! Your pet counts this progress.`) : null, back));
  await sleep(0);
}

/**
 * Fix my mistakes (Free play): the Olympiad mistake box outside the daily session.
 * Due questions are answered in 'review' mode, so the 1/3/7/14-day steps and the
 * fixed-mistake badges work exactly as in the session. Questions not yet due can
 * be practised in 'extra' mode, which never moves them out of the box early
 * (a wrong answer brings one back tomorrow, as usual).
 */
export async function fixMistakes(root, onExit) {
  setHomeMode('nav');
  const ctx = { sessionId: uid('x'), date: todayIST() };
  const ids = Object.keys(app.state.mistakes);
  const back = () => h('button.btn', { type: 'button', onclick: onExit }, 'Back to home');
  clear(root);
  if (!ids.length) {
    root.append(h('div.card.center', h('h2.title', '🧰 Fix my mistakes'), h('p.lead', 'Your Mistake box is empty! Every question you got wrong has been fixed. Well done!'), back()));
    say('Your mistake box is empty. Well done!');
    return;
  }
  const due = dueMistakes(10);
  let mode = 'review', items = due;
  if (!due.length) {
    const next = Object.values(app.state.mistakes).map((m) => m.due).sort()[0];
    const all = ids.map((id) => materialise(id)).filter(Boolean).filter((q) => !flaggedSet().has(q.id));
    const go = h('button.btn.btn-teal', { type: 'button' }, 'Practise them anyway');
    root.append(h('div.card', h('h2.title', '🧰 Fix my mistakes'),
      h('p.lead', ids.length === 1 ? `1 question is in your box, but it is not due yet. It comes back on ${fmtDay(next)}.` : `${ids.length} questions are in your box, but none are due yet. The next one comes back on ${fmtDay(next)}.`),
      h('p.small', 'Waiting a few days before trying again helps you remember for longer. You can still practise them now; this will not take them out of the box early.'),
      h('div.row-btns', go, back())));
    const ok = await new Promise((res) => { go.addEventListener('click', () => res(true), { once: true }); });
    if (!ok) return;
    mode = 'extra'; items = all.slice(0, 10);
  } else {
    const go = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Start fixing');
    root.append(h('div.card', h('h2.title', '🧰 Fix my mistakes'),
      h('p.lead', `${due.length} question${due.length === 1 ? ' is' : 's are'} ready to fix today.`),
      h('p.small', 'Get a question right twice, a few days apart, and it leaves the box for good.'),
      h('div.row-btns', go, back())));
    await new Promise((res) => go.addEventListener('click', res, { once: true }));
  }
  setHomeMode('activity');
  let i = 0;
  const r = await practice(root, { title: '🧰 Fix my mistakes', getNext: () => items[i++] || null, seconds: 600, maxItems: items.length, mode, ctx });
  const fixed = r.events.filter((e) => e.type === 'retired').length;
  noteProgress(app.state);
  enqueue({ answers: r.rows }, touch());
  checkBadges();
  sync();
  setHomeMode('nav');
  clear(root);
  const left = Object.keys(app.state.mistakes).length;
  root.append(h('div.card.center', h('h2.title', 'Nice work!'),
    h('p', `${r.right} of ${r.total} right.${fixed ? ` ${fixed} question${fixed === 1 ? '' : 's'} fixed for good!` : ''}`),
    h('p.small', left ? `${left} question${left === 1 ? '' : 's'} still in your Mistake box.` : 'Your Mistake box is empty!'),
    h('button.btn.btn-primary', { type: 'button', onclick: onExit }, 'Back to home')));
  if (fixed) say(`${fixed} fixed for good!`);
}
function fmtDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

export { topicName };
