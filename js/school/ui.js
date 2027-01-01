// School revision screens: its own 12-minute sub-session, School notes, and Fix school
// mistakes (Prasad, 26 Dec 2026). Kept apart from the daily session and the Olympiad
// mistake box; no careless-answer penalties here.
import { h, clear, uid, todayIST, isoNow, sleep, toast, R as RAND } from '../util.js';
import { app, touch } from '../state.js';
import { enqueue, sync } from '../api.js';
import { say, stop, voiceOn, listen, listenAvailable } from '../speech.js';
import { addStars } from '../rewards.js';
import { loadSchool } from './content.js';
import * as E from './engine.js';
import { animHelp } from './player.js';
import * as C from '../config.js';

const SUBJ = { evs: ['EVS', '🌍'], maths: ['Maths', '➗'], english: ['English', '🔤'], hindi: ['Hindi', 'अ'] };
const LET = ['A', 'B', 'C', 'D'];
export const school = () => (app.state.school = E.normaliseSchool(app.state.school));
export const focusList = () => String(app.settings.schoolFocus || '').split(',').map((x) => x.trim()).filter(Boolean);

/**
 * One-time Revision Nest import (stage 3): the parent loads the file on the Parent page; the data script
 * keeps it as a setting. Applied once: chapter levels (never lowered), answer counts, stars, badges,
 * open Revision Nest mistakes (they make their chapters come up sooner) and the session history.
 */
export function applyImport() {
  let imp = null;
  try { imp = app.settings.schoolImport ? JSON.parse(app.settings.schoolImport) : null; } catch { imp = null; }
  const s = school();
  if (!imp || !imp.v || s.imp === imp.v) return false;
  for (const [id, m] of Object.entries(imp.mods || {})) {
    const cs = E.chState(s, id);
    cs.lvl = Math.max(cs.lvl, Math.min(3, Math.max(1, m.lvl | 0)));
    cs.att += m.att | 0; cs.tot += m.tot | 0; cs.cor += m.cor | 0;
    if (m.last && (!cs.last || m.last > cs.last)) cs.last = m.last;
  }
  const base = {}; for (const id of Object.keys(imp.mods || {})) base[id] = E.chState(s, id).tot;
  s.rn = { base, badges: (imp.badges || []).map((b) => b.label || b.id), mistakes: (imp.mistakes || []).map((x) => ({ label: x.label, chapter: x.chapter, wrong: x.wrong, right: x.right })), sessions: (imp.sessions || []).length, from: (imp.sessions || [])[0] ? imp.sessions[0].d : '', to: (imp.sessions || []).length ? imp.sessions[imp.sessions.length - 1].d : '', stars: imp.stars | 0 };
  if (imp.stars > 0) addStars(Math.min(500, imp.stars | 0));
  s.imp = imp.v;
  touch();
  enqueue(null, app.state); // keep it with her saved progress, so it is applied only once on any device
  sync().catch(() => {});
  return true;
}

/* ------------------------------------------------------ Saturday check --- */
const isSaturday = (ymd) => new Date(ymd + 'T00:00:00Z').getUTCDay() === 6;
/** Chapters for the Saturday check: ticked chapters she worked on in the past week, else any ticked chapter with a part read. */
export function weekChapters(today = todayIST()) {
  const s = school();
  const from = new Date(Date.parse(today + 'T00:00:00Z') - 6 * 86400000).toISOString().slice(0, 10);
  const ticked = focusList().filter((id) => s.c[id] && s.c[id].rd);
  const week = ticked.filter((id) => (s.c[id].last || '') >= from);
  return week.length ? week : ticked;
}
/** The Saturday check is due: a Saturday from 2 January 2027, not yet done today, with something read. */
export function checkDue(today = todayIST()) {
  const s = school();
  return isSaturday(today) && today >= C.SCHOOL_CHECK_FROM && !(s.wk && s.wk[today]) && weekChapters(today).length > 0;
}
export function schoolCheck(root, back) {
  return runSchool(root, back, { mode: 'check', chapters: weekChapters(), maxQ: C.SCHOOL_CHECK_Q, seconds: 15 * 60, title: '📝 Saturday school check' });
}

/* ------------------------------------------------------------ home card --- */
export function schoolCard(nav) {
  const fresh = applyImport();
  const s = school();
  const due = Object.values(s.m).filter((m) => m[1] <= todayIST()).length;
  const n = focusList().length;
  return h('div.card.schoolcard',
    h('b', '📚 School revision'),
    h('p.small', n ? `Read a short summary, then answer questions on it. About ${Math.round(C.SCHOOL_SEC / 60)} minutes. Separate from your daily session.` : 'A parent ticks the chapters done in school on the Parent page. Then your school revision starts here.'),
    checkDue() && nav.schoolCheck ? h('div.row-btns', h('button.btn.btn-primary.btn-lg', { type: 'button', onclick: nav.schoolCheck }, `📝 Saturday school check (${C.SCHOOL_CHECK_Q} questions)`)) : null,
    h('div.row-btns',
      h('button.btn.btn-primary', { type: 'button', disabled: !n, onclick: nav.school }, '▶ Start school revision'),
      h('button.btn.btn-teal', { type: 'button', disabled: !n, onclick: nav.schoolNotes }, '📒 School notes'),
      h('button.btn.btn-sun', { type: 'button', disabled: !Object.keys(s.m).length, onclick: nav.schoolFix }, `🧰 Fix school mistakes${Object.keys(s.m).length ? ` (${Object.keys(s.m).length})` : ''}`)),
    due ? h('p.small', `${due} school mistake${due === 1 ? ' is' : 's are'} ready to try again.`) : null,
    s.rn && s.rn.badges.length ? h('p.small', `🏅 From Revision Nest: ${s.rn.badges.join(', ')}.`) : null,
    fresh && s.rn ? h('p.note', `🎁 Your Revision Nest progress has arrived: ${s.rn.stars} stars and ${s.rn.badges.length} badges.`) : null);
}

