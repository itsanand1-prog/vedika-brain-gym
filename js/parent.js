// Parent page: opens with the 6-digit parent PIN. Four views plus the weekly rows.
import { h, clear, toast, mondayOf, todayIST, addDays, normaliseSettings } from './util.js';
import { login, parentData, control, logout, getToken, DEMO, uploadSchoolContent } from './api.js';
import { loadSchool } from './school/content.js';
import { pinPad, errText, demoBanner } from './screens.js';
import { GAMES } from './games/index.js';
import { topicName } from './olympiad/topics.js';
import { AREAS } from './progress.js';
import { SITE_NAME } from './config.js';
import { released, tickedMap, buildChart, STARS_BUILT } from './builds/ui.js';
import { SPECS } from './builds/specs.js';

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
  const tabs = ['Overview', 'Brain games', 'Olympiad', 'School', 'Builds', 'Weekly sheet', 'Controls'];
  let cur = 0;
  const tabbar = h('div.tabs');
  const view = h('div.card.tabview');
  const draw = () => {
    clear(tabbar);
    tabs.forEach((t, i) => tabbar.appendChild(h('button' + (i === cur ? '.on' : ''), { type: 'button', onclick: () => { cur = i; draw(); } }, t)));
    clear(view);
    [thisWeek, games, olympiad, schoolView, buildsView, weekly, controls][cur](view, d, () => load(root, back));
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
    h('h3', 'Progress over time (last 12 weeks)'),
    overviewCharts(d),
    h('p.small', 'Brain games are memory and attention practice; controlled studies show gains on the games and similar tasks, not on IQ or school marks. Olympiad scores come from the question practice.'));
}

