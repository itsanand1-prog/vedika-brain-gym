// Talks to the Apps Script web app. Holds unsent results in this browser
// until the next successful sync (decision D1), then clears them.
import { API_URL } from './config.js';
import { uid } from './util.js';
import { solve } from './pow.js';

const QKEY = 'vbg_queue';      // { batches: [...], state: {...} | null }
const TKEY = 'vbg_token';      // { token, role, exp }
export const DEMO = !API_URL;

/* ------------------------------------------------------------ transport --- */
async function post(body) {
  if (DEMO) return demo(body);
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids CORS preflight
    body: JSON.stringify(body),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

/* ---------------------------------------------------------------- token --- */
export function getToken(role = 'child') {
  try {
    const t = JSON.parse(localStorage.getItem(TKEY + '_' + role) || 'null');
    if (t && t.exp > Date.now()) return t.token;
  } catch (e) { /* ignore */ }
  return null;
}
function setToken(role, token, sec) {
  localStorage.setItem(TKEY + '_' + role, JSON.stringify({ token, exp: Date.now() + (sec - 300) * 1000 }));
}
export function logout(role = 'child') {
  const t = getToken(role);
  localStorage.removeItem(TKEY + '_' + role);
  if (t) post({ action: 'logout', token: t }).catch(() => {});
}

export async function login(role, pin) {
  const pow = DEMO ? null : await solve();
  const r = await post({ action: 'login', role, pin, pow });
  if (r.ok) setToken(role, r.token, r.expiresInSec || 21600);
  return r;
}

export async function fetchState() {
  const token = getToken('child');
  if (!token) return { ok: false, error: 'auth' };
  return post({ action: 'state', token });
}

/* ---------------------------------------------------------------- queue --- */
export function queue() {
  try { return JSON.parse(localStorage.getItem(QKEY) || 'null') || { batches: [], state: null }; }
  catch (e) { return { batches: [], state: null }; }
}
function saveQueue(q) {
  if (!q.batches.length && !q.state) localStorage.removeItem(QKEY);
  else localStorage.setItem(QKEY, JSON.stringify(q));
}
/** Add result rows and the newest state snapshot to the unsent queue. */
export function enqueue(rows, state) {
  const q = queue();
  const has = rows && ((rows.sessions || []).length + (rows.blocks || []).length + (rows.answers || []).length);
  if (has) q.batches.push({ id: uid('b'), sessions: rows.sessions || [], blocks: rows.blocks || [], answers: rows.answers || [] });
  if (state) q.state = state;
  saveQueue(q);
}
export const pendingCount = () => queue().batches.length;

let syncing = null;
export function sync() {
  if (syncing) return syncing;
  syncing = (async () => {
    const q = queue();
    if (!q.batches.length && !q.state) return { ok: true, nothing: true };
    const token = getToken('child');
    if (!token) return { ok: false, error: 'auth' };
    const batches = q.batches.slice(0, 40);
    let r;
    try { r = await post({ action: 'sync', token, batches, state: q.state }); }
    catch (e) { return { ok: false, error: 'offline' }; }
    if (r.ok) {
      const now = queue();
      const acc = new Set(r.accepted || []);
      now.batches = now.batches.filter((b) => !acc.has(b.id));
      if (now.state && q.state && now.state.meta.updatedAt === q.state.meta.updatedAt) now.state = null;
      saveQueue(now);
    }
    return r;
  })().finally(() => { syncing = null; });
  return syncing;
}

export async function parentData() {
  const token = getToken('parent');
  if (!token) return { ok: false, error: 'auth' };
  return post({ action: 'parent', token });
}
export async function control(op, extra = {}) {
  const token = getToken('parent');
  if (!token) return { ok: false, error: 'auth' };
  return post({ action: 'control', token, op, ...extra });
}

/** School revision content (child or parent sign-in). have = version already held here. */
export async function schoolContent(have = '') {
  const token = getToken('child') || getToken('parent');
  if (!token) return { ok: false, error: 'auth' };
  return post({ action: 'school', token, have });
}
/** Parent: load a new school content file into the data script, in parts (each request stays under the size limit). */
export async function uploadSchoolContent(text, onProgress = () => {}) {
  const size = 200000, parts = Math.ceil(text.length / size);
  let r = await control('schoolBegin', { parts });
  if (!r.ok) return r;
  for (let i = 0; i < parts; i++) {
    r = await control('schoolPart', { index: i, data: text.slice(i * size, (i + 1) * size) });
    if (!r.ok) return r;
    onProgress(i + 1, parts);
  }
  return control('schoolCommit', { parts });
}

/* ----------------------------------------------------------------- demo --- */
// Local stand-in for the Apps Script service, used only while API_URL is empty.
const D = 'vbg_demo';
function dget() { try { return JSON.parse(localStorage.getItem(D) || 'null'); } catch (e) { return null; } }
function dset(v) { localStorage.setItem(D, JSON.stringify(v)); }
function demo(req) {
  const db = dget() || { state: {}, settings: { cutoff: '20:30', streakPausedUntil: '', flagged: '' }, sessions: [], blocks: [], answers: [], seen: {}, tokens: {} };
  const out = (() => {
    const auth = () => db.tokens[req.token];
    switch (req.action) {
      case 'login': {
        const ok = (req.role === 'parent' && req.pin === '123456') || (req.role === 'child' && req.pin === '1234');
        if (!ok) return { ok: false, error: 'wrong', remaining: 4 };
        const token = uid('t');
        db.tokens[token] = req.role;
        return { ok: true, token, role: req.role, expiresInSec: 21600, profile: { profileId: 'p1', name: 'Vedika', classLevel: 4 }, settings: db.settings, state: db.state };
      }
      case 'state': return auth() ? { ok: true, state: db.state, settings: db.settings, profile: { profileId: 'p1', name: 'Vedika', classLevel: 4 } } : { ok: false, error: 'auth' };
      case 'sync': {
        if (!auth()) return { ok: false, error: 'auth' };
        const acc = [];
        for (const b of req.batches || []) {
          if (!db.seen[b.id]) { db.sessions.push(...b.sessions); db.blocks.push(...b.blocks); db.answers.push(...b.answers); db.seen[b.id] = 1; }
          acc.push(b.id);
        }
        if (req.state) db.state = req.state;
        return { ok: true, accepted: acc, settings: db.settings };
      }
      case 'parent': return auth() === 'parent' ? demoParent(db) : { ok: false, error: 'auth' };
      case 'school': {
        if (!auth()) return { ok: false, error: 'auth' };
        if (!db.school) return { ok: true, none: true };
        const v = db.settings.schoolVersion || '';
        return req.have && req.have === v ? { ok: true, same: true, version: v } : { ok: true, version: v, content: db.school };
      }
      case 'control': {
        if (auth() !== 'parent') return { ok: false, error: 'auth' };
        if (req.op === 'setCutoff') db.settings.cutoff = req.value;
        if (req.op === 'pauseStreak') db.settings.streakPausedUntil = req.value || '';
        if (req.op === 'flag') db.settings.flagged = [db.settings.flagged, req.qid].filter(Boolean).join(',');
        if (req.op === 'unflag') db.settings.flagged = String(db.settings.flagged).split(',').filter((x) => x && x !== req.qid).join(',');
        if (req.op === 'setSchoolFocus') db.settings.schoolFocus = String(req.value || '');
        if (req.op === 'buildTick') { if (!/^[a-z0-9]{1,20}$/.test(String(req.id || ''))) return { ok: false, error: 'bad_id' }; const m = String(db.settings.buildsBuilt || '').split(',').filter((x) => x && x.split(':')[0] !== req.id); if (req.value !== 'off') m.push(req.id + ':' + new Date().toISOString().slice(0, 10)); db.settings.buildsBuilt = m.join(','); }
        if (req.op === 'setSchoolSpeak') db.settings.schoolSpeak = req.value === 'off' ? 'off' : 'on';
        if (req.op === 'schoolImport') { try { const j = JSON.parse(String(req.value || '')); if (!j.v || !j.mods) throw new Error('x'); db.settings.schoolImport = String(req.value); } catch (e) { return { ok: false, error: 'bad_file' }; } }
        if (req.op === 'schoolBegin') db.schoolUp = [];
        if (req.op === 'schoolPart') db.schoolUp[req.index] = req.data;
        if (req.op === 'schoolCommit') { const t = (db.schoolUp || []).join(''); try { const c = JSON.parse(t); db.school = t; db.settings.schoolVersion = c.version || ''; } catch (e) { return { ok: false, error: 'bad_json' }; } }
        return { ok: true };
      }
      case 'logout': delete db.tokens[req.token]; return { ok: true };
      default: return { ok: false, error: 'unknown_action' };
    }
  })();
  dset(db);
  return Promise.resolve(JSON.parse(JSON.stringify(out)));
}

function demoParent(db) {
  // Mirrors the server's parentData_ closely enough for the parent page.
  const mon = (d) => { const x = new Date(d + 'T00:00:00Z'); const w = x.getUTCDay(); x.setUTCDate(x.getUTCDate() + (w === 0 ? -6 : 1 - w)); return x.toISOString().slice(0, 10); };
  const today = new Date().toISOString().slice(0, 10);
  const wk = mon(today);
  const daily = db.sessions.filter((s) => s.type === 'daily' && s.completed && s.date >= wk);
  const games = {};
  for (const b of db.blocks) {
    const key = b.mode === 'check' ? 'check:' + b.game : b.game;
    const w = mon(b.date);
    games[key] = games[key] || {};
    const v = b.mode === 'check' ? b.maxLevel : b.endLevel;
    games[key][w] = Math.max(games[key][w] || 0, v);
  }
  const recent = {};
  for (const b of db.blocks) if (b.mode === 'train' || b.mode === 'free') { const a = recent[b.game] = recent[b.game] || []; a.push(b.endLevel); if (a.length > 8) a.shift(); }
  const topics = {};
  for (const a of db.answers) {
    if (a.mode === 'mock' || a.paper === 'SCH') continue;
    const t = topics[a.topic] = topics[a.topic] || { topic: a.topic, paper: a.paper, section: a.section, n: 0, right: 0 };
    t.n++; if (a.correct) t.right++;
  }
  const trend = { weeks: [], sessions: {}, minutes: {}, answers: {}, careless: {} };
  for (let i = 11; i >= 0; i--) { const d = new Date(wk + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 7 * i); trend.weeks.push(d.toISOString().slice(0, 10)); }
  for (const s of db.sessions) if (s.type === 'daily' && s.completed) { const w = mon(s.date); trend.sessions[w] = (trend.sessions[w] || 0) + 1; trend.minutes[w] = Math.round((trend.minutes[w] || 0) + (s.minutes || 0)); }
  for (const a of db.answers) {
    if (a.mode === 'mock' || a.paper === 'SCH') continue;
    const w = mon(a.date); const p = a.paper === 'NSO' ? 'NSO' : 'IMO';
    const e = trend.answers[w] = trend.answers[w] || { IMO: { n: 0, right: 0 }, NSO: { n: 0, right: 0 } };
    e[p].n++; if (a.correct) e[p].right++;
  }
  Object.assign(trend.careless, db.state.rewards?.careful?.week || {});
  const r = db.state.ratings || {};
  const topicList = Object.values(topics).map((t) => ({ ...t, accuracy: t.right / t.n, rating: r[t.topic] ? Math.round(r[t.topic].r) : null })).sort((a, b) => a.accuracy - b.accuracy);
  return {
    ok: true, profile: { name: 'Vedika', classLevel: 4 }, settings: db.settings,
    school: db.state.school || null,
    builds: db.state.builds || null,
    schoolWeeks: db.answers.filter((a) => a.paper === 'SCH').reduce((acc, a) => { const w = mon(a.date); const e = ((acc[w] = acc[w] || {})[a.section] = acc[w][a.section] || { n: 0, right: 0 }); e.n++; if (a.correct) e.right++; return acc; }, {}),
    thisWeek: { weekStart: wk, sessionsDone: daily.length, minutes: Math.round(daily.reduce((a, s) => a + s.minutes, 0)), streak: db.state.rewards?.streak || 0, petStage: db.state.rewards?.petStage || 0, stars: db.state.rewards?.stars || 0, careless: db.state.rewards?.careful?.week?.[wk] || 0 },
    trend, games, recent, topics: topicList, mistakeBoxSize: Object.keys(db.state.mistakes || {}).length,
    tests: db.sessions.filter((s) => s.type !== 'daily').map((s) => ({ date: s.date, type: s.type, score: s.score, maxScore: s.maxScore })),
    weekly: [], childLockedUntil: 0, flags: [],
  };
}