/* ------------------------------------------------------- reading a part --- */
function lineEl(x) { return h('li', E.lineParts(x).map((p) => (typeof p === 'string' ? p : h('b', p.b)))); }
const plainLine = (x) => E.parseLine(x).text;

function partView(ch, pi) {
  const p = ch.parts[pi];
  const sets = (p.sets || []).map((s) => h('div.setbox', h('b', s.name),
    s.pairs ? h('ul.setlist', s.pairs.map((pr) => h('li', h('b', pr[0]), ' → ', pr[1]))) :
    s.cats ? h('div.catgrid', Object.entries(s.cats).map(([c, it]) => h('div', h('b', c), h('p.small', it.join(', '))))) :
    s.steps ? h('ol.steps', s.steps.map((x) => h('li', x))) :
    s.words ? h('p.wordlist', { lang: s.lang === 'hi' ? 'hi' : 'en' }, s.words.map((w) => (typeof w === 'string' ? w : w.w)).join(' · ')) : null));
  return h('div', h('h3.title', p.t), h('ul.readlist', (p.lines || []).map((x) => lineEl(typeof x === 'string' ? x : x.x))), sets);
}
function partSpeech(ch, pi) {
  const p = ch.parts[pi];
  const bits = [p.t + '.', ...(p.lines || []).map((x) => plainLine(typeof x === 'string' ? x : x.x))];
  (p.sets || []).forEach((s) => { bits.push(s.name + '.'); if (s.pairs) s.pairs.forEach((pr) => bits.push(`${pr[0]}: ${pr[1]}.`)); if (s.cats) Object.entries(s.cats).forEach(([c, it]) => bits.push(`${c}: ${it.join(', ')}.`)); if (s.steps) s.steps.forEach((x, i) => bits.push(`${i + 1}. ${x}.`)); });
  return bits.join(' ');
}
/** Reading screen. Resolves when she taps "I have read it" (enabled after a fair reading time). */
async function readPart(body, ch, pi, { first = true } = {}) {
  clear(body);
  const words = partSpeech(ch, pi).split(/\s+/).length;
  const btn = h('button.btn.btn-primary.btn-lg', { type: 'button', disabled: true }, '⏳ Read it first…');
  const card = h('div.card.readcard',
    h('div.q-head', h('span.pill', `${SUBJ[ch.subject][1]} ${ch.title} · part ${pi + 1} of ${ch.parts.length}`),
      h('button.say-again', { type: 'button', 'aria-label': 'Read aloud', onclick: () => say(partSpeech(ch, pi), { force: true, rate: 0.9, lang: ch.lang }) }, '🔊')),
    h('p.small', first ? 'Read this carefully. The questions that follow are only about what is here.' : 'Read this part.'),
    partView(ch, pi), h('div.sess-foot', btn));
  body.appendChild(card);
  const t0 = performance.now();
  if (voiceOn()) say(partSpeech(ch, pi), { rate: 0.9, lang: ch.lang });
  const need = Math.min(45000, Math.max(8000, words * 250));
  while (performance.now() - t0 < need) { await sleep(500); }
  btn.disabled = false; btn.textContent = 'I have read it ✓';
  await new Promise((res) => btn.addEventListener('click', res, { once: true }));
  stop();
  E.markRead(school(), ch.id, pi);
  touch();
}

/* ----------------------------------------------------------- question UI --- */
function qHead(q, ix, n) {
  const ch = ix.chapters.get(q.ch);
  return h('div.q-head', h('span.pill', `${SUBJ[ch.subject][1]} ${ch.title} · ${n}`),
    h('button.say-again', { type: 'button', 'aria-label': 'Read aloud', onclick: () => say(q.audio || speakQ(q), { force: true, lang: q.lang }) }, '🔊'));
}
function speakQ(q) {
  let t = q.prompt.replace(/____/g, ' blank ');
  if (q.type === 'mcq') t += ' Options: ' + q.opts.map((o, i) => `${LET[i]}, ${o}`).join('. ');
  if (q.type === 'tf') t += q.lang === 'hi' ? ' सही या गलत?' : ' True or false?';
  return t.replace(/(\d+)\/(\d+)/g, '$1 over $2').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ');
}
const tapOnce = (els) => new Promise((res) => els.forEach((b, i) => b.addEventListener('click', () => res(i), { once: true })));

/** For the automated tests only: lets a test bot see the current question. */
export const testHooks = {};

/** Re-read and try again after a wrong answer (Fast ForWord review, 27 Dec 2026): reading questions with 3 or more choices. */
export const canRetry = (q) => q.type === 'mcq' && q.subject !== 'maths' && !!(q.look && q.look.length) && q.opts.length >= 3;

