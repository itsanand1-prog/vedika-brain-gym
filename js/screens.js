// Child-facing screens: PIN login, home, badges, pet shop, free play.
import { h, clear, toast, weekday, addDays } from './util.js';
import { app, touch } from './state.js';
import { login, DEMO, pendingCount, logout, enqueue, sync } from './api.js';
import { birdSVG, STAGES, SHOP } from './pet.js';
import { areaStatus, areaGames, GATE_FROM } from './progress.js';
import { BADGES } from './rewards.js';
import { GAMES } from './games/index.js';
import { todayStatus, planSec, remainingSec } from './session.js';
import { voiceOn, setVoice, speechAvailable, say } from './speech.js';
import { SITE_NAME } from './config.js';

export function pinPad(root, { digits, title, subtitle, onSubmit, extra }) {
  clear(root);
  let pin = '';
  const dots = h('div.pindots');
  const msg = h('div.pinmsg', subtitle || '');
  const render = () => { clear(dots); for (let i = 0; i < digits; i++) dots.appendChild(h('span.pindot' + (i < pin.length ? '.on' : ''))); };
  const press = async (d) => {
    if (pin.length >= digits) return;
    pin += d; render();
    if (pin.length === digits) {
      pad.classList.add('busy'); msg.textContent = 'Checking…';
      const err = await onSubmit(pin);
      pad.classList.remove('busy');
      if (err) { msg.textContent = err; pin = ''; render(); dots.classList.add('shake'); setTimeout(() => dots.classList.remove('shake'), 400); }
    }
  };
  const pad = h('div.keypad.pinpad', [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => h('button.key', { type: 'button', onclick: () => press(String(d)) }, String(d))),
    h('button.key.key-del', { type: 'button', 'aria-label': 'delete', onclick: () => { pin = pin.slice(0, -1); render(); } }, '⌫'),
    h('button.key', { type: 'button', onclick: () => press('0') }, '0'), h('span'));
  const onKey = (e) => { if (!root.contains(pad)) { document.removeEventListener('keydown', onKey); return; } if (/^\d$/.test(e.key)) press(e.key); if (e.key === 'Backspace') { pin = pin.slice(0, -1); render(); } };
  document.addEventListener('keydown', onKey);
  render();
  root.append(h('div.card.pincard', h('h2.title', title), msg, dots, pad, extra || null));
}

export function loginScreen(root, { onChild, onParent }) {
  clear(root);
  const wrap = h('div.screen-in');
  root.appendChild(wrap);
  wrap.append(h('div.brandrow', h('div.brand', SITE_NAME)));
  if (DEMO) wrap.appendChild(demoBanner());
  wrap.appendChild(h('div.bob.center', { html: birdSVG(2, {}, { size: 140 }) }));
  const box = h('div');
  wrap.appendChild(box);
  pinPad(box, {
    digits: 4, title: 'Type your secret PIN', subtitle: '4 numbers',
    onSubmit: async (pin) => {
      try {
        const r = await login('child', pin);
        if (r.ok) { onChild(r); return null; }
        return errText(r);
      } catch (e) { return 'No internet connection. Please try again.'; }
    },
    extra: h('button.link', { type: 'button', onclick: onParent }, 'Parent page'),
  });
}

export function errText(r) {
  if (r.error === 'locked') return `Too many tries. Locked until ${new Date(r.until).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}. A parent can unlock it.`;
  if (r.error === 'wrong') return r.remaining ? `That PIN is not right. ${r.remaining} tr${r.remaining === 1 ? 'y' : 'ies'} left before a short lock.` : 'That PIN is not right.';
  if (r.error === 'busy') return 'Too many requests right now. Please wait a minute and try again.';
  if (r.error === 'not_set_up') return 'PINs are not set up yet. A parent needs to run "Set PINs" in the Sheet.';
  return 'Something went wrong. Please try again.';
}

export function demoBanner() {
  return h('div.note.note-warn', 'Demo mode: progress stays in this browser only. Demo PINs: child 1234, parent 123456.');
}

