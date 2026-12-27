// Child-facing screens: PIN login, home, badges, pet shop, free play.
import { h, clear, toast, weekday, addDays } from './util.js';
import { schoolCard } from './school/ui.js';
import { buildCard } from './builds/ui.js';
import { app, touch } from './state.js';
import { login, DEMO, pendingCount, logout, enqueue, sync } from './api.js';
import { birdSVG, petSVG, myPetSVG, PETS, petKind, petSessions, stageName, TOP_STAGE } from './pet.js';
import { SHOP, KIND_NAMES, shopItems, newItems, markSeen, nextBatchIn, ITEM } from './shop.js';
import { petChoices, canChoosePet, chooseNextPet } from './rewards.js';
import { suggestions } from './careful.js';
import { chapterOfDay } from './chapterday.js';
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
  const kind = petKind(r);
  const fresh = newItems(r).length;
  const petCard = h('div.card.petcard',
    h('div.bob', { html: myPetSVG(r, { size: 150 }) }),
    h('div', h('b', `Your ${PETS[kind].name}: ${stageName(kind, r.petStage)}`),
      growLine(r),
      canChoosePet(r) ? h('button.btn.btn-primary.choosebtn', { type: 'button', onclick: nav.choosePet }, '🎉 Choose your next friend') : null,
      growAreas(r),
      fresh ? h('p.note.newshop', `🛍️ New in the shop: ${fresh} new thing${fresh === 1 ? '' : 's'}!`) : null,
      h('div.statline', `⭐ ${r.stars}  ·  🔥 ${r.streak}  ·  🏅 ${r.badges.length}`),
      h('div.row-btns', h('button.btn.btn-sm.btn-sun', { type: 'button', onclick: nav.shop }, fresh ? `Pet shop (${fresh} new)` : 'Pet shop'), h('button.btn.btn-sm', { type: 'button', onclick: nav.badges }, 'Badges'))));
  const garden = gardenCard(r);
  const sugg = suggestions(r);
  const practiseCard = sugg.length && nav.chapter ? h('div.card.suggest', h('b', '📖 Practise these'), h('p.small', 'You found these tricky in your questions. A little practice will help.'),
    h('div.row-btns', sugg.map((c) => h('button.btn.btn-teal', { type: 'button', onclick: () => nav.chapter(c.id) }, `${c.icon} ${c.title}`)))) : null;

  const schoolBox = nav.school ? schoolCard(nav) : null;
  const buildBox = nav.build ? buildCard(nav) : null;
  const cday = nav.chapter ? chapterOfDay() : null;
  const dayCard = cday ? h('div.card.chday', h('b', `📖 Chapter to try today: ${cday.icon} ${cday.title}`),
    h('p.small', cday.paper === 'NSO' ? 'A science chapter you have not opened yet. Read it, try the examples, then practise 5 questions.' : 'A maths chapter you have not opened yet. Its questions come up in your Olympiad practice.'),
    h('button.btn.btn-teal', { type: 'button', onclick: () => nav.chapter(cday.id) }, 'Open the chapter')) : null;
  const learn = h('div.card.learncard', h('b', 'Learn and prizes'), h('p.small', 'Chapters that explain each IMO and NSO topic, with worked examples and practice. Treasure puzzles unlock as you complete sessions.'),
    h('div.row-btns', h('button.btn.btn-primary', { type: 'button', onclick: nav.learn }, '📖 Learn chapters'), h('button.btn.btn-sun', { type: 'button', onclick: nav.puzzles }, '🗝️ Treasure puzzles'), nav.builds ? h('button.btn.btn-teal', { type: 'button', onclick: nav.builds }, '🔨 Build projects') : null));
  const records = recordsCard();
  const boxN = Object.keys(app.state.mistakes || {}).length;
  const free = h('div.card', h('b', 'Free play'), h('p.small', 'Extra practice of any game. It does not change your streak.'),
    nav.mistakes ? h('button.btn.btn-sun.fixbtn', { type: 'button', onclick: nav.mistakes }, `🧰 Fix my mistakes${boxN ? ` (${boxN} in the box)` : ''}`) : null,
    h('div.gamegrid', GAMES.map((g) => { const isNew = !(app.state.levels[g.id] && app.state.levels[g.id].plays > 0); return h('button.gametile' + (isNew ? '.isnew' : ''), { type: 'button', onclick: () => nav.free(g.id) }, isNew ? h('span.newtag', 'New!') : null, h('span.gicon', g.icon), h('span', g.name), h('span.small', isNew ? 'Not tried yet' : 'Level ' + (app.state.levels[g.id]?.best || 1))); })));
  const mock = weekend ? h('div.card', h('b', 'Weekend mock test (once a month)'), h('p.small', '35 questions in 60 minutes, like the real paper.'),
    h('div.row-btns', h('button.btn.btn-teal', { type: 'button', onclick: () => nav.mock('IMO') }, 'IMO mock'), h('button.btn.btn-teal', { type: 'button', onclick: () => nav.mock('NSO') }, 'NSO mock'))) : null;

  root.append(h('div.screen-in', top, DEMO ? demoBanner() : null,
    h('div.hello', h('div.bubble', greet(st))), cta, buildBox, schoolBox, practiseCard, dayCard, petCard, garden, records, learn, mock, free,
    pend ? h('p.small.muted', `${pend} result batch${pend === 1 ? '' : 'es'} waiting to upload. `, h('button.link', { type: 'button', onclick: async () => { const s = await sync(); toast(s.ok ? 'Uploaded.' : 'Still offline.'); homeScreen(root, nav); } }, 'Try now')) : null,
    h('p.small.muted.center', 'These games are memory and attention practice. They are not an IQ test.')));
}