/** The second try: tried choice taken away, summary shown and read out. No star; the first answer is what counts. */
async function retryQ(card, q, res) {
  const HI = q.lang === 'hi';
  const box = h('div.fb.bad.retrybox', h('b', HI ? 'इस बार नहीं। अपना सार फिर से पढ़ो, फिर एक बार और चुनो।' : 'Not this time. Read your summary again, then choose once more.'),
    h('div.lookbox', h('b', '📒 From your summary:'), h('ul.readlist', q.look.map(lineEl))));
  card.appendChild(box);
  const t = performance.now();
  await say((HI ? 'अपना सार फिर से पढ़ो। ' : 'Read your summary again. ') + q.look.map(plainLine).join(' '), { lang: q.lang });
  const left = (voiceOn() ? 1500 : 6000) - (performance.now() - t);
  if (left > 0) await sleep(left);
  const btns = [...res.retry.opts.children];
  btns.forEach((b, i) => { if (i !== res.retry.pick) b.disabled = false; else b.classList.add('gone'); });
  box.appendChild(h('p', HI ? 'अब फिर से चुनो।' : 'Now choose again.'));
  const live = btns.filter((_, i) => i !== res.retry.pick);
  const p2 = btns.indexOf(live[await tapOnce(live)]);
  const ok2 = p2 === q.ans;
  btns.forEach((b, i) => { b.disabled = true; if (i === q.ans) b.classList.add('right'); if (i === p2 && !ok2) b.classList.add('wrong'); });
  box.appendChild(h('p', ok2 ? h('b', HI ? '✅ हाँ, यही है। सार ने मदद की!' : '✅ Yes, that is it. Reading again helped!') : ['The answer is ', h('b', q.opts[q.ans]), '.']));
  say(ok2 ? (HI ? 'हाँ, यही है।' : 'Yes, that is it.') : '', { lang: q.lang });
  return ok2;
}

/** Ask one question; resolves { ok, given, looked, score, max } once she has answered. */
async function askQ(card, q, ix) {
  if (testHooks.ask) testHooks.ask(q);
  const look = h('button.btn.btn-sm.lookbtn', { type: 'button' }, '👀 Look back');
  let looked = false;
  const lookBox = h('div.lookbox'); lookBox.hidden = true;
  look.addEventListener('click', () => { looked = true; lookBox.hidden = false; clear(lookBox).append(h('b', 'From your summary:'), h('ul.readlist', q.look.map(lineEl))); look.disabled = true; });
  const foot = h('div.sess-foot', q.look && q.look.length && q.subject !== 'maths' ? look : null);
  card.append(h('div.qprompt', q.prompt), q.fig ? h('div.fig', { html: q.fig }) : null);
  if (q.audio) {
    // listening questions: the word is said, never shown
    card.append(h('div.row-btns', h('button.btn.btn-teal', { type: 'button', onclick: () => say(q.audio, { force: true, rate: 0.8, lang: q.lang }) }, '🔊 Hear it again')));
    say(q.audio, { force: true, rate: 0.8, lang: q.lang });
  }
  const HI = q.lang === 'hi';
  let res;
  if (q.type === 'mcq') {
    const opts = h('div.opt-grid', q.opts.map((o, i) => h('button.opt', { type: 'button' }, h('span.optlet', LET[i]), h('span', o))));
    card.append(opts, lookBox, foot);
    const pick = await tapOnce([...opts.children]);
    const ok = pick === q.ans;
    // a wrong answer on a reading question: the answer stays hidden, she re-reads and tries again (see feedback)
    const retry = !ok && !looked && canRetry(q);
    [...opts.children].forEach((b, i) => { b.disabled = true; if (i === q.ans && !retry) b.classList.add('right'); if (i === pick && !ok) b.classList.add('wrong'); });
    res = { ok, given: q.opts[pick], retry: retry ? { opts, pick } : null };
  } else if (q.type === 'tf') {
    const row = h('div.opt-row', h('button.opt.opt-big', { type: 'button' }, HI ? '✔ सही' : '✔ True'), h('button.opt.opt-big', { type: 'button' }, HI ? '✘ गलत' : '✘ False'));
    card.append(row, lookBox, foot);
    const pick = (await tapOnce([...row.children])) === 0;
    const ok = pick === q.ans;
    [...row.children].forEach((b, i) => { b.disabled = true; if ((i === 0) === q.ans) b.classList.add('right'); else if (!ok) b.classList.add('wrong'); });
    res = { ok, given: pick ? 'true' : 'false' };
  } else if (q.type === 'type') {
    const inp = h('input.inp.typein', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Your answer', placeholder: 'Type the missing word' });
    const go = h('button.btn.btn-primary', { type: 'button' }, 'Done');
    card.append(h('div.typerow', inp, go), lookBox, foot);
    inp.focus();
    await new Promise((r2) => { go.addEventListener('click', r2, { once: true }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && inp.value.trim()) r2(); }); });
    inp.disabled = true; go.disabled = true;
    res = { ok: E.typedOk(inp.value, q.accept), given: inp.value };
  } else if (q.type === 'match') res = await matchQ(card, q, lookBox, foot);
  else if (q.type === 'sort') res = await sortQ(card, q, lookBox, foot);
  else if (q.type === 'order') res = await orderQ(card, q, lookBox, foot);
  else if (q.type === 'num' || q.type === 'steps') res = await mathsQ(card, q, foot);
  else if (q.type === 'tiles') res = await tilesQ(card, q, foot);
  else if (q.type === 'speak') res = await speakQ2(card, q, foot);
  look.disabled = true;
  return { ...res, looked };
}

/** Build the heard word from tiles (letters, or written syllables in Hindi). */
function tilesQ(card, q, foot) {
  return new Promise((done) => {
    const picked = [];
    const slot = h('div.tileslot', { 'aria-live': 'polite' });
    const tiles = q.tiles.map((t, i) => h('button.tile', { type: 'button', 'data-i': i }, t));
    const pool = h('div.tilepool', tiles);
    const undo = h('button.btn.btn-sm', { type: 'button' }, '⌫ Undo');
    const go = h('button.btn.btn-primary', { type: 'button', disabled: true }, 'Done');
    const draw = () => { slot.textContent = picked.map((i) => q.tiles[i]).join('') || ' '; tiles.forEach((b, i) => { b.disabled = picked.includes(i); }); go.disabled = !picked.length; };
    tiles.forEach((b, i) => b.addEventListener('click', () => { picked.push(i); draw(); }));
    undo.addEventListener('click', () => { picked.pop(); draw(); });
    go.addEventListener('click', () => {
      tiles.forEach((b) => { b.disabled = true; }); undo.disabled = true; go.disabled = true;
      const given = picked.map((i) => q.tiles[i]).join('');
      const ok = given.normalize('NFC') === q.answerText.normalize('NFC');
      slot.classList.add(ok ? 'right' : 'wrong');
      done({ ok, given });
    });
    card.append(slot, pool, h('div.row-btns', undo, go), foot);
    draw();
  });
}