export function homeScreen(root, nav) {
  clear(root);
  const r = app.state.rewards;
  const st = todayStatus();
  const pend = pendingCount();
  const top = h('div.topbar',
    h('div.brand.small', SITE_NAME),
    h('div.topbtns',
      speechAvailable() ? h('button.chip' + (voiceOn() ? '.on' : ''), { type: 'button', title: 'Read aloud on or off', onclick: (e) => { setVoice(!voiceOn()); e.currentTarget.classList.toggle('on', voiceOn()); } }, voiceOn() ? '🔊 Voice' : '🔈 Voice') : null,
      h('button.chip', { type: 'button', onclick: () => { logout('child'); nav.login(); } }, 'Log out')));

  const cta = sessionHero(st, nav);

  const weekend = st.sunday || weekday(st.today) === 6;
  const petCard = h('div.card.petcard',
    h('div.bob', { html: birdSVG(r.petStage, r.wearing, { size: 150 }) }),
    h('div', h('b', `Your bird: ${STAGES[r.petStage].name}`),
      growLine(r),
      growAreas(r),
      h('div.statline', `⭐ ${r.stars}  ·  🔥 ${r.streak}  ·  🏅 ${r.badges.length}`),
      h('div.row-btns', h('button.btn.btn-sm.btn-sun', { type: 'button', onclick: nav.shop }, 'Pet shop'), h('button.btn.btn-sm', { type: 'button', onclick: nav.badges }, 'Badges'))));

  const learn = h('div.card.learncard', h('b', 'Learn and prizes'), h('p.small', 'Chapters that explain each IMO and NSO topic, with worked examples and practice. Treasure puzzles unlock as you complete sessions.'),
    h('div.row-btns', h('button.btn.btn-primary', { type: 'button', onclick: nav.learn }, '📖 Learn chapters'), h('button.btn.btn-sun', { type: 'button', onclick: nav.puzzles }, '🗝️ Treasure puzzles')));
  const records = recordsCard();
  const boxN = Object.keys(app.state.mistakes || {}).length;
  const free = h('div.card', h('b', 'Free play'), h('p.small', 'Extra practice of any game. It does not change your streak.'),
    nav.mistakes ? h('button.btn.btn-sun.fixbtn', { type: 'button', onclick: nav.mistakes }, `🧰 Fix my mistakes${boxN ? ` (${boxN} in the box)` : ''}`) : null,
    h('div.gamegrid', GAMES.map((g) => h('button.gametile', { type: 'button', onclick: () => nav.free(g.id) }, h('span.gicon', g.icon), h('span', g.name), h('span.small', 'Level ' + (app.state.levels[g.id]?.best || 1))))));
  const mock = weekend ? h('div.card', h('b', 'Weekend mock test (once a month)'), h('p.small', '35 questions in 60 minutes, like the real paper.'),
    h('div.row-btns', h('button.btn.btn-teal', { type: 'button', onclick: () => nav.mock('IMO') }, 'IMO mock'), h('button.btn.btn-teal', { type: 'button', onclick: () => nav.mock('NSO') }, 'NSO mock'))) : null;

  root.append(h('div.screen-in', top, DEMO ? demoBanner() : null,
    h('div.hello', h('div.bubble', greet(st))), cta, petCard, records, learn, mock, free,
    pend ? h('p.small.muted', `${pend} result batch${pend === 1 ? '' : 'es'} waiting to upload. `, h('button.link', { type: 'button', onclick: async () => { const s = await sync(); toast(s.ok ? 'Uploaded.' : 'Still offline.'); homeScreen(root, nav); } }, 'Try now')) : null,
    h('p.small.muted.center', 'These games are memory and attention practice. They are not an IQ test.')));
}