/** How far the pet is from its next stage: sessions first, then the five areas. */
function growLine(r) {
  const kind = petKind(r);
  const nxt = PETS[kind].stages[r.petStage + 1];
  if (!nxt) return h('p.small', `Fully grown: ${stageName(kind, r.petStage)}!`);
  const left = nxt.at - petSessions(r);
  if (r.petStage < GATE_FROM) return h('p.small', `${left} more session${left === 1 ? '' : 's'} to grow`);
  const need = areaStatus().filter((a) => !a.ok).length;
  if (left > 0) return h('p.small', `To grow: ${left} more session${left === 1 ? '' : 's'}${need ? ', and progress in every area below' : ''}.`);
  return h('p.small', need ? 'Ready to grow! Show progress in every area below, then finish a session.' : 'Ready to grow at the end of your next session!');
}

/** The five areas with a tick for each one done since the pet last grew. */
function growAreas(r) {
  if (r.petStage < GATE_FROM || r.petStage >= TOP_STAGE) return null;
  const rows = areaStatus().map((a) => {
    const name = a.parts ? `${a.name}: ${a.parts.map((x) => `${x.label} ${x.ok ? '✓' : '○'}`).join(', ')}` : a.name;
    const hint = a.ok ? '' : a.games ? `Beat your best in ${areaGames(a).join(', ')}` : 'Get more questions right than before';
    return h('div.arearow' + (a.ok ? '.ok' : ''), h('span.areatick', a.ok ? '✅' : '⬜'), h('span', `${a.icon} ${name}`), hint ? h('span.small.areahint', hint) : null);
  });
  return h('div.areas', h('b.small', `Grow your ${PETS[petKind(r)].name}: progress in all 5`), rows);
}

/** Fully grown pets, each wearing what it wore when it moved in. */
function gardenCard(r) {
  if (!(r.garden || []).length) return null;
  return h('div.card.garden', h('b', '🌳 Friends garden'), h('p.small', 'Your fully grown friends live here.'),
    h('div.gardenrow', r.garden.map((g) => h('div.friend', { html: petSVG(g.kind, TOP_STAGE, g.wearing, { size: 90 }) + `<span class="small">${stageName(g.kind, TOP_STAGE)}</span>` }))));
}