/** "Say it": she reads the word aloud and the browser checks it. After two tries she can mark it herself. */
function speakQ2(card, q, foot) {
  return new Promise((done) => {
    const word = h('div.sayword', { lang: q.lang === 'hi' ? 'hi' : 'en' }, q.word);
    const status = h('p.small', 'Press the microphone, then say the word.');
    const mic = h('button.btn.btn-primary.btn-lg', { type: 'button' }, '🎤 Say it');
    const self = h('button.btn.btn-sm', { type: 'button', hidden: true }, '🙋 I said it');
    const hear = h('button.btn.btn-sm.btn-teal', { type: 'button' }, '🔊 How does it sound?');
    let tries = 0;
    hear.addEventListener('click', () => say(q.word, { force: true, rate: 0.8, lang: q.lang }));
    const norm = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[\u093C\u0901]/g, '').replace(/[.,!?।'"]/g, '').replace(/\s+/g, '').trim();
    mic.addEventListener('click', async () => {
      mic.disabled = true; status.textContent = '👂 Listening…';
      const heard = await listen(q.lang, 6000);
      tries++;
      const ok = heard.some((x) => q.accept.some((a) => norm(x) === norm(a) || norm(x).split(' ').includes(norm(a))));
      if (ok) { status.textContent = `✅ I heard "${heard[0]}".`; self.hidden = true; hear.disabled = true; done({ ok: true, given: heard[0] }); return; }
      status.textContent = heard.length ? `I heard "${heard[0]}". Try again, slowly and clearly.` : 'I did not hear anything. Try again, a little louder.';
      mic.disabled = false;
      if (tries >= 2) self.hidden = false;
    });
    self.addEventListener('click', () => { mic.disabled = true; self.disabled = true; hear.disabled = true; done({ ok: true, given: '(said it)', self: true }); });
    card.append(word, q.hint ? h('p.small.muted', q.hint) : null, h('div.row-btns', mic, hear, self), status, foot);
  });
}

function matchQ(card, q, lookBox, foot) {
  const R = RAND;
  const lefts = q.pairs.map((p) => p[0]), rights = R.shuffle(q.pairs.map((p) => p[1]));
  const chosen = {}; let cur = null;
  const lcol = h('div.mcol'), rcol = h('div.mcol');
  const COLS = ['#ffb703', '#7fd1c7', '#b9c6ff', '#ffb3c8'];
  const lb = lefts.map((l, i) => h('button.opt.mitem', { type: 'button', onclick: () => { cur = i; lb.forEach((b) => b.classList.remove('sel')); lb[i].classList.add('sel'); } }, l));
  const rb = rights.map((r, j) => h('button.opt.mitem', { type: 'button', onclick: () => {
    if (cur === null) return toast('Tap a word on the left first.');
    for (const k of Object.keys(chosen)) if (chosen[k] === j) delete chosen[k];
    chosen[cur] = j; paint(); cur = null; lb.forEach((b) => b.classList.remove('sel')); check.disabled = Object.keys(chosen).length < lefts.length;
  } }, r));
  function paint() { lb.forEach((b, i) => { b.style.background = chosen[i] !== undefined ? COLS[i] : ''; }); rb.forEach((b, j) => { const i = Object.keys(chosen).find((k) => chosen[k] === j); b.style.background = i !== undefined ? COLS[i] : ''; }); }
  lcol.append(...lb); rcol.append(...rb);
  const check = h('button.btn.btn-primary', { type: 'button', disabled: true }, 'Check');
  card.append(h('p.small', 'Tap a word on the left, then its partner on the right.'), h('div.matchgrid', lcol, rcol), lookBox, h('div.sess-foot', check), foot);
  return new Promise((res) => check.addEventListener('click', () => {
    let right = 0;
    lefts.forEach((l, i) => { const ok = rights[chosen[i]] === q.pairs[i][1]; if (ok) right++; lb[i].classList.add(ok ? 'right' : 'wrong'); lb[i].disabled = true; });
    rb.forEach((b) => (b.disabled = true)); check.remove();
    res({ ok: right === lefts.length, given: `${right}/${lefts.length}`, score: right, max: lefts.length });
  }, { once: true }));
}

function sortQ(card, q, lookBox, foot) {
  const place = {}; let cur = null;
  const chips = q.items.map((it, i) => h('button.opt.chipitem', { type: 'button', onclick: () => { cur = i; chips.forEach((c) => c.classList.remove('sel')); chips[i].classList.add('sel'); } }, it.t));
  const pool = h('div.chippool', chips);
  const bins = q.bins.map((b, k) => h('div.bin', h('button.btn.btn-sm.btn-teal', { type: 'button', onclick: () => {
    if (cur === null) return toast('Tap a word first.');
    place[cur] = k; bins[k].querySelector('.binitems').appendChild(chips[cur]); chips[cur].classList.remove('sel'); cur = null; check.disabled = Object.keys(place).length < q.items.length;
  } }, `Put in: ${b}`), h('div.binitems')));
  const check = h('button.btn.btn-primary', { type: 'button', disabled: true }, 'Check');
  card.append(h('p.small', 'Tap a word, then tap the group it belongs to.'), pool, h('div.bingrid', bins), lookBox, h('div.sess-foot', check), foot);
  return new Promise((res) => check.addEventListener('click', () => {
    let right = 0;
    q.items.forEach((it, i) => { const ok = place[i] === it.bin; if (ok) right++; chips[i].classList.add(ok ? 'right' : 'wrong'); chips[i].disabled = true; if (!ok) chips[i].title = `Belongs in: ${q.bins[it.bin]}`; });
    bins.forEach((b) => (b.querySelector('button').disabled = true)); check.remove();
    res({ ok: right === q.items.length, given: `${right}/${q.items.length}`, score: right, max: q.items.length, fixText: q.items.filter((it, i) => place[i] !== it.bin).map((it) => `${it.t} → ${q.bins[it.bin]}`).join(', ') });
  }, { once: true }));
}

function orderQ(card, q, lookBox, foot) {
  const shuffled = RAND.shuffle(q.seq.map((t, i) => ({ t, i })));
  const picked = [];
  const list = h('ol.orderlist');
  const btns = shuffled.map((s) => h('button.opt.chipitem', { type: 'button', onclick: (e) => { picked.push(s); e.currentTarget.disabled = true; list.appendChild(h('li', s.t)); check.disabled = picked.length < q.seq.length; } }, s.t));
  const undo = h('button.btn.btn-sm', { type: 'button', onclick: () => { const s = picked.pop(); if (!s) return; list.lastChild.remove(); btns[shuffled.indexOf(s)].disabled = false; check.disabled = true; } }, '↩ Undo');
  const check = h('button.btn.btn-primary', { type: 'button', disabled: true }, 'Check');
  card.append(h('p.small', 'Tap them in the right order, first to last.'), h('div.chippool', btns), list, lookBox, h('div.sess-foot', undo, check), foot);
  return new Promise((res) => check.addEventListener('click', () => {
    let right = 0; [...list.children].forEach((li, k) => { const ok = picked[k].i === k; if (ok) right++; li.classList.add(ok ? 'good' : 'bad'); });
    undo.remove(); check.remove();
    res({ ok: right === q.seq.length, given: picked.map((p) => p.i).join(','), score: right, max: q.seq.length });
  }, { once: true }));
}

/* ------------------------------------------------- maths: answer + check --- */
export function normNum(v, fmt) {
  const s = String(v ?? '').trim().toLowerCase().replace(/[,\s]/g, '').replace(/(rs|km|cm|mm|m|kg|g|ml|l|days|minutes|mins|min)$/, '');
  if (fmt === 'time') { const m = s.match(/^(\d{1,2})[:.](\d{2})$/); return m ? `${Number(m[1])}:${m[2]}` : s; }
  if (fmt === 'frac') { const m = s.match(/^(\d+)\/(\d+)$/); return m ? `${Number(m[1])}/${Number(m[2])}` : s; }
  return s === '' ? '' : String(Number(s));
}
export function sameAns(given, ans, fmt, equiv = false) {
  const g = normNum(given, fmt), a = normNum(ans, fmt);
  if (g === a) return true;
  if (fmt === 'frac' && equiv) { const [x, y] = g.split('/').map(Number), [p, r] = a.split('/').map(Number); return y > 0 && r > 0 && x * r === p * y; }
  return false;
}
function numInput(label, fmt, unit) {
  const inp = h('input.inp.numin', { type: 'text', inputmode: fmt === 'int' ? 'numeric' : fmt === 'dec' ? 'decimal' : 'text', autocomplete: 'off', 'aria-label': label || 'Answer', placeholder: fmt === 'dec' ? 'e.g. 0.25' : fmt === 'frac' ? 'e.g. 3/8' : fmt === 'time' ? 'e.g. 4:35' : '' });
  return { inp, el: h('label.numrow', label ? h('span', label) : null, inp, unit ? h('span.unit', unit) : null) };
}

/**
 * Maths answer with a check before it is marked (Prasad: she tends to skip checking
 * and the working). num: one answer box. steps: a box per step, each step earns a mark.
 */
async function mathsQ(card, q, foot) {
  const boxes = q.type === 'steps' ? q.steps.map((s) => numInput(s.label, q.fmt === 'frac' ? 'int' : q.fmt, '')) : [numInput('Answer:', q.fmt, q.unit)];
  const form = h('div.numform', boxes.map((b) => b.el));
  if (q.type === 'steps') card.append(h('p.small', 'Fill in every step. Each step earns a mark.'));
  const done = h('button.btn.btn-primary', { type: 'button' }, 'Done: now check it');
  const panel = h('div.checkpanel'); panel.hidden = true;
  card.append(form, h('div.sess-foot', done), panel, foot);
  boxes[0].inp.focus();
  const vals = () => boxes.map((b) => b.inp.value.trim());
  let checks = 0, passed = false;
  for (;;) {
    await new Promise((res) => done.addEventListener('click', () => { if (vals().some((v) => !v)) { toast('Fill in every box first.'); return; } res(); }));
    boxes.forEach((b) => (b.inp.disabled = true)); done.hidden = true; panel.hidden = false; clear(panel);
    const final = vals()[vals().length - 1];
    const ck = q.check || { kind: 'reread' };
    if (ck.kind === 'inverse') {
      const ci = numInput('', ck.fmt || 'int', '');
      const go = h('button.btn.btn-teal', { type: 'button' }, 'Check');
      panel.append(h('b', '🔍 Check your answer'), h('p', ck.ask(final, vals())), h('div.typerow', ci.el, go));
      ci.inp.focus();
      say('Now check your answer. ' + ck.ask(final, vals()).replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by '));
      await new Promise((res) => { go.addEventListener('click', () => { if (ci.inp.value.trim()) res(); }); ci.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ci.inp.value.trim()) res(); }); });
      checks++;
      const fits = sameAns(ci.inp.value, ck.target, ck.fmt || 'int');
      if (fits) { panel.append(h('p.good', `✓ Your check gives ${ck.target}. It fits!`)); passed = true; }
      else {
        panel.append(h('p.bad', `Your check gives ${ci.inp.value.trim()}, but it should come back to ${ck.target}. ${ck.explain || ''}`));
        if (checks < 2) {
          panel.append(h('p', 'Look at your working again. Change anything that is wrong, then check again.'));
          say('Your check does not fit. Look at your working again.');
          boxes.forEach((b) => (b.inp.disabled = false)); done.hidden = false; done.textContent = 'Done: check again';
          continue;
        }
      }
    } else {
      const yes = h('button.btn.btn-primary', { type: 'button', disabled: true }, 'Yes, it fits');
      const change = h('button.btn', { type: 'button' }, 'Change my answer');
      panel.append(h('b', '🔍 Check your answer'), h('p', 'Read the question again slowly. Does your answer answer exactly what it asks?'), ck.explain ? h('p.small', ck.explain) : null, h('div.sess-foot', yes, change));
      say('Read the question again slowly. ' + speakQ(q));
      setTimeout(() => (yes.disabled = false), 3000);
      const pick = await tapOnce([yes, change]);
      checks++;
      if (pick === 1 && checks < 3) { boxes.forEach((b) => (b.inp.disabled = false)); done.hidden = false; done.textContent = 'Done: check again'; panel.hidden = true; continue; }
      passed = true;
    }
    break;
  }
  const submit = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Submit answer');
  panel.append(h('div.sess-foot', submit));
  await new Promise((res) => submit.addEventListener('click', res, { once: true }));
  submit.remove();
  // marking
  let score, max;
  if (q.type === 'steps') {
    max = q.steps.length; score = 0;
    q.steps.forEach((s, i) => { const ok = sameAns(vals()[i], s.ans, 'int'); if (ok) score++; boxes[i].inp.classList.add(ok ? 'right' : 'wrong'); });
  } else { max = 1; score = sameAns(vals()[0], q.ans, q.fmt, q.equiv) ? 1 : 0; boxes[0].inp.classList.add(score ? 'right' : 'wrong'); }
  return { ok: score === max, given: vals().join(' | '), score, max, checked: passed };
}