/** How far the bird is from its next stage: sessions first, then the five areas. */
function growLine(r) {
  const nxt = STAGES[r.petStage + 1];
  if (!nxt) return h('p.small', 'Fully grown. Wise bird!');
  const left = nxt.at - r.sessionsDone;
  if (r.petStage < GATE_FROM) return h('p.small', `${left} more session${left === 1 ? '' : 's'} to grow`);
  const need = areaStatus().filter((a) => !a.ok).length;
  if (left > 0) return h('p.small', `To grow: ${left} more session${left === 1 ? '' : 's'}${need ? ', and progress in every area below' : ''}.`);
  return h('p.small', need ? 'Ready to grow! Show progress in every area below, then finish a session.' : 'Ready to grow at the end of your next session!');
}

/** The five areas with a tick for each one done since the bird last grew. */
function growAreas(r) {
  if (r.petStage < GATE_FROM || !STAGES[r.petStage + 1]) return null;
  const rows = areaStatus().map((a) => {
    const name = a.parts ? `${a.name}: ${a.parts.map((x) => `${x.label} ${x.ok ? '✓' : '○'}`).join(', ')}` : a.name;
    const hint = a.ok ? '' : a.games ? `Beat your best in ${areaGames(a).join(', ')}` : 'Get more questions right than before';
    return h('div.arearow' + (a.ok ? '.ok' : ''), h('span.areatick', a.ok ? '✅' : '⬜'), h('span', `${a.icon} ${name}`), hint ? h('span.small.areahint', hint) : null);
  });
  return h('div.areas', h('b.small', 'Grow your bird: progress in all 5'), rows);
}

/** Personal bests only: no ranks, no comparisons with anyone else. */
function recordsCard() {
  const lv = app.state.levels;
  const played = GAMES.filter((g) => lv[g.id]);
  if (!played.length) return null;
  const span = [0, 3, 4, 5, 6, 4, 7, 5, 8, 6, 9, 7, 8, 9];
  const extra = (g) => {
    if (g.id === 'skysteps' || g.id === 'numberecho') return ` · held ${span[lv[g.id].best] || 3} steps`;
    const n = app.state.rewards.counters[g.id + 'Solved'];
    return n ? ` · ${n} solved` : '';
  };
  return h('div.card.records', h('b', '🏆 My records'), h('p.small', 'Your best level in each game. Beat your own record!'),
    h('div.reclist', played.map((g) => h('div.recrow', h('span.gicon', g.icon), h('span', g.name), h('span.recval', `Level ${lv[g.id].best} of ${g.maxLevel}${extra(g)}`)))));
}

const DAYNAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The next day a daily session can run (Sunday is a rest day). */
function nextSessionDay(today) {
  let d = addDays(today, 1);
  if (weekday(d) === 0) d = addDays(d, 1);
  return d === addDays(today, 1) ? 'tomorrow' : DAYNAME[weekday(d)];
}
function to12h(hm) {
  const [H, M] = hm.split(':').map(Number);
  return `${((H + 11) % 12) + 1}:${String(M).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`;
}

// Sunday suggestions for a card or board game with the family (not tracked).
const FAMILY_GAMES = [
  ['Uno', 'Switching colours and numbers, and waiting for your turn.'],
  ['Memory (Pairs) with real cards', 'Remembering where each card is.'],
  ['Go Fish', 'Keeping track of who asked for which card.'],
  ['Rummy', 'Holding sets in mind and planning your hand.'],
  ['Checkers or chess', 'Thinking a few moves ahead.'],
  ['Carrom', 'Careful aim and a steady hand.'],
  ['Jenga', 'Slow, careful moves and patience.'],
  ['Twenty questions', 'Keeping clues in mind and ruling things out.'],
];

