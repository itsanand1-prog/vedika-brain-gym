// Question screens: practice (one at a time, explanation after each) and
// timed tests (mini-test and mock: answers checked at the end).
import { h, clear, sleep, uid } from '../util.js';
import { say, stop, voiceOn } from '../speech.js';
import { noteAnswer, message, chapterFor, suggestChapter } from '../careful.js';
import { app, touch } from '../state.js';
import { topicName } from './topics.js';
const shortTopic = (k) => topicName(k).replace(/ \(.*\)$/, '');
import { recordAnswer } from './engine.js';
import { animHelp } from '../school/player.js';

const LET = ['A', 'B', 'C', 'D'];

function plain(item) {
  return item.q + ' Options: ' + item.opts.map((o, i) => (item.svgOpts ? '' : LET[i] + ', ' + o)).join('. ');
}

function questionView(item, num, total) {
  const head = h('div.q-head', h('span.pill', `${item.paper} · ${num}${total ? ' of ' + total : ''}`),
    h('button.say-again', { type: 'button', title: 'Read aloud', 'aria-label': 'Read aloud', onclick: () => say(plain(item), { force: true }) }, '🔊'));
  const q = h('div.qprompt', item.q);
  const fig = item.fig ? h('div.fig', { html: item.fig }) : null;
  const opts = h('div.opt-grid' + (item.svgOpts ? '.svg' : ''), item.opts.map((o, i) =>
    h('button.opt', { type: 'button', 'data-i': i }, h('span.optlet', LET[i]), item.svgOpts ? h('span.optsvg', { html: o }) : h('span', o))));
  return { el: h('div.card.qcard', head, q, fig, opts), opts };
}

function answerRow(item, ctx, chosen, correct, ms, mode) {
  return {
    answerId: uid('a'), sessionId: ctx.sessionId, date: ctx.date, qid: item.id, paper: item.paper, section: item.section, topic: item.topic,
    classLevel: item.cls, difficulty: item.diff, source: item.source, mode, correct, chosen, timeMs: Math.round(ms),
  };
}

/** A warning that covers the screen until she taps the button. The warning is read aloud. */
async function popup(root, text) {
  const btn = h('button.btn.btn-primary.btn-lg', { type: 'button' }, "I'll be careful");
  const box = h('div.popup-back', h('div.card.popup', { role: 'alertdialog', 'aria-label': 'Warning' }, h('div.popup-icon', '⚠️'), h('h2.title', 'Slow down!'), h('p', text), btn));
  root.appendChild(box);
  say(text, { force: true });
  await new Promise((res) => btn.addEventListener('click', res, { once: true }));
  stop();
  box.remove();
}

/** Times this question has been got wrong, from the Mistake box (0 if not in it). */
export function missCount(item) {
  const m = app.state.mistakes && app.state.mistakes[item.id];
  return m ? (m.misses || 1) : 0;
}

/**
 * Help after a second miss on the same Mistake box question (approved by Prasad, Dec 26):
 * the matching chapter's worked example, one step at a time, and the chapter put on the
 * home screen. Resolves when every step has been shown.
 */
function twoMissHelp(item, misses) {
  const ch = chapterFor(item.topic);
  if (!ch || !ch.examples || !ch.examples.length) return null;
  suggestChapter(item.topic);
  const ex = ch.examples[misses % ch.examples.length];
  const steps = h('ol.steps');
  const ans = h('p.exans', 'Answer: ', h('b', ex.ans));
  ans.hidden = true;
  const btn = h('button.btn.btn-sm.btn-teal', { type: 'button' }, 'Show the first step');
  let shown = 0, finish;
  const done = new Promise((res) => (finish = res));
  btn.addEventListener('click', () => {
    steps.appendChild(h('li', ex.steps[shown]));
    say(ex.steps[shown], { force: true });
    shown++;
    if (shown >= ex.steps.length) { ans.hidden = false; btn.remove(); finish(); }
    else btn.textContent = 'Next step';
  });
  const el = h('div.twomiss',
    h('b', '🧩 This question has tricked you more than once. Here is how to solve this kind, step by step.'),
    h('p', h('b', 'Example: '), ex.q), steps, ans, btn,
    h('p.small', `"${ch.title}" is waiting on your home screen if you want to practise more.`));
  return { el, done, intro: 'This question has tricked you more than once. Let us go through an example together. Tap to see each step.' };
}

/**
 * Hint with a cost (Fast ForWord review, 27 Dec 2026): before answering, she may take
 * away one wrong answer for 1 star. The answer still counts as usual for her rating.
 */