/* ---------------------------------------------------- feedback after a q --- */
async function feedback(card, q, res) {
  const ok = res.ok && !res.looked;
  const lines = [];
  if (res.looked && res.ok) lines.push(h('b', '👀 Good, you found it in your summary. It will come back later so you can remember it without looking.'));
  else if (res.self) lines.push(h('b', '🙋 Thank you. Say it once more to yourself, slowly.'));
  else if (res.ok) lines.push(h('b', '✅ Correct!'));
  else lines.push(h('b', res.score ? `Not all right this time: ${res.score} of ${res.max}.` : 'Not this time.'));
  if (!res.ok) {
    if (q.type === 'mcq') lines.push(h('p', 'The answer is ', h('b', q.opts[q.ans]), '.'));
    if (q.type === 'tf') lines.push(h('p', q.ans ? 'This sentence is true.' : ['This sentence is false. ', q.fix ? h('span', 'Correct: ', h('b', q.fix)) : null]));
    if (q.type === 'type' || q.type === 'tiles') lines.push(h('p', 'The answer is ', h('b', q.answerText), '.'));
    if (q.type === 'match') lines.push(h('ul.readlist', q.pairs.map((p) => h('li', h('b', p[0]), ' → ', p[1]))));
    if (q.type === 'sort' && res.fixText) lines.push(h('p', 'These go here: ', h('b', res.fixText)));
    if (q.type === 'order') lines.push(h('ol.steps', q.seq.map((x) => h('li', x))));
    if (q.type === 'num') lines.push(h('p', 'The answer is ', h('b', String(q.ans) + (q.unit ? ' ' + q.unit : '')), '.'));
    if (q.type === 'steps') lines.push(h('ol.steps', q.steps.map((s) => h('li', s.label, ' ', h('b', String(s.ans))))));
  }
  if (res.retry) {
    // second try first; then the usual Next (no second reading of the summary)
    await retryQ(card, q, res);
    if (q.explain) card.appendChild(h('p', q.explain));
    const nx = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Next');
    card.appendChild(h('div.sess-foot', nx));
    nx.focus();
    await new Promise((r) => nx.addEventListener('click', r, { once: true }));
    stop();
    return;
  }
  const fb = h('div.fb.' + (ok ? 'ok' : 'bad'), lines);
  if (!res.ok && q.subject !== 'maths' && q.look && q.look.length) fb.append(h('div.lookbox', h('b', '📒 From your summary:'), h('ul.readlist', q.look.map(lineEl))));
  if (q.explain && (!res.ok || q.subject === 'maths')) fb.append(h('p', q.explain));
  card.appendChild(fb);
  let player = null;
  if (!res.ok && q.anim) { player = animHelp(q.anim, 'sch:' + (q.key || q.anim.kind)); if (player) fb.appendChild(player.el); }
  const next = h('button.btn.btn-primary.btn-lg', { type: 'button' }, 'Next');
  card.appendChild(h('div.sess-foot', next));
  if (!res.ok) {
    next.disabled = true; next.textContent = '📒 Read why first…';
    const t = performance.now();
    if (q.subject !== 'maths' && q.look) await say((q.lang === 'hi' ? 'अपना सार देखो। ' : 'Let us look at your summary. ') + q.look.map(plainLine).join(' '), { lang: q.lang });
    else if (q.explain) await say(q.explain.replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/(\d+)\/(\d+)/g, '$1 over $2'));
    const left = (voiceOn() ? 2000 : 6000) - (performance.now() - t);
    if (left > 0) await sleep(left);
    next.disabled = false; next.textContent = 'Next';
  } else say(res.looked ? 'Good, you found it.' : RAND.pick(['Correct!', 'Well done!', 'Yes!', 'Great!']));
  next.focus();
  await new Promise((r) => next.addEventListener('click', r, { once: true }));
  if (player) player.stop();
  stop();
}