/** When a pet is fully grown: pick the next baby friend. */
export function choosePetScreen(root, back) {
  clear(root);
  const r = app.state.rewards;
  if (!canChoosePet(r)) return back();
  const now = PETS[petKind(r)].name;
  const pick = (k) => {
    clear(root);
    root.append(h('div.screen-in', h('div.card.center', h('h2.title', `Choose the ${PETS[k].title.toLowerCase()}?`),
      h('div.bob.center', { html: petSVG(k, 2, {}, { size: 160 }) }),
      h('p', `Your ${now} moves to the Friends garden, and your new ${PETS[k].name} starts as a baby. Your stars, things, games and questions all stay as they are.`),
      h('div.row-btns', h('button.btn.btn-primary', { type: 'button', onclick: () => { if (chooseNextPet(k)) { enqueue(null, touch()); sync(); say(`Welcome, little ${PETS[k].name}!`); } back(); } }, `Yes, choose the ${PETS[k].name}`),
        h('button.btn', { type: 'button', onclick: () => choosePetScreen(root, back) }, 'Look again')))));
  };
  root.append(h('div.screen-in', h('div.topbar', h('h2.title', 'Choose your next friend'), h('button.btn.btn-sm', { type: 'button', onclick: back }, 'Later')),
    h('p', `Your ${now} is fully grown. Pick a new baby friend to look after. It grows the same way: by sessions, and then by progress in all 5 areas.`),
    h('div.petpick', petChoices(r).map((k) => h('div.card.pickcard', h('div.center', { html: petSVG(k, 2, {}, { size: 130 }) }), h('b', PETS[k].title), h('p.small', PETS[k].blurb),
      h('button.btn.btn-sun', { type: 'button', onclick: () => pick(k) }, `Choose ${PETS[k].title.toLowerCase()}`))))));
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
  const kind = petKind(r);
  const fresh = new Set(newItems(r).map((it) => it.id));
  markSeen(r);
  touch(); enqueue(null, app.state);
  let trying = null;
  const pet = h('div.center');
  const head = h('h2.title');
  const list = h('div');
  const look = () => { const w = { ...r.wearing }; if (trying) w[ITEM[trying].kind] = trying; return w; };
  const draw = () => {
    head.textContent = `Pet shop · ⭐ ${r.stars}`;
    pet.innerHTML = petSVG(kind, Math.max(2, r.petStage), look(), { size: 170 });
    clear(list);
    const items = shopItems(r).filter((it) => !it.animal || it.animal === kind);
    for (const k of Object.keys(KIND_NAMES)) {
      const group = items.filter((it) => it.kind === k);
      if (!group.length) continue;
      list.appendChild(h('h3.shophead', KIND_NAMES[k]));
      const grid = h('div.shopgrid');
      for (const it of group) {
        const owned = r.owned.includes(it.id);
        const wearing = r.wearing[it.kind] === it.id;
        const tag = fresh.has(it.id) ? h('span.newtag', 'New!') : null;
        grid.appendChild(h('div.shopitem' + (wearing ? '.on' : '') + (trying === it.id ? '.trying' : ''),
          h('div.shopname', h('b', it.name), tag),
          h('span.small', owned ? (wearing ? 'Wearing' : 'Owned') : `⭐ ${it.cost}`),
          owned ? h('button.btn.btn-sm', { type: 'button', onclick: () => { r.wearing[it.kind] = wearing ? null : it.id; trying = null; touch(); enqueue(null, app.state); draw(); } }, wearing ? 'Take off' : 'Use')
            : h('div.row-btns',
              h('button.btn.btn-sm', { type: 'button', onclick: () => { trying = trying === it.id ? null : it.id; draw(); } }, trying === it.id ? 'Stop' : 'Try'),
              h('button.btn.btn-sm.btn-sun', { type: 'button', disabled: r.stars < it.cost, onclick: () => { if (r.stars < it.cost) return; r.stars -= it.cost; r.owned.push(it.id); r.wearing[it.kind] = it.id; trying = null; touch(); enqueue(null, app.state); sync(); say('Thank you!'); draw(); } }, 'Buy'))));
      }
      list.appendChild(grid);
    }
  };
  draw();
  const nb = nextBatchIn(r);
  root.append(h('div.screen-in', h('div.topbar', head, h('button.btn.btn-sm', { type: 'button', onclick: back }, 'Back')),
    r.petStage < 2 ? h('p.note', `Hats and glasses show once your ${PETS[kind].name} is a little older (3 sessions). You can buy them now.`) : null, pet, list,
    h('p.small.muted.center', nb ? `6 more things arrive in the shop in ${nb} session${nb === 1 ? '' : 's'}.` : 'Everything is in the shop now. More things are coming.')));
}
