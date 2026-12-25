// Parent page: opens with the 6-digit parent PIN. Four views plus the weekly rows.
import { h, clear, toast, mondayOf, todayIST, addDays, normaliseSettings } from './util.js';
import { login, parentData, control, logout, getToken, DEMO } from './api.js';
import { pinPad, errText, demoBanner } from './screens.js';
import { GAMES } from './games/index.js';
import { topicName } from './olympiad/topics.js';
import { SITE_NAME } from './config.js';

export function parentApp(root, back) {
  if (getToken('parent')) return load(root, back);
  clear(root);
  const wrap = h('div.screen-in');
  root.appendChild(wrap);
  wrap.append(h('div.brandrow', h('div.brand.small', SITE_NAME + ' · Parent')));
  if (DEMO) wrap.appendChild(demoBanner());
  const box = h('div');
  wrap.appendChild(box);
  pinPad(box, {
    digits: 6, title: 'Parent PIN', subtitle: '6 numbers',
    onSubmit: async (pin) => {
      try { const r = await login('parent', pin); if (r.ok) { load(root, back); return null; } return errText(r); }
      catch (e) { return 'No internet connection.'; }
    },
    extra: h('button.link', { type: 'button', onclick: back }, 'Back to child login'),
  });
}

async function load(root, back) {
  clear(root).appendChild(h('div.loading', 'Loading…'));
  let d;
  try { d = await parentData(); } catch (e) { d = { ok: false, error: 'offline' }; }
  if (d && d.settings) normaliseSettings(d.settings);
  if (!d.ok) { logout('parent'); if (d.error === 'auth') return parentApp(root, back); clear(root).appendChild(h('div.card', 'Could not load data. Check the internet connection.', h('button.btn', { onclick: back }, 'Back'))); return; }
  const tabs = ['This week', 'Brain games', 'Olympiad', 'Weekly sheet', 'Controls'];
  let cur = 0;
  const tabbar = h('div.tabs');
  const view = h('div.card.tabview');
  const draw = () => {
    clear(tabbar);
    tabs.forEach((t, i) => tabbar.appendChild(h('button' + (i === cur ? '.on' : ''), { type: 'button', onclick: () => { cur = i; draw(); } }, t)));
    clear(view);
    [thisWeek, games, olympiad, weekly, controls][cur](view, d, () => load(root, back));
  };
  clear(root).appendChild(h('div.screen-in.parent',
    h('div.topbar', h('div.brand.small', `${d.profile.name} · Parent page`), h('div.topbtns', h('button.chip', { type: 'button', onclick: () => load(root, back) }, 'Refresh'), h('button.chip', { type: 'button', onclick: () => { logout('parent'); back(); } }, 'Log out'))),
    DEMO ? demoBanner() : null, tabbar, view));
  draw();
}

/* -------------------------------------------------------------- views --- */
function stat(label, value) { return h('div.statbox', h('b', String(value)), h('span', label)); }

function thisWeek(v, d) {
  const w = d.thisWeek;
  v.append(h('h3', `Week from ${w.weekStart}`),
    h('div.statgrid', stat('sessions done (of 6)', w.sessionsDone), stat('minutes', w.minutes), stat('day streak', w.streak), stat('pet stage (of 8)', (w.petStage || 0) + 1), stat('stars', w.stars), stat('in mistake box', d.mistakeBoxSize), w.careless !== undefined && w.careless !== null ? stat('careless guesses', w.careless) : null),
    d.childLockedUntil ? h('p.note.note-warn', `Child PIN is locked until ${new Date(d.childLockedUntil).toLocaleTimeString('en-IN')}. Use Controls to clear it.`) : null,
    h('p.small', 'Brain games are memory and attention practice; controlled studies show gains on the games and similar tasks, not on IQ or school marks. Olympiad scores come from the question practice.'));
}

function weeksAxis() {
  const out = [];
  let m = mondayOf(todayIST());
  for (let i = 0; i < 12; i++) { out.unshift(m); m = addDays(m, -7); }
  return out;
}

function lineChart(series, { w = 300, hgt = 120, max = null, label = '' } = {}) {
  const wk = weeksAxis();
  const vals = wk.map((x) => (series[x] === undefined ? null : Number(series[x])));
  const top = max || Math.max(4, ...vals.filter((x) => x !== null));
  const px = (i) => 28 + (i * (w - 40)) / (wk.length - 1);
  const py = (v) => hgt - 18 - (v / top) * (hgt - 30);
  let path = '', dots = '';
  vals.forEach((v, i) => { if (v === null) return; path += (path ? 'L' : 'M') + px(i) + ',' + py(v); dots += `<circle cx="${px(i)}" cy="${py(v)}" r="3.5" fill="#0c8f8f"/><title>${wk[i]}: ${v}</title>`; });
  const grid = [0, Math.round(top / 2), top].map((t) => `<line x1="26" x2="${w - 8}" y1="${py(t)}" y2="${py(t)}" stroke="#e6dcc3"/><text x="22" y="${py(t) + 4}" font-size="10" text-anchor="end" fill="#6b6f80">${t}</text>`).join('');
  const xl = [0, 5, 11].map((i) => `<text x="${px(i)}" y="${hgt - 3}" font-size="9" text-anchor="middle" fill="#6b6f80">${wk[i].slice(5)}</text>`).join('');
  return h('div.chart', { html: `<svg viewBox="0 0 ${w} ${hgt}" width="100%" role="img" aria-label="${label}">${grid}${xl}<path d="${path}" fill="none" stroke="#0c8f8f" stroke-width="2.5"/>${dots}</svg>` });
}