/** The big "Today's session" panel at the top of the home screen. */
function sessionHero(st, nav) {
  const cut = to12h(app.settings.cutoff || '20:30');
  const head = h('div.hero-head', "TODAY'S SESSION");
  if (st.resumable) {
    const left = Math.max(1, Math.round(remainingSec(st.progress) / 60));
    return h('div.hero.hero-go', head,
      h('button.hero-btn', { type: 'button', onclick: nav.session }, '▶  CARRY ON'),
      h('div.hero-sub', `Part ${st.progress.idx + 1} of ${st.progress.blocks.length} · about ${left} minute${left === 1 ? '' : 's'} left`));
  }
  if (st.doneToday) {
    return h('div.hero.hero-done', head, h('div.hero-big', '✅ Done for today!'),
      h('div.hero-sub', `Next session: ${nextSessionDay(st.today)}, any time before ${cut}.`));
  }
  if (st.sunday) {
    const fg = FAMILY_GAMES[Math.floor(Date.parse(st.today) / (7 * 86400000)) % FAMILY_GAMES.length];
    return h('div.hero.hero-off', head, h('div.hero-big', '🌞 Sunday is a rest day'),
      h('div.hero-sub', `Next session: Monday, any time before ${cut}. Free play and Learn work today.`),
      h('div.family', h('b', `👪 Family game idea: ${fg[0]}`), h('span.small', ` ${fg[1]}`)));
  }
  if (st.late) {
    return h('div.hero.hero-off', head, h('div.hero-big', `😴 Sessions start before ${cut}`),
      h('div.hero-sub', `It is now after ${cut}, so sleep comes next. Next session: ${nextSessionDay(st.today)}.`));
  }
  return h('div.hero.hero-go', head,
    h('button.hero-btn.pulse', { type: 'button', onclick: nav.session }, '▶  START SESSION'),
    h('div.hero-sub', `About ${Math.round(planSec(st.today) / 60)} minutes: 2 brain games, a movement break and Olympiad questions. A timer shows how long is left. Start before ${cut}.`));
}

function greet(st) {
  const n = app.profile.name;
  if (st.doneToday) return `Great work today, ${n}!`;
  if (st.resumable) return `Welcome back, ${n}. Let us finish today's session.`;
  return `Hello ${n}! ${app.state.rewards.streak > 1 ? `You are on a ${app.state.rewards.streak}-day streak.` : 'Ready to play?'}`;
}

export function badgesScreen(root, back) {
  clear(root);
  const got = new Map(app.state.rewards.badges.map((b) => [b.id, b.on]));
  root.append(h('div.screen-in', h('div.topbar', h('h2.title', 'Your badges'), h('button.btn.btn-sm', { type: 'button', onclick: back }, 'Back')),
    h('div.badgegrid', BADGES.map((b) => h('div.badge' + (got.has(b.id) ? '.got' : ''), h('span.bicon', b.icon), h('b', b.name), h('span.small', got.has(b.id) ? got.get(b.id) : 'not yet'))))));
}

export function shopScreen(root, back) {
  clear(root);
  const r = app.state.rewards;
  const pet = h('div.center', { html: birdSVG(Math.max(2, r.petStage), r.wearing, { size: 170 }) });
  const list = h('div.shopgrid');
  const draw = () => {
    pet.innerHTML = birdSVG(Math.max(2, r.petStage), r.wearing, { size: 170 });
    clear(list);
    for (const it of SHOP) {
      const owned = r.owned.includes(it.id);
      const wearing = r.wearing[it.kind] === it.id;
      list.appendChild(h('div.shopitem' + (wearing ? '.on' : ''), h('b', it.name), h('span.small', owned ? (wearing ? 'Wearing' : 'Owned') : `⭐ ${it.cost}`),
        owned ? h('button.btn.btn-sm', { type: 'button', onclick: () => { r.wearing[it.kind] = wearing ? null : it.id; touch(); enqueue(null, app.state); draw(); } }, wearing ? 'Take off' : 'Use')
          : h('button.btn.btn-sm.btn-sun', { type: 'button', disabled: r.stars < it.cost, onclick: () => { if (r.stars < it.cost) return; r.stars -= it.cost; r.owned.push(it.id); r.wearing[it.kind] = it.id; touch(); enqueue(null, app.state); sync(); say('Thank you!'); draw(); } }, 'Buy')));
    }
  };
  draw();
  root.append(h('div.screen-in', h('div.topbar', h('h2.title', `Pet shop · ⭐ ${r.stars}`), h('button.btn.btn-sm', { type: 'button', onclick: back }, 'Back')),
    r.petStage < 2 ? h('p.note', 'Hats fit once your bird is a Chick (3 sessions). You can buy them now.') : null, pet, list));
}