export function hintButton(item, opts) {
  const r = app.state.rewards;
  const b = h('button.btn.btn-sm.hintbtn', { type: 'button', disabled: (r.stars || 0) < 1 || item.opts.length < 3 }, '💡 Hint: take away a wrong answer (1 ⭐)');
  b.addEventListener('click', () => {
    if ((r.stars || 0) < 1) return;
    const wrong = [...opts.querySelectorAll('button')].filter((x, i) => i !== item.ans && !x.disabled);
    if (!wrong.length) return;
    const g = wrong[Math.floor(Math.random() * wrong.length)];
    g.disabled = true; g.classList.add('gone');
    r.stars -= 1;
    r.counters = r.counters || {};
    r.counters.hints = (r.counters.hints || 0) + 1;
    touch();
    b.disabled = true; b.textContent = '💡 One wrong answer taken away (−1 ⭐)';
    say('One wrong answer is gone.', { force: true });
  }, { once: true });
  return b;
}

/**
 * Practice flow. getNext() returns the next item or null. Stops when time or items run out.
 * Returns { rows, right, total, events }.
 */
export async function practice(root, { title, getNext, seconds, maxItems = 99, mode, ctx, onAnswered }) {
  clear(root);
  const timer = h('span.clock', '');
  const body = h('div');
  root.append(h('div.sess-head', h('h2.title', title), timer), body);
  const t0 = performance.now();
  const end = t0 + seconds * 1000;
  const tick = setInterval(() => {
    const left = Math.max(0, Math.round((end - performance.now()) / 1000));
    timer.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    timer.classList.toggle('low', left < 60);
  }, 500);
  const rows = [], events = [];
  let right = 0, n = 0;
  try {
    while (n < maxItems && performance.now() < end) {
      const item = getNext();
      if (!item) break;
      n++;
      clear(body);
      const { el, opts } = questionView(item, n);
      const hint = hintButton(item, opts);
      el.appendChild(h('div.hintrow', hint));
      body.appendChild(el);
      const qs = performance.now();
      const pick = await new Promise((res) => opts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => res(Number(b.dataset.i)), { once: true })));
      stop();
      hint.disabled = true;
      const ms = performance.now() - qs;
      const ok = pick === item.ans;
      if (ok) right++;
      opts.querySelectorAll('button').forEach((b, i) => { b.disabled = true; if (i === item.ans) b.classList.add('right'); if (i === pick && !ok) b.classList.add('wrong'); });
      events.push(...recordAnswer(item, ok, mode));
      rows.push(answerRow(item, ctx, pick, ok, ms, mode));
      onAnswered && onAnswered(ok);
      const care = ctx && ctx.sessionId ? noteAnswer(ctx.sessionId, item, ok, ms, mode) : { kind: 'none' };
      const warn = message(care);
      const fb = h('div.fb.' + (ok ? 'ok' : 'bad'),
        h('b', ok ? 'Correct!' : `Not this time. The answer is ${LET[item.ans]}.`),
        h('p', item.exp, ' ', h('button.say-again', { type: 'button', 'aria-label': 'Read explanation', onclick: () => say(item.exp, { force: true }) }, '🔊')),
        warn && care.kind !== 'popup' ? h('p.carenote' + (care.kind === 'cleared' ? '.good' : ''), (care.kind === 'cleared' ? '🌟 ' : '⚠️ ') + warn) : null,
        care.practise ? h('p.carenote.good', `📖 ${shortTopic(item.topic)} looks tricky today. A button to practise "${care.practise.title}" is waiting on your home screen.`) : null,
        h('div.qid', 'Question id: ' + item.id));
      el.appendChild(fb);
      const label = performance.now() < end && n < maxItems ? 'Next question' : 'Finish';
      const next = h('button.btn.btn-primary.btn-lg', { type: 'button' }, label);
      el.appendChild(h('div.sess-foot', next));
      if (!ok) {
        // After a wrong answer, Next waits until the reason has been read out (8 seconds with the voice off).
        next.disabled = true;
        next.textContent = '👂 Listen to why…';
        if (care.kind === 'popup') await popup(root, warn);
        else if (warn) await say(warn, { force: true });
        if (care.practise) await say(`${shortTopic(item.topic)} looks tricky today. You can practise it from your home screen.`);
        const t = performance.now();
        await say('Let us look at why. ' + item.exp);
        const left = (voiceOn() ? 3000 : 8000) - (performance.now() - t);
        if (left > 0) await sleep(left);
        // step-by-step animation for picture questions (counting shapes, shaded parts, clocks).
        // Next is never held back by it; the first miss of a kind only offers "Show me".
        const anim = item.anim ? animHelp(item.anim, 'imo:' + item.anim.kind) : null;
        if (anim) fb.appendChild(anim.el);
        const misses = (mode === 'review' || mode === 'extra') ? missCount(item) : 0;
        const help = misses >= 2 ? twoMissHelp(item, misses) : null;
        if (help) {
          fb.appendChild(help.el);
          next.textContent = '👆 Go through the steps first';
          say(help.intro);
          await help.done;
        }
        next.disabled = false;
        next.textContent = label;
      } else if (warn) say(warn, { force: true });
      next.focus();
      await new Promise((res) => next.addEventListener('click', res, { once: true }));
      stop();
    }
  } finally {
    clearInterval(tick);
  }
  return { rows, right, total: n, events };
}

