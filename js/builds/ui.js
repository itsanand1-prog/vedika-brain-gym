// Build projects (Prasad, 27 Dec 2026): one hands-on build a week with ice cream sticks and
// rubber bands. Sunday card on the home screen; the build stays open until a grown-up ticks
// "Built it" on the Parent page. Get ready, predict, build (drawn steps read aloud), test and
// record (chart draws as she types), what we found. Only typed numbers and choices are saved.
// Stars: 10 when the parent ticks "Built it", 5 the first time all results are recorded.
// No effect on pet growth.
import { h, clear, toast, todayIST, weekday } from '../util.js';
import { app, touch } from '../state.js';
import { enqueue, sync } from '../api.js';
import { say as sayRaw, stop, voiceOn } from '../speech.js';
import { addStars, checkBadges } from '../rewards.js';
import { BUILDS, RELEASED } from './data.js';
import { SPECS, GROUPS, sagAt, recordComplete } from './specs.js';

/** Read aloud: "coins/pebbles" is said as "coins or pebbles". */
const say = (t, o) => sayRaw(String(t || '').replace(/(\w)\/(\w)/g, '$1 or $2'), o);

export const STARS_BUILT = 10;
export const STARS_RECORD = 5;
export const BUILD = Object.fromEntries(BUILDS.map((b) => [b.id, b]));
export const released = () => BUILDS.slice(0, RELEASED);

export function builds(state = app.state) {
  if (!state.builds || typeof state.builds !== 'object') state.builds = {};
  const b = state.builds;
  b.p = b.p || {};
  b.cr = b.cr || {};
  return b;
}
const proj = (id) => (builds().p[id] = builds().p[id] || { stage: 'ready', step: 0, res: {} });

/** Parent ticks: setting buildsBuilt = "beam:2027-01-03,truss:2027-01-10". */
export function tickedMap(settings = app.settings) {
  const out = {};
  String((settings && settings.buildsBuilt) || '').split(',').forEach((x) => { const [id, d] = x.split(':'); if (id && BUILD[id]) out[id] = d || ''; });
  return out;
}

let lastCredit = [];
/** Give the "Built it" stars once for each new parent tick. Returns the titles credited now. */
export function applyBuildTicks() {
  const b = builds();
  const t = tickedMap();
  const fresh = Object.keys(t).filter((id) => !b.cr[id]);
  if (!fresh.length) return [];
  fresh.forEach((id) => { b.cr[id] = todayIST(); addStars(STARS_BUILT); });
  checkBadges();
  touch();
  enqueue(null, app.state);
  sync().catch(() => {});
  lastCredit = fresh.map((id) => BUILD[id].title);
  return lastCredit;
}

/** The build she is on: the first released build without a parent tick. */
export function currentBuild() {
  const b = builds();
  return released().find((x) => !b.cr[x.id] && !tickedMap()[x.id]) || null;
}

/* ------------------------------------------------------------ home card --- */
export function buildCard(nav) {
  applyBuildTicks();
  const cur = currentBuild();
  const sunday = weekday(todayIST()) === 0;
  const note = lastCredit.length ? h('p.note', `⭐ +${STARS_BUILT * lastCredit.length} stars: a grown-up ticked "Built it" for ${lastCredit.join(' and ')}.`) : null;
  lastCredit = [];
  if (!cur) return note ? h('div.card.buildcard', note) : null;
  const p = builds().p[cur.id];
  const started = p && (p.pred !== undefined || p.stage !== 'ready');
  if (!sunday && !started && !note) return null;
  const waiting = p && p.rec;
  return h('div.card.buildcard', note,
    h('b', sunday && !started ? `🔨 This week's build: ${cur.title}` : `🔨 Your build: ${cur.title}`),
    h('p.small', waiting ? 'You recorded your results. Ask a grown-up to tick "Built it" on the Parent page for 10 stars.' : `Week ${cur.week}. About ${cur.time} with a grown-up: guess, build, test and record.`),
    h('div.row-btns', h('button.btn.btn-primary', { type: 'button', onclick: () => nav.build(cur.id) }, started ? 'Carry on' : 'Open the build'),
      h('button.btn.btn-sm', { type: 'button', onclick: nav.builds }, 'All builds')));
}

