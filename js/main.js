// Entry point and simple navigation.
// Refuse to run inside another site's frame (GitHub Pages cannot send frame headers).
if (window.top !== window.self) { document.body.textContent = 'Open this site directly.'; throw new Error('framed'); }
import { app, normalise } from './state.js';
import { getToken, fetchState, queue, sync } from './api.js';
import { loginScreen, homeScreen, badgesScreen, shopScreen } from './screens.js';
import { runDaily, runMock, freePlay, closeStale, todayStatus } from './session.js';
import { loadBank } from './olympiad/engine.js';
import { parentApp } from './parent.js';
import { h, clear, toast } from './util.js';

const root = document.getElementById('app');

function adopt(r) {
  // Server state, unless this browser holds a newer unsent snapshot (decision D1).
  const local = queue().state;
  const server = r.state && r.state.meta ? r.state : null;
  app.state = normalise(local && (!server || local.meta.updatedAt > (server.meta.updatedAt || 0)) ? local : server || {});
  if (r.settings) app.settings = Object.assign(app.settings, r.settings);
  if (r.profile) app.profile = r.profile;
}

const nav = {
  login: () => loginScreen(root, { onChild: (r) => { adopt(r); closeStale(); nav.home(); }, onParent: () => parentApp(root, nav.login) }),
  home: () => { window.scrollTo(0, 0); homeScreen(root, nav); },
  session: async () => {
    const st = todayStatus();
    if (!st.resumable && (st.sunday || st.late || st.doneToday)) { toast('No new session now.'); return nav.home(); }
    await loadBank();
    runDaily(root, nav.home);
  },
  mock: async (paper) => { await loadBank(); runMock(root, paper, nav.home); },
  free: (id) => freePlay(root, id, nav.home),
  badges: () => badgesScreen(root, nav.home),
  shop: () => shopScreen(root, nav.home),
};

async function boot() {
  if (location.hash === '#parent') return parentApp(root, () => { location.hash = ''; nav.login(); });
  if (!getToken('child')) return nav.login();
  clear(root).appendChild(h('div.loading', 'Loading…'));
  try {
    const r = await fetchState();
    if (!r.ok) return nav.login();
    adopt(r);
    closeStale();
    sync();
    nav.home();
    loadBank();
  } catch (e) {
    nav.login();
  }
}

window.addEventListener('online', () => sync());
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
boot();