/* ------------------------------------------------------ overview charts --- */
const C = { teal: '#0c8f8f', orange: '#f0562b', blue: '#3657c9', pink: '#e5477d', grey: '#d9dde8', grid: '#e6dcc3', muted: '#6b6f80', ink: '#1b2440' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (ymd) => `${MON[Number(ymd.slice(5, 7)) - 1]} ${Number(ymd.slice(8, 10))}`;

/**
 * One week-by-week chart. bars and lines are lists of { vals: [..per week], color, max };
 * a null value draws nothing for that week. The y axis follows yMax.
 */
function weekChart(weeks, { bars = [], lines = [], yMax, ticks, suffix = '', label = '', barLabels = false }) {
  const W = 440, H = 220, L = 40, R = 10, T = 14, B = 26;
  const pw = W - L - R, ph = H - T - B, n = weeks.length;
  const px = (i) => L + (pw * (i + 0.5)) / n;
  const bw = pw / n;
  const py = (v, max = yMax) => T + ph - (Math.min(v, max) / max) * ph;
  let s = '';
  for (const t of ticks) s += `<line x1="${L}" x2="${W - R}" y1="${py(t)}" y2="${py(t)}" stroke="${C.grid}"/><text x="${L - 6}" y="${py(t) + 4}" font-size="11" text-anchor="end" fill="${C.muted}">${t}${suffix}</text>`;
  const step = n <= 6 ? 1 : 2;
  weeks.forEach((w, i) => { if (i % step === (n - 1) % step) s += `<text x="${px(i)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="${C.muted}">${shortDate(w)}</text>`; });
  for (const b of bars) {
    const max = b.max || yMax, k = b.width || 0.6;
    b.vals.forEach((v, i) => {
      if (v === null || v === undefined) return;
      const y = py(v, max);
      s += `<rect x="${px(i) - (bw * k) / 2}" y="${y}" width="${bw * k}" height="${Math.max(1, py(0, max) - y)}" rx="3" fill="${b.color}"><title>${shortDate(weeks[i])}: ${v}</title></rect>`;
      if (barLabels) s += `<text x="${px(i)}" y="${y - 4}" font-size="10" text-anchor="middle" fill="${C.ink}">${v}</text>`;
    });
  }
  for (const l of lines) {
    const max = l.max || yMax;
    const pts = l.vals.map((v, i) => (v === null || v === undefined ? null : [px(i), py(v, max), v, i])).filter(Boolean);
    if (pts.length > 1) s += `<path d="${pts.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${l.color}" stroke-width="2.5"/>`;
    for (const [x, y, v, i] of pts) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${l.color}" stroke="#fff" stroke-width="1.5"><title>${shortDate(weeks[i])}: ${Math.round(v)}${l.suffix || ''}</title></circle>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${label}">${s}</svg>`;
}

function legend(items) {
  return h('div.legend', items.map(([name, color]) => h('span', h('i', { style: { background: color } }), name)));
}

/** Week-by-week area percentages from the weekly best levels: best level so far / top level, averaged over played games. */
export function areaSeries(games, weeks) {
  return AREAS.filter((a) => a.games).map((a) => {
    const best = {};
    return weeks.map((w) => {
      let sum = 0, cnt = 0;
      for (const id of a.games) {
        const g = GAMES.find((x) => x.id === id);
        const v = games[id] && games[id][w];
        if (v !== undefined && v !== null) best[id] = Math.max(best[id] || 0, Number(v));
        if (best[id] && g) { sum += Math.min(1, best[id] / g.maxLevel); cnt++; }
      }
      return cnt ? Math.round((sum / cnt) * 100) : null;
    });
  });
}

export function overviewCharts(d) {
  const t = d.trend;
  const weeks = t && t.weeks && t.weeks.length ? t.weeks : weeksAxis();
  const card = (title, sub, body) => h('div.chartcard.ovcard', h('b', title), h('span.small', sub), body);
  const needScript = h('p.small.muted', 'This chart appears once the data script is updated to version 1.3.0 (steps in UPDATE-DATA-SCRIPT-v1.3.md).');
  const svg = (markup) => h('div.chart', { html: markup });
  const out = h('div.chartgrid.overview');

  // 1. daily sessions and minutes
  if (t) {
    const sess = weeks.map((w) => (t.sessions[w] === undefined ? null : t.sessions[w]));
    const mins = weeks.map((w) => (t.minutes[w] === undefined ? null : t.minutes[w]));
    out.appendChild(card('1. Daily sessions', 'Sessions done each week (of 6) and minutes spent', h('div',
      legend([['Sessions (of 6)', C.teal], ['Minutes (scale 0-180)', C.orange]]),
      svg(weekChart(weeks, { bars: [{ vals: sess, color: C.teal }], lines: [{ vals: mins, color: C.orange, max: 180, suffix: ' min' }], yMax: 6, ticks: [0, 2, 4, 6], label: 'Daily sessions each week', barLabels: true })))));
  } else out.appendChild(card('1. Daily sessions', 'Sessions done each week (of 6) and minutes spent', needScript.cloneNode(true)));

  // 2. Olympiad percentage correct
  if (t) {
    const pct = (p) => weeks.map((w) => { const e = t.answers[w] && t.answers[w][p]; return e && e.n ? Math.round((e.right / e.n) * 100) : null; });
    const qs = weeks.map((w) => { const e = t.answers[w]; return e ? e.IMO.n + e.NSO.n : null; });
    const qmax = Math.max(20, ...qs.filter((x) => x !== null));
    out.appendChild(card('2. Olympiad questions', 'Percentage correct each week; grey bars show questions answered', h('div',
      legend([['Maths (IMO)', C.blue], ['Science (NSO)', C.teal], ['Questions answered', C.grey]]),
      svg(weekChart(weeks, { bars: [{ vals: qs.map((q) => (q === null ? null : (q / qmax) * 40)), color: C.grey, width: 0.5 }], lines: [{ vals: pct('IMO'), color: C.blue, suffix: '%' }, { vals: pct('NSO'), color: C.teal, suffix: '%' }], yMax: 100, ticks: [0, 25, 50, 75, 100], suffix: '%', label: 'Olympiad percentage correct each week' })))));
  } else out.appendChild(card('2. Olympiad questions', 'Percentage correct each week', needScript.cloneNode(true)));

  // 3. brain games by area (works with every script version)
  const cols = [C.pink, C.orange, C.blue, C.teal];
  const areas = AREAS.filter((a) => a.games);
  const series = areaSeries(d.games || {}, weeks);
  out.appendChild(card('3. Brain games by area', "Best level reached so far, as % of each game's top level", h('div',
    legend(areas.map((a, i) => [a.name, cols[i]])),
    series.some((v) => v.some((x) => x !== null))
      ? svg(weekChart(weeks, { lines: series.map((vals, i) => ({ vals, color: cols[i], suffix: '%' })), yMax: 100, ticks: [0, 25, 50, 75, 100], suffix: '%', label: 'Brain games by area' }))
      : h('p.small.muted', 'No games played yet.'))));

  // 4. careless guesses
  if (t) {
    const cv = weeks.map((w) => (t.careless[w] === undefined ? null : t.careless[w]));
    const top = Math.max(8, ...cv.filter((x) => x !== null).map((x) => x + 2));
    const half = Math.round(top / 2);
    out.appendChild(card('4. Careless guesses', 'Fast wrong answers on a kind of question already missed',
      svg(weekChart(weeks, { bars: [{ vals: cv, color: C.orange }], yMax: top, ticks: [0, half, top], label: 'Careless guesses each week', barLabels: true }))));
  } else out.appendChild(card('4. Careless guesses', 'Count each week', needScript.cloneNode(true)));
  return out;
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

/**
 * "May need help" (Fast ForWord review, 27 Dec 2026): from the last end levels of a game, oldest first.
 * Stuck: the same level for the last 5 plays, below the top level. Zigzag: in the last 6 plays the
 * level changed direction (up then down, or down then up) 3 times or more.
 */
export function needsHelp(levels, maxLevel) {
  const a = (levels || []).map(Number).filter((x) => isFinite(x));
  if (a.length >= 5) {
    const last = a.slice(-5);
    if (last.every((x) => x === last[0]) && last[0] < maxLevel) return { kind: 'stuck', level: last[0], text: `Level ${last[0]} for the last 5 plays.` };
  }
  const six = a.slice(-6);
  const dirs = [];
  for (let i = 1; i < six.length; i++) if (six[i] !== six[i - 1]) dirs.push(Math.sign(six[i] - six[i - 1]));
  let turns = 0;
  for (let i = 1; i < dirs.length; i++) if (dirs[i] !== dirs[i - 1]) turns++;
  if (turns >= 3) return { kind: 'zigzag', text: `Up and down in the last ${six.length} plays (${six.join(', ')}).` };
  return null;
}

function games(v, d) {
  const flags = d.recent ? GAMES.map((g) => [g, needsHelp(d.recent[g.id], g.maxLevel)]).filter(([, f]) => f) : [];
  if (!d.recent) v.append(h('p.small.muted', 'The "may need help" marks appear once the data script is updated to version 1.4.3 (steps in UPDATE-DATA-SCRIPT-v1.4.3.md).'));
  else if (flags.length) v.append(h('div.card.helpflags', h('b', '🚩 May need help'), h('ul', flags.map(([g, f]) => h('li', h('b', `${g.icon} ${g.name}: `), f.text))),
    h('p.small', 'A level that stays put, or keeps going up and down, means the current step is hard for now. Options: play it together once, or leave it for a few days.')));
  else v.append(h('p.small', '✅ No game looks stuck in its last plays.'));
  v.append(h('h3', 'Highest level reached each week (last 12 weeks)'));
  const grid = h('div.chartgrid');
  for (const g of GAMES) {
    const s = d.games[g.id] || {};
    const f = d.recent ? needsHelp(d.recent[g.id], g.maxLevel) : null;
    grid.appendChild(h('div.chartcard' + (f ? '.flagged' : ''), h('b', `${g.icon} ${g.name}`), h('span.small', g.skill), f ? h('span.small.flagtxt', '🚩 ' + f.text) : null, Object.keys(s).length ? lineChart(s, { max: g.maxLevel, label: g.name }) : h('p.small.muted', 'Not played yet')));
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
    schoolControls(d, act, reload),
  );
}

/** Builds tab: tick "Built it" (gives her the build stars), and see her guess, results and chart. */
function buildsView(v, d, reload) {
  const act = async (op, extra, okMsg) => {
    try { const r = await control(op, extra); toast(r.ok ? okMsg : 'Not saved: ' + (r.error || 'error')); if (r.ok) reload(); }
    catch (e) { toast('No internet connection.'); }
  };
  const st = { builds: JSON.parse(JSON.stringify(d.builds || {})) };
  const p = (st.builds && st.builds.p) || {};
  const cr = (st.builds && st.builds.cr) || {};
  const ticks = tickedMap(d.settings);
  v.append(h('h3', 'Build projects'), h('p.small', `One build a week, shown on her home screen on Sundays. Tick "Built it" once she has built it with you: that gives her ${STARS_BUILT} stars the next time she opens Brain Gym. Recording all her results gives 5 more. Builds do not change pet growth. The tick needs data script 1.4.4.`));
  for (const b of released()) {
    const mine = p[b.id] || {};
    const sp = SPECS[b.id];
    const res = mine.res || {};
    let found = '';
    try { found = sp.find(res, p, mine.pred).text; } catch (e) { found = ''; }
    const has = Object.keys(res).length > 0;
    const on = ticks[b.id] !== undefined;
    v.append(h('div.ctl', h('b', `Week ${b.week}: ${b.title}`),
      h('p.small', on ? `Built it: ticked ${ticks[b.id]}${cr[b.id] ? ', stars given.' : '. Stars reach her when she next opens Brain Gym.'}` : 'Not ticked yet.',
        mine.pred !== undefined ? ` Her guess: ${mine.pred}${sp.predict.unit ? ' ' + sp.predict.unit : ''}.` : ' No guess yet.', mine.rec ? ` Results recorded ${mine.rec}.` : ''),
      has && found ? h('p.small', found) : null,
      has ? buildChart(b.id, res, st, mine.pred) : null,
      h('div.row-btns', on ? h('button.btn.btn-sm', { type: 'button', onclick: () => act('buildTick', { id: b.id, value: 'off' }, 'Tick removed.') }, 'Remove tick')
        : h('button.btn.btn-sm.btn-teal', { type: 'button', onclick: () => act('buildTick', { id: b.id, value: 'on' }, '"Built it" ticked.') }, '✅ Tick "Built it"'))));
  }
}

/** School tab: chapter levels and coverage, week-by-week % correct by subject, open mistakes, Revision Nest. */
function schoolView(v, d) {
  const sc = d.school || {};
  const c = sc.c || {}, m = sc.m || {};
  const SUB = { evs: 'EVS', maths: 'Maths', english: 'English', hindi: 'Hindi' };
  v.append(h('h3', 'School revision'), h('p.small', `${sc.n || 0} school sessions done here. ${Object.keys(m).length} school mistakes waiting to be fixed.`));
  // Saturday school checks (from 2 January 2027)
  const wk = Object.entries(sc.wk || {}).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  v.append(h('h3', 'Saturday school checks'), wk.length ? h('table.tbl', h('thead', h('tr', h('th', 'Saturday'), h('th', 'Score'))), h('tbody', wk.map(([dt, x]) => h('tr', h('td', dt), h('td', `${x.r} / ${x.n}`))))) : h('p.small.muted', 'The first Saturday check is on 2 January 2027: 10 questions from the chapters she worked on that week.'));
  // week by week, % correct by subject
  const weeks = Object.keys(d.schoolWeeks || {}).sort().slice(-8);
  if (weeks.length) {
    v.append(h('h3', 'Correct answers by week'), h('table.tbl', h('thead', h('tr', h('th', 'Week from'), ...Object.values(SUB).map((x) => h('th', x)))),
      h('tbody', weeks.map((wk) => h('tr', h('td', wk), ...Object.keys(SUB).map((s) => { const e = d.schoolWeeks[wk][s]; return h('td', e && e.n ? `${Math.round((100 * e.right) / e.n)}% (${e.n})` : '–'); }))))));
  } else v.append(h('p.small.muted', 'No school answers in the last 12 weeks yet.'));
  const list = h('div', h('p.small.muted', 'Loading chapters…'));
  v.append(h('h3', 'Chapters'), list);
  loadSchool().then((ix) => {
    clear(list);
    if (!ix) { list.append(h('p.small.muted', 'Load the school content file on the Controls tab to see chapters.')); return; }
    const focus = new Set(String(d.settings.schoolFocus || '').split(',').filter(Boolean));
    for (const sub of Object.keys(SUB)) {
      const chs = [...ix.chapters.values()].filter((ch) => ch.subject === sub && (focus.has(ch.id) || c[ch.id]));
      if (!chs.length) continue;
      list.append(h('b', SUB[sub]), h('table.tbl', h('thead', h('tr', h('th', 'Chapter'), h('th', 'Level'), h('th', 'Correct'), h('th', 'Parts read'), h('th', 'Facts asked'), h('th', 'Mistakes'))),
        h('tbody', chs.map((ch) => {
          const cs = c[ch.id] || { lvl: 1, cor: 0, tot: 0, rd: 0, fu: '' };
          const read = ch.parts.filter((_, i) => cs.rd & (1 << i)).length;
          const asked = ch.facts.filter((f) => (cs.fu || '').length > f.idx && parseInt(cs.fu[f.idx], 36)).length;
          const miss = Object.keys(m).filter((k) => k.startsWith(ch.id + '.')).length;
          return h('tr', h('td', ch.title, focus.has(ch.id) ? '' : h('span.small.muted', ' (not ticked)')), h('td', String(cs.lvl || 1)), h('td', cs.tot ? `${Math.round((100 * cs.cor) / cs.tot)}% of ${cs.tot}` : '–'), h('td', `${read} of ${ch.parts.length}`), h('td', ch.facts.length ? `${Math.round((100 * asked) / ch.facts.length)}%` : '–'), h('td', miss ? String(miss) : '–'));
        }))));
    }
  });
  // Revision Nest
  let imp = null; try { imp = d.settings.schoolImport ? JSON.parse(d.settings.schoolImport) : null; } catch (e) { imp = null; }
  if (imp) {
    v.append(h('h3', 'From Revision Nest'),
      h('p.small', `${(imp.sessions || []).length} sessions from ${imp.sessions && imp.sessions[0] ? imp.sessions[0].d : ''} to ${imp.sessions && imp.sessions.length ? imp.sessions[imp.sessions.length - 1].d : ''}. ${imp.stars || 0} stars and these badges came across: ${(imp.badges || []).map((b) => b.label).join(', ')}.`),
      sc.imp === imp.v ? null : h('p.note', 'This reaches her the next time she opens Brain Gym.'));
    if ((imp.mistakes || []).length) v.append(h('b', 'Mistakes still open in Revision Nest'), h('ul.small', imp.mistakes.map((x) => h('li', `${x.label}: wrote "${x.wrong}", right is "${x.right}"`))));
    if (Object.keys(imp.writing || {}).length) v.append(h('b', 'Writing practice (stays in Revision Nest)'), h('ul.small', Object.values(imp.writing).map((w) => h('li', `${w.title}: level ${w.lvl}, ${w.cor} of ${w.tot} marks, last ${w.last}`))));
    v.append(h('details', h('summary', 'Revision Nest session history'), h('table.tbl', h('thead', h('tr', h('th', 'Date'), h('th', 'Subject'), h('th', 'Session'), h('th', 'Score'))),
      h('tbody', (imp.sessions || []).slice().reverse().map((x) => h('tr', h('td', x.d), h('td', x.subject), h('td', x.title), h('td', x.max ? `${x.score} / ${x.max}` : '–')))))));
  }
}

/** School revision: load the content file, and tick the chapters done in school. */
function schoolControls(d, act, reload) {
  const box = h('div.ctl', h('b', 'School revision'));
  const file = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'School content file' });
  const prog = h('span.small');
  const load = h('button.btn.btn-sm', { type: 'button', onclick: async () => {
    const f = file.files && file.files[0];
    if (!f) return toast('Choose the school content file first.');
    const text = await f.text();
    try { const c = JSON.parse(text); if (!Array.isArray(c.chapters)) throw new Error('x'); } catch (e) { return toast('That is not a school content file.'); }
    load.disabled = true;
    try { const r = await uploadSchoolContent(text, (i, n) => { prog.textContent = ` Uploading part ${i} of ${n}…`; }); toast(r.ok ? 'School content loaded.' : 'Not loaded: ' + (r.error || 'error')); if (r.ok) reload(); }
    catch (e) { toast('No internet connection.'); }
    load.disabled = false;
  } }, 'Load');
  box.append(h('p.small', d.settings.schoolVersion ? `Content loaded: version ${d.settings.schoolVersion}.` : 'No school content loaded yet.'), h('div.row-btns', file, load, prog));
  // Revision Nest import (stage 3): one file, applied once on her device.
  const rnFile = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Revision Nest import file' });
  let rnDone = null; try { rnDone = d.settings.schoolImport ? JSON.parse(d.settings.schoolImport) : null; } catch (e) { rnDone = null; }
  box.append(h('p.small', h('b', 'Revision Nest progress: '), rnDone ? `loaded (${Object.keys(rnDone.mods || {}).length} chapters, ${rnDone.stars || 0} stars, ${(rnDone.badges || []).length} badges). It reaches her the next time she opens Brain Gym.` : 'not loaded yet.'),
    h('div.row-btns', rnFile, h('button.btn.btn-sm', { type: 'button', onclick: async () => {
      const f = rnFile.files && rnFile.files[0];
      if (!f) return toast('Choose the Revision Nest import file first.');
      const text = await f.text();
      try { const j = JSON.parse(text); if (!j.v || !j.mods) throw new Error('x'); } catch (e) { return toast('That is not a Revision Nest import file.'); }
      act('schoolImport', { value: text }, 'Revision Nest progress loaded.');
    } }, 'Load')));
  // "Say it" questions: Chrome sends the recording to Google to turn it into text.
  const speakOn = d.settings.schoolSpeak !== 'off';
  box.append(h('p.small', h('b', '"Say it" questions: '), speakOn ? 'on. ' : 'off. ', 'She reads a word aloud and Chrome checks it. Chrome sends the recording to Google to recognise it.'),
    h('div.row-btns', h('button.btn.btn-sm', { type: 'button', onclick: () => act('setSchoolSpeak', { value: speakOn ? 'off' : 'on' }, speakOn ? '"Say it" questions turned off.' : '"Say it" questions turned on.') }, speakOn ? 'Turn off' : 'Turn on')));
  const list = h('div.ticklist', h('p.small.muted', 'Loading chapters…'));
  box.append(h('p.small', 'Tick the chapters done in school. Only these come into her school revision.'), list);
  loadSchool().then((ix) => {
    clear(list);
    if (!ix) { list.append(h('p.small.muted', 'Load the content file to see the chapters.')); return; }
    const on = new Set(String(d.settings.schoolFocus || '').split(',').filter(Boolean));
    const boxes = [];
    const SUB = { evs: 'EVS', maths: 'Maths', english: 'English', hindi: 'Hindi' };
    for (const sub of Object.keys(SUB)) {
      const chs = [...ix.chapters.values()].filter((c) => c.subject === sub);
      if (!chs.length) continue;
      list.append(h('b.small', SUB[sub]));
      chs.forEach((c) => { const cb = h('input', { type: 'checkbox', value: c.id }); cb.checked = on.has(c.id); boxes.push(cb); list.append(h('label.tick', cb, ' ', c.title, c.book ? h('span.small.muted', ` (${c.book})`) : null)); });
    }
    list.append(h('div.row-btns', h('button.btn.btn-sm.btn-teal', { type: 'button', onclick: () => act('setSchoolFocus', { value: boxes.filter((b) => b.checked).map((b) => b.value).join(',') }, 'Chapters saved.') }, 'Save ticked chapters')));
  });
  return box;
}