/** List of builds: done (results), current, and the ones coming next. */
export function buildsList(root, nav) {
  clear(root);
  applyBuildTicks();
  const b = builds();
  const cur = currentBuild();
  const rows = BUILDS.map((x, i) => {
    const done = !!b.cr[x.id];
    const open = done || (cur && cur.id === x.id);
    const status = done ? '✅ Built' : cur && cur.id === x.id ? '🔨 This week' : i < RELEASED ? 'Comes after the one before' : 'Coming soon';
    return h('div.buildrow' + (open ? '' : '.locked'), h('span.bweek', `Week ${x.week}`), h('span.btitle', x.title), h('span.small', status),
      open ? h('button.btn.btn-sm' + (done ? '' : '.btn-primary'), { type: 'button', onclick: () => nav.build(x.id) }, done ? 'See results' : 'Open') : null);
  });
  root.append(h('div.screen-in', h('div.topbar', h('h2.title', '🔨 Build projects'), h('button.btn.btn-sm', { type: 'button', onclick: nav.home }, 'Back')),
    h('p.small', 'One build a week, with a grown-up. Build it, test it, and record what happens.'), h('div.card', rows)));
}

/* --------------------------------------------------------------- charts --- */
const COLS = ['#f0562b', '#3657c9', '#0c8f8f', '#e5477d', '#3e9b3a', '#8a5cd6'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function nice(v) { const steps = [5, 10, 20, 25, 50, 100, 200, 500]; return steps.find((s) => s >= v) || Math.ceil(v / 100) * 100; }

/** Line chart of sag (mm) after each group, or bars for the tower. `own` is the result being typed now. */
export function buildChart(id, own, state = app.state, pred) {
  const sp = SPECS[id];
  const all = builds(state).p;
  if (sp.bars) {
    const vals = sp.bars(own || {}, pred).map(([lab, v]) => [lab, v === null || v === undefined || isNaN(v) ? null : Number(v)]);
    const max = nice(Math.max(1, ...vals.map((v) => v[1] || 0)));
    const unit = sp.unit ? ' ' + sp.unit : '';
    return h('div.bchart', vals.map(([lab, v], i) => h('div.bbar', h('span.small', lab), h('span.bbarfill', { style: { width: `${(100 * (v || 0)) / max}%`, background: COLS[i % COLS.length] } }), h('b.small', v !== null ? `${v}${unit}` : '–'))));
  }
  if (!sp.chart) return null;
  const lines = sp.chart.map(([pid, key, lab], i) => ({ lab, col: COLS[i % COLS.length], arr: pid === id ? own && own[key] : all[pid] && all[pid].res && all[pid].res[key] }))
    .filter((l) => l.arr && l.arr.some((v) => sagAt([v], 1) !== null));
  const W = 320, H = 190, L = 34, B = 30, T = 10, Rm = 10;
  const max = nice(Math.max(5, ...lines.flatMap((l) => l.arr.map((v, i) => sagAt(l.arr, i + 1) || 0))));
  const x = (g) => L + ((g - 1) * (W - L - Rm)) / (GROUPS - 1);
  const y = (v) => H - B - (v * (H - B - T)) / max;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="bsvg" role="img" aria-label="Sag chart">`;
  for (let i = 0; i <= 4; i++) { const v = (max * i) / 4; s += `<line x1="${L}" y1="${y(v)}" x2="${W - Rm}" y2="${y(v)}" stroke="#1b244022"/><text x="${L - 4}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#1b2440">${v}</text>`; }
  for (let g = 1; g <= GROUPS; g++) s += `<text x="${x(g)}" y="${H - B + 14}" font-size="10" text-anchor="middle" fill="#1b2440">${g}</text>`;
  s += `<text x="${(W + L) / 2}" y="${H - 3}" font-size="10" text-anchor="middle" fill="#6b6f80">groups of coins/pebbles</text><text x="10" y="${T + 4}" font-size="10" fill="#6b6f80">mm</text>`;
  for (const l of lines) {
    const pts = [];
    for (let g = 1; g <= GROUPS; g++) { const v = sagAt(l.arr, g); if (v !== null) pts.push([x(g), y(v)]); }
    if (pts.length > 1) s += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${l.col}" stroke-width="3"/>`;
    pts.forEach((p) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${l.col}"/>`; });
  }
  s += '</svg>';
  return h('div.bchart', h('div.svgwrap', { html: s }), lines.length ? h('div.blegend', lines.map((l) => h('span', h('i', { style: { background: l.col } }), esc(l.lab)))) : h('p.small.muted', 'The chart draws as you type your readings.'));
}

/* ---------------------------------------------------------------- flow --- */
const save = () => { touch(); enqueue(null, app.state); sync().catch(() => {}); };

export function runBuild(root, id, back) {
  const bd = BUILD[id], sp = SPECS[id];
  if (!bd || !bd.steps || !sp) { toast('This build is not ready yet.'); return back(); }
  const p = proj(id);
  const done = !!builds().cr[id];
  const top = (sub) => h('div.topbar', h('div', h('span.pill', `Week ${bd.week}`), ' ', h('b', bd.title), sub ? h('div.small.muted', sub) : null), h('button.btn.btn-sm', { type: 'button', onclick: () => { stop(); save(); back(); } }, 'Save and close'));
  const go = (stage, step = 0) => { p.stage = stage; p.step = step; touch(); draw(); };

  const draw = () => {
    stop();
    clear(root);
    window.scrollTo(0, 0);
    const wrap = h('div.screen-in.build');
    root.appendChild(wrap);
    ({ ready, predict, steps, record, find }[p.stage] || ready)(wrap);
  };

  function ready(w) {
    const ticks = bd.mats.map((m) => h('label.tick', h('input', { type: 'checkbox' }), ' ', m));
    w.append(top('Get ready'),
      h('div.card', h('p', h('b', 'The real thing: '), bd.real), h('p', h('b', 'What we will find out: '), bd.idea)),
      h('div.card', h('b', 'Find these first'), h('div.ticklist', ticks)),
      h('p.note.note-warn', '⚠️ ', bd.safety, ' A grown-up stays with you.'),
      h('div.row-btns', h('button.btn.btn-primary.btn-lg', { type: 'button', onclick: () => go(p.pred === undefined ? 'predict' : 'steps') }, p.pred === undefined ? 'Next: make a guess' : 'Go to the steps'),
        p.pred !== undefined ? h('button.btn', { type: 'button', onclick: () => go('record') }, 'Go to my results') : null));
    say(`${bd.title}. Find these first.`);
  }

  function predict(w) {
    const pr = sp.predict;
    let body;
    if (pr.kind === 'choice') {
      body = h('div.row-btns', pr.options.map((o) => h('button.btn' + (p.pred === o ? '.btn-teal' : ''), { type: 'button', onclick: () => { p.pred = o; p.predOn = todayIST(); save(); go('steps'); } }, o)));
    } else {
      const inp = h('input.inp', { type: 'number', inputmode: 'numeric', min: '0', max: '999', value: p.pred ?? '', 'aria-label': 'Your guess' });
      body = h('div.row-btns', inp, h('span', pr.unit), h('button.btn.btn-primary', { type: 'button', onclick: () => { if (inp.value === '') return toast('Type your guess first.'); p.pred = Number(inp.value); p.predOn = todayIST(); save(); go('steps'); } }, 'Save my guess'));
    }
    w.append(top('Make a guess before you build'), h('div.card', h('p.lead', '🤔 ', pr.q), body, h('p.small.muted', 'There is no wrong guess. Scientists guess first, then test.')));
    say(pr.q);
  }

  function steps(w) {
    const n = bd.steps.length;
    const k = Math.min(p.step || 0, n - 1);
    const st = bd.steps[k];
    w.append(top(`Step ${k + 1} of ${n}`),
      h('div.card.stepcard', h('div.svgwrap.stepsvg', { html: st.svg }), h('p.lead', h('span.stepno', String(k + 1)), ' ', st.text)),
      h('div.row-btns',
        h('button.btn', { type: 'button', onclick: () => (k === 0 ? go(p.pred === undefined ? 'predict' : 'ready') : go('steps', k - 1)) }, '◀ Back'),
        h('button.btn.btn-sm', { type: 'button', onclick: () => say(st.text, { force: true }) }, '🔊 Read it'),
        h('button.btn.btn-primary', { type: 'button', onclick: () => (k + 1 < n ? go('steps', k + 1) : go('record')) }, k + 1 < n ? 'Next ▶' : 'Record my results ▶')),
      h('div.stepdots', bd.steps.map((_, i) => h('span' + (i === k ? '.on' : '')))));
    say(st.text);
  }

  function record(w) {
    p.res = p.res || {};
    const chartBox = h('div');
    const redraw = () => { clear(chartBox); const c = buildChart(id, p.res, app.state, p.pred); if (c) chartBox.appendChild(c); findBtn.disabled = !recordComplete(id, p.res); };
    const fields = sp.record.map((f) => {
      if (f.type === 'series') {
        const arr = (p.res[f.key] = p.res[f.key] || Array(GROUPS).fill(''));
        return h('div.card', h('b', f.label), h('p.small', 'Sag in mm after each group. If the bridge slips or breaks, leave the rest empty.'),
          h('div.sagrow', arr.map((v, i) => h('label.sagcell', h('span.small', `Group ${i + 1}`),
            h('input.inp', { type: 'number', inputmode: 'numeric', min: '0', max: '200', value: v, 'aria-label': `${f.label}, group ${i + 1}`, oninput: (e) => { arr[i] = e.target.value; redraw(); }, onchange: save })))));
      }
      if (f.type === 'trials' || f.type === 'triple') {
        const n = f.type === 'trials' ? f.n : 3;
        const arr = (p.res[f.key] = p.res[f.key] || Array(n).fill(''));
        const lab = (i) => (f.type === 'trials' ? `Throw ${i + 1}` : f.parts[i]);
        return h('div.card', h('b', f.label), h('div.sagrow', arr.map((v, i) => h('label.sagcell', h('span.small', lab(i) + (f.unit ? ` (${f.unit})` : '')),
          h('input.inp', { type: 'number', inputmode: 'numeric', min: '0', max: '999', value: v, 'aria-label': `${f.label}, ${lab(i)}`, oninput: (e) => { arr[i] = e.target.value; redraw(); }, onchange: save })))));
      }
      if (f.type === 'number') {
        return h('div.card', h('b', f.label), h('div.row-btns', h('input.inp', { type: 'number', inputmode: 'numeric', min: '0', max: '999', value: p.res[f.key] ?? '', 'aria-label': f.label, oninput: (e) => { p.res[f.key] = e.target.value; redraw(); }, onchange: save }), f.unit ? h('span', f.unit) : null));
      }
      const btns = f.options.map((o) => h('button.btn.btn-sm' + (p.res[f.key] === o ? '.btn-teal' : ''), { type: 'button', onclick: (e) => { p.res[f.key] = o; btns.forEach((b) => b.classList.remove('btn-teal')); e.currentTarget.classList.add('btn-teal'); save(); redraw(); } }, o));
      return h('div.card', h('b', f.label), h('div.row-btns', btns));
    });
    const findBtn = h('button.btn.btn-primary.btn-lg', { type: 'button', onclick: () => { save(); go('find'); } }, 'See what we found ▶');
    w.append(top('Test and record'), ...fields, sp.chart || sp.bars ? h('div.card', h('b', 'Your chart'), chartBox) : null,
      h('div.row-btns', h('button.btn', { type: 'button', onclick: () => go('steps', bd.steps.length - 1) }, '◀ Steps'), findBtn),
      h('p.small.muted', sp.record.some((f) => f.type === 'series') ? 'Fill at least 3 groups in each row to see what we found.' : 'Fill in every box to see what we found.'));
    redraw();
  }

  function find(w) {
    const all = builds().p;
    const r = sp.find(p.res || {}, all, p.pred);
    let guess;
    if (r.verdict === null) guess = null;
    else if (r.numeric) guess = r.verdict === 'close' ? '🎯 Very close guess!' : 'Your guess was different. That is how scientists learn something new.';
    else guess = r.verdict === p.pred ? '🎯 Your guess was right!' : `Your guess was "${p.pred}". The test showed "${r.verdict}". That is how scientists learn something new.`;
    let starNote = null;
    if (recordComplete(id, p.res) && !p.rec) { p.rec = todayIST(); addStars(STARS_RECORD); starNote = h('p.note', `⭐ +${STARS_RECORD} stars for recording all your results!`); save(); }
    const ticked = !!builds().cr[id];
    w.append(top('What we found'),
      h('div.card', h('p.lead', r.text), guess ? h('p', h('b', guess)) : null, buildChart(id, p.res, app.state, p.pred)),
      h('div.card', h('b', 'Why?'), h('p', sp.why)),
      bd.answers ? h('details.card', h('summary', 'Show the puzzle answers'), h('p.small', 'Red dashes: take these sticks away. Orange sticks: put them here.'), bd.answers.map((a, i) => h('div', h('div.svgwrap.stepsvg', { html: a.svg }), h('p', h('span.stepno', String(i + 1)), ' ', a.text)))) : null,
      starNote,
      ticked ? h('p.note', '✅ A grown-up ticked "Built it". Well done!') : h('p.note', `Ask a grown-up to tick "Built it" on the Parent page: that gives ${STARS_BUILT} stars.`),
      h('div.row-btns', h('button.btn', { type: 'button', onclick: () => go('record') }, 'Change my readings'), h('button.btn.btn-primary', { type: 'button', onclick: () => { save(); back(); } }, 'Done')));
    say(r.text + ' ' + (guess || ''));
  }

  if (done && p.stage === 'ready' && p.res && Object.keys(p.res).length) p.stage = 'find';
  draw();
}