function games(v, d) {
  v.append(h('h3', 'Highest level reached each week (last 12 weeks)'));
  const grid = h('div.chartgrid');
  for (const g of GAMES) {
    const s = d.games[g.id] || {};
    grid.appendChild(h('div.chartcard', h('b', `${g.icon} ${g.name}`), h('span.small', g.skill), Object.keys(s).length ? lineChart(s, { max: g.maxLevel, label: g.name }) : h('p.small.muted', 'Not played yet')));
  }
  v.appendChild(grid);
  v.append(h('h3', '4-weekly fixed check (same test each time)'),
    h('div.chartgrid',
      h('div.chartcard', h('b', 'Digit span (numbers held in order)'), lineChart(d.games['check:numberecho'] || {}, { max: 9, label: 'digit span' })),
      h('div.chartcard', h('b', 'Quick Spot: targets found in 60 s at level 5'), lineChart(d.games['check:quickspot'] || {}, { label: 'quick spot check' }))));
}

function olympiad(v, d) {
  v.append(h('h3', 'Topics, weakest first (last 60 days)'));
  if (!d.topics.length) v.appendChild(h('p.muted', 'No questions answered yet.'));
  else v.appendChild(h('table.tbl', h('thead', h('tr', h('th', 'Topic'), h('th', 'Answered'), h('th', 'Correct'), h('th', 'Rating'))),
    h('tbody', d.topics.map((t) => h('tr', h('td', topicName(t.topic)), h('td', String(t.n)), h('td', h('span.minibar', h('i', { style: { width: Math.round(t.accuracy * 100) + '%' } })), ' ', Math.round(t.accuracy * 100) + '%'), h('td', t.rating ? String(t.rating) : '–'))))));
  v.append(h('p.small', 'Rating starts at 1100 and rises as harder questions are answered correctly. Questions are chosen so that about 3 in 4 are answered correctly.'),
    h('h3', `Mistake box: ${d.mistakeBoxSize} question${d.mistakeBoxSize === 1 ? '' : 's'} waiting`),
    h('h3', 'Mini-tests and mocks'));
  if (!d.tests.length) v.appendChild(h('p.muted', 'None yet. Mini-tests run on Saturdays; mocks are on the home page at weekends.'));
  else v.appendChild(h('table.tbl', h('thead', h('tr', h('th', 'Date'), h('th', 'Type'), h('th', 'Score'))), h('tbody', d.tests.slice().reverse().map((t) => h('tr', h('td', t.date), h('td', t.type), h('td', `${t.score} / ${t.maxScore}`))))));
}

function weekly(v, d) {
  v.append(h('h3', 'Weekly summary (written to the Weekly tab every Sunday at 8 pm)'));
  if (!d.weekly.length) { v.appendChild(h('p.muted', 'The first weekly row appears after the first Sunday.')); return; }
  v.appendChild(h('table.tbl', h('thead', h('tr', h('th', 'Week'), h('th', 'Summary'))), h('tbody', d.weekly.slice().reverse().map((w) => h('tr', h('td', `${w.weekStart} to ${w.weekEnd}`), h('td', w.summary))))));
}

function controls(v, d, reload) {
  const act = async (op, extra, okMsg) => {
    try { const r = await control(op, extra); toast(r.ok ? okMsg : 'Not saved: ' + (r.error || 'error')); if (r.ok) reload(); }
    catch (e) { toast('No internet connection.'); }
  };
  const pin = h('input.inp', { type: 'password', inputmode: 'numeric', maxlength: 4, pattern: '\\d{4}', placeholder: 'New 4-digit PIN', autocomplete: 'new-password' });
  const cutoff = h('input.inp', { type: 'time', value: d.settings.cutoff || '20:30' });
  const pause = h('input.inp', { type: 'date', value: d.settings.streakPausedUntil || '' });
  const qid = h('input.inp', { placeholder: 'Question id, e.g. imo-lr-004' });
  const note = h('input.inp', { placeholder: 'What is wrong (optional)' });
  const flagged = String(d.settings.flagged || '').split(',').filter(Boolean);
  v.append(
    h('div.ctl', h('b', 'Reset the child PIN'), h('div.row-btns', pin, h('button.btn.btn-sm', { type: 'button', onclick: () => { if (!/^\d{4}$/.test(pin.value)) return toast('Enter exactly 4 digits.'); act('setChildPin', { pin: pin.value }, 'Child PIN changed.'); } }, 'Save'))),
    h('div.ctl', h('b', 'Clear a PIN lockout'), h('button.btn.btn-sm', { type: 'button', onclick: () => act('clearLock', {}, 'Lockout cleared.') }, 'Clear lockout')),
    h('div.ctl', h('b', 'Pause the streak for a holiday (until and including)'), h('div.row-btns', pause, h('button.btn.btn-sm', { type: 'button', onclick: () => act('pauseStreak', { value: pause.value }, pause.value ? 'Streak paused.' : 'Pause removed.') }, 'Save'))),
    h('div.ctl', h('b', 'Daily cut-off for starting a session (IST)'), h('div.row-btns', cutoff, h('button.btn.btn-sm', { type: 'button', onclick: () => act('setCutoff', { value: cutoff.value }, 'Cut-off saved.') }, 'Save'))),
    h('div.ctl', h('b', 'Flag a wrong question'), h('p.small', 'Each explanation shows its question id. A flagged question is withdrawn at the next sync.'),
      h('div.row-btns', qid, note, h('button.btn.btn-sm', { type: 'button', onclick: () => { if (!qid.value.trim()) return toast('Enter a question id.'); act('flag', { qid: qid.value.trim(), note: note.value }, 'Question withdrawn.'); } }, 'Flag')),
      flagged.length ? h('ul.small', flagged.map((f) => h('li', f, ' ', h('button.link', { type: 'button', onclick: () => act('unflag', { qid: f }, 'Restored.') }, 'restore')))) : null),
  );
}