/* -------------------------------------------------------------- session --- */
function answerRow(q, ctx, res, ms) {
  return { answerId: uid('a'), sessionId: ctx.sessionId, date: ctx.date, qid: q.key.slice(0, 120), paper: 'SCH', section: q.subject, topic: q.ch, classLevel: 4, difficulty: E.chState(school(), q.ch).lvl, source: q.form, mode: ctx.mode, correct: !!(res.ok && !res.looked), chosen: String(res.given ?? '').slice(0, 60), timeMs: Math.round(ms) };
}

/** The 12-minute school sub-session. */
export async function runSchool(root, back, { mode = 'school', chapters = null, maxQ = 99, seconds = C.SCHOOL_SEC, title = '📚 School revision' } = {}) {
  clear(root).appendChild(h('div.loading', 'Loading your school chapters…'));
  const ix = await loadSchool();
  const s = school();
  if (E.reviseSchool(ix, s)) { touch(); enqueue(null, app.state); } // revised chapters: changed parts are read again
  const today = todayIST();
  if (!ix) { clear(root).append(h('div.card', h('h2.title', 'School revision'), h('p', 'The school chapters are not loaded yet. A parent can load them on the Parent page.'), h('button.btn.btn-primary', { type: 'button', onclick: back }, 'Back'))); return; }
  const chosen = chapters || E.chooseChapters(ix, s, focusList(), today);
  if (!chosen.length) { clear(root).append(h('div.card', h('h2.title', 'School revision'), h('p', 'No chapters are ticked yet. A parent ticks the chapters done in school on the Parent page.'), h('button.btn.btn-primary', { type: 'button', onclick: back }, 'Back'))); return; }
  const ctx = { sessionId: uid('sch'), date: today, mode };
  E.OPT.speak = app.settings.schoolSpeak !== 'off' && listenAvailable();
  applyImport(); // "Say it" questions: Parent page switch, and the browser must be able to listen
  const sess = E.newSess(chosen);
  clear(root);
  const timer = h('span.clock', ''), body = h('div');
  root.append(h('div.sess-head', h('h2.title', title), timer), body);
  const t0 = performance.now(), end = t0 + seconds * 1000;
  const tick = setInterval(() => { const left = Math.max(0, Math.round((end - performance.now()) / 1000)); timer.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; timer.classList.toggle('low', left < 60); }, 500);
  const rows = []; let right = 0, n = 0, stars = 0, readN = 0;
  try {
    // read one new part of EACH chosen chapter that has one (school mode only; 1 Jan 2027, so both subjects get questions)
    if (mode === 'school') for (const id of chosen) {
      const ch = ix.chapters.get(id); const pi = E.nextUnread(ch, E.chState(s, id));
      if (pi !== null) { await readPart(body, ch, pi, { first: !readN }); sess.parts.push({ ch: id, pi }); readN++; }
    }
    // a chapter with nothing read yet gets its first part
    for (const id of chosen) { const ch = ix.chapters.get(id); const cs = E.chState(s, id); if (!cs.rd && E.nextUnread(ch, cs) !== null) { await readPart(body, ch, 0); sess.parts.push({ ch: id, pi: 0 }); readN++; } }
    while (n < maxQ && performance.now() < end) {
      let q = E.pickQuestion(ix, s, sess, mode === 'fix' ? '9999-12-31' : today);
      if (q && mode === 'school' && sess.lastCh && q.ch === sess.lastCh && q.why !== 'again' && end - performance.now() > 120000) {
        // the other chapter has run out of questions: it reads its next part, so the two keep taking turns
        const other = chosen.find((id) => id !== q.ch && E.nextUnread(ix.chapters.get(id), E.chState(s, id)) !== null);
        if (other) { const pi = E.nextUnread(ix.chapters.get(other), E.chState(s, other)); await readPart(body, ix.chapters.get(other), pi, { first: false }); sess.parts.push({ ch: other, pi }); readN++; q = E.pickQuestion(ix, s, sess, today); }
      }
      if (!q && mode === 'school' && end - performance.now() > 120000) {
        // every read fact has been asked: read the next part of one of today's chapters
        // the chapter with the fewest questions so far today reads on
        const nxt = chosen.map((id) => [id, E.nextUnread(ix.chapters.get(id), E.chState(s, id))]).filter(([, pi]) => pi !== null)
          .sort((a, b) => (sess.per[a[0]] ? sess.per[a[0]].t : 0) - (sess.per[b[0]] ? sess.per[b[0]].t : 0))[0];
        if (nxt) { await readPart(body, ix.chapters.get(nxt[0]), nxt[1], { first: false }); sess.parts.push({ ch: nxt[0], pi: nxt[1] }); readN++; q = E.pickQuestion(ix, s, sess, today); }
      }
      if (!q && mode === 'school' && sess.used.size) { sess.used.clear(); q = E.pickQuestion(ix, s, sess, today); } // a second pass, in forms not used yet
      if (!q) break;
      n++;
      clear(body);
      const card = h('div.card.qcard', qHead(q, ix, n));
      body.appendChild(card);
      const qs = performance.now();
      const res = await askQ(card, q, ix);
      stop();
      const ms = performance.now() - qs;
      const good = res.ok && !res.looked && !res.self;
      E.recordSchool(ix, s, q, good, today, sess, { self: !!res.self });
      if (good) { right++; if (stars < (mode === 'school' ? 10 : 5)) { stars++; addStars(1); } } // at most 10 stars a sub-session (5 for fixing), to keep the shop fair
      rows.push(answerRow(q, ctx, res, ms));
      touch();
      await feedback(card, q, res);
    }
  } finally { clearInterval(tick); }
  // the Saturday check never moves chapter levels; its score is kept by date for the Parent page
  const ups = mode === 'check' ? [] : E.closeSession(s, sess);
  if (mode === 'check') { s.wk = s.wk || {}; s.wk[today] = { r: right, n, ch: chosen }; const ks = Object.keys(s.wk).sort(); while (ks.length > 26) delete s.wk[ks.shift()]; }
  s.st = (s.st || 0) + stars;
  touch();
  const minutes = +((performance.now() - t0) / 60000).toFixed(1);
  enqueue({ answers: rows, sessions: [{ sessionId: ctx.sessionId, date: today, type: mode === 'fix' ? 'school-fix' : mode === 'check' ? 'school-check' : 'school', startedAt: new Date(Date.now() - minutes * 60000).toISOString(), endedAt: isoNow(), minutes, completed: true, stars, games: chosen.join(','), score: right, maxScore: n }] }, touch());
  sync();
  clear(root);
  const names = chosen.map((id) => ix.chapters.get(id).title);
  root.append(h('div.card.scorecard', h('div.score', String(right), h('span', ' / ' + n)),
    h('div', h('b', mode === 'check' ? 'Saturday school check done' : 'School revision done'), h('p', `${names.join(' and ')}. ${readN ? `You read ${readN} new part${readN > 1 ? 's' : ''}. ` : ''}⭐ ${stars} star${stars === 1 ? '' : 's'}.`),
      ups.length ? h('p.good', `🎉 Level up in ${ups.map((id) => ix.chapters.get(id).title).join(', ')}!`) : null,
      Object.keys(s.m).length ? h('p.small', `School mistakes to fix: ${Object.keys(s.m).length}. They come back on later days in a new way.`) : null)));
  say(`School revision done. ${right} out of ${n} correct.`);
  const fin = h('button.btn.btn-primary.btn-lg', { type: 'button', onclick: back }, 'Back to home');
  root.append(h('div.sess-foot', fin));
}