/** Timed test: free navigation, answers checked at the end. Returns { rows, right, marks, maxMarks }. */
export async function timedTest(root, { title, items, seconds, mode, ctx }) {
  clear(root);
  const chosen = new Array(items.length).fill(null);
  const spent = new Array(items.length).fill(0);
  let cur = 0, shownAt = performance.now();
  const timer = h('span.clock', '');
  const pal = h('div.palette');
  const body = h('div');
  root.append(h('div.sess-head', h('h2.title', title), timer), pal, body);
  const end = performance.now() + seconds * 1000;
  let finish;
  const done = new Promise((res) => (finish = res));
  const tick = setInterval(() => {
    const left = Math.max(0, Math.round((end - performance.now()) / 1000));
    timer.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    timer.classList.toggle('low', left < 120);
    if (left <= 0) finish();
  }, 500);

  const dots = items.map((_, i) => { const d = h('button.dot', { type: 'button', onclick: () => go(i) }, String(i + 1)); pal.appendChild(d); return d; });
  function go(i) {
    spent[cur] += performance.now() - shownAt; shownAt = performance.now();
    cur = i; render();
  }
  function render() {
    stop();
    clear(body);
    const item = items[cur];
    const { el, opts } = questionView(item, cur + 1, items.length);
    opts.querySelectorAll('button').forEach((b, i) => {
      if (chosen[cur] === i) b.classList.add('sel');
      b.addEventListener('click', () => { chosen[cur] = i; dots[cur].classList.add('done'); opts.querySelectorAll('button').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); });
    });
    const back = h('button.btn', { type: 'button', disabled: cur === 0, onclick: () => go(cur - 1) }, '◀ Back');
    const next = cur < items.length - 1 ? h('button.btn.btn-teal', { type: 'button', onclick: () => go(cur + 1) }, 'Next ▶') : null;
    const fin = h('button.btn.btn-primary', { type: 'button', onclick: () => { if (chosen.includes(null) && !confirmFinish()) return; finish(); } }, 'Finish test');
    el.appendChild(h('div.sess-foot', back, next, h('span', { style: { flex: 1 } }), fin));
    body.appendChild(el);
    dots.forEach((d, i) => d.classList.toggle('cur', i === cur));
  }
  function confirmFinish() { return window.confirm('Some questions have no answer yet. Finish anyway?'); }
  render();
  await done;
  clearInterval(tick);
  spent[cur] += performance.now() - shownAt;
  stop();

  const rows = [];
  let right = 0, marks = 0, maxMarks = 0;
  items.forEach((item, i) => {
    const mk = item.marks || 1;
    maxMarks += mk;
    const ok = chosen[i] === item.ans;
    if (ok) { right++; marks += mk; }
    recordAnswer(item, ok, mode);
    rows.push(answerRow(item, ctx, chosen[i] === null ? '' : chosen[i], ok, spent[i], mode));
  });

  clear(root);
  root.append(h('div.card.scorecard', h('div.score', String(marks), h('span', ' / ' + maxMarks)), h('div', h('b', title + ' done'), h('p', `${right} of ${items.length} correct.`))));
  const list = h('div.revlist');
  items.forEach((item, i) => {
    const ok = chosen[i] === item.ans;
    list.appendChild(h('details.rev.' + (ok ? 'ok' : chosen[i] === null ? 'skip' : 'bad'),
      h('summary', h('span.revno', String(i + 1)), ' ', item.q.slice(0, 90) + (item.q.length > 90 ? '…' : '')),
      item.fig ? h('div.fig', { html: item.fig }) : null,
      h('p', 'Your answer: ', chosen[i] === null ? 'none' : LET[chosen[i]], ' · Correct: ', LET[item.ans]),
      item.svgOpts ? h('div.opt-grid.svg.small', item.opts.map((o, k) => h('div.opt' + (k === item.ans ? '.right' : ''), h('span.optlet', LET[k]), h('span.optsvg', { html: o })))) : h('p', item.opts.map((o, k) => `${LET[k]}. ${o}`).join('   ')),
      h('p.exp', item.exp), h('div.qid', 'Question id: ' + item.id)));
  });
  root.appendChild(list);
  const cont = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Continue');
  root.appendChild(h('div.sess-foot', cont));
  await new Promise((res) => cont.addEventListener('click', res, { once: true }));
  return { rows, right, marks, maxMarks };
}

export { sleep };