/** Fix school mistakes: up to 10 of them, each in a new form, no timer pressure. */
export function fixSchool(root, back) {
  const s = school();
  const chs = [...new Set(Object.keys(s.m).map((k) => k.split('.')[0]))];
  return runSchool(root, back, { mode: 'fix', chapters: chs, maxQ: Math.min(10, Object.keys(s.m).length), seconds: 15 * 60, title: '🧰 Fix school mistakes' });
}

/* ---------------------------------------------------------- School notes --- */
export async function schoolNotes(root, back) {
  clear(root).appendChild(h('div.loading', 'Loading…'));
  const ix = await loadSchool();
  clear(root);
  const s = school();
  if (E.reviseSchool(ix, s)) { touch(); enqueue(null, app.state); }
  const ids = focusList().filter((id) => ix && ix.chapters.has(id));
  const list = h('div.notelist');
  root.append(h('div.sess-head', h('h2.title', '📒 School notes')), h('p.small', 'Every summary for the chapters done in school. Questions only come from parts you have read.'), list,
    h('div.sess-foot', h('button.btn', { type: 'button', onclick: back }, 'Back')));
  if (!ids.length) { list.append(h('p', 'No chapters are ticked yet.')); return; }
  for (const subj of Object.keys(SUBJ)) {
    const mine = ids.filter((id) => ix.chapters.get(id).subject === subj);
    if (!mine.length) continue;
    list.append(h('h3', `${SUBJ[subj][1]} ${SUBJ[subj][0]}`));
    mine.forEach((id) => {
      const ch = ix.chapters.get(id), cs = E.chState(s, id);
      const nRead = E.partsRead(ch, cs).filter(Boolean).length;
      list.append(h('button.btn.notebtn', { type: 'button', onclick: () => chapterNotes(root, ch, () => schoolNotes(root, back)) },
        h('span', ch.title), h('span.small', `${nRead} of ${ch.parts.length} parts read · level ${cs.lvl} · ${Math.round(E.coverage(ch, cs) * 100)}% asked`)));
    });
  }
}
function chapterNotes(root, ch, back) {
  clear(root);
  const s = school(), cs = E.chState(s, ch.id);
  root.append(h('div.sess-head', h('h2.title', `${SUBJ[ch.subject][1]} ${ch.title}`)), ch.book ? h('p.small.muted', ch.book) : null);
  ch.parts.forEach((p, pi) => {
    const read = E.partRead(cs, pi);
    const mark = h('button.btn.btn-sm' + (read ? '' : '.btn-teal'), { type: 'button', disabled: read, onclick: (e) => { E.markRead(s, ch.id, pi); touch(); enqueue(null, app.state); e.currentTarget.disabled = true; e.currentTarget.textContent = '✓ Read'; } }, read ? '✓ Read' : 'I have read this part');
    root.append(h('div.card.readcard', h('div.q-head', h('span.pill', `Part ${pi + 1} of ${ch.parts.length}`), h('button.say-again', { type: 'button', 'aria-label': 'Read aloud', onclick: () => say(partSpeech(ch, pi), { force: true, rate: 0.9, lang: ch.lang }) }, '🔊')), partView(ch, pi), h('div.sess-foot', mark)));
  });
  root.append(h('div.sess-foot', h('button.btn', { type: 'button', onclick: () => { stop(); back(); } }, 'Back to notes')));
}
