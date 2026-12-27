// Entry point and simple navigation.
// Refuse to run inside another site's frame (GitHub Pages cannot send frame headers).
if (window.top !== window.self) { document.body.textContent = 'Open this site directly.'; throw new Error('framed'); }
import { app, normalise } from './state.js';
import { getToken, fetchState, queue, sync } from './api.js';
import { loginScreen, homeScreen, badgesScreen, shopScreen, choosePetScreen } from './screens.js';
import { runDaily, runMock, freePlay, closeStale, todayStatus, fixMistakes } from './session.js';
import { loadBank } from './olympiad/engine.js';
import { parentApp } from './parent.js';
import { h, clear, toast, normaliseSettings } from './util.js';
import { initHome, setHomeMode } from './homebtn.js';
import { learnHome, puzzlesScreen, chapterScreen } from './learn/learn.js';
import { runSchool, schoolNotes, fixSchool, schoolCheck } from './school/ui.js';
import { runBuild, buildsList } from './builds/ui.js';

const root = document.getElementById('app');

function adopt(r) {
  // Server state, unless this browser holds a newer unsent snapshot (decision D1).
  const local = queue().state;
  const server = r.state && r.state.meta ? r.state : null;
  app.state = normalise(local && (!server || local.meta.updatedAt > (server.meta.updatedAt || 0)) ? local : server || {});
  if (r.settings) app.settings = normaliseSettings(Object.assign(app.settings, r.settings));
  if (r.profile) app.profile = r.profile;
}

const nav = {
  login: () => { setHomeMode('hidden'); loginScreen(root, { onChild: (r) => { adopt(r); closeStale(); nav.home(); }, onParent: () => { setHomeMode('nav'); parentApp(root, nav.login); } }); },
  home: () => { window.scrollTo(0, 0); setHomeMode('hidden'); homeScreen(root, nav); },
  session: async () => {
    const st = todayStatus();
    if (!st.resumable && (st.sunday || st.late || st.doneToday)) { toast('No new session now.'); return nav.home(); }
    await loadBank();
    setHomeMode('activity');
    runDaily(root, nav.home);
  },
  mock: async (paper) => { await loadBank(); setHomeMode('activity'); runMock(root, paper, nav.home); },
  free: (id) => { setHomeMode('activity'); freePlay(root, id, nav.home); },
  mistakes: async () => { window.scrollTo(0, 0); await loadBank(); fixMistakes(root, nav.home); },
  learn: () => { window.scrollTo(0, 0); learnHome(root, nav); },
  school: () => { window.scrollTo(0, 0); setHomeMode('activity'); runSchool(root, nav.home); },
  schoolFix: () => { window.scrollTo(0, 0); setHomeMode('activity'); fixSchool(root, nav.home); },
  schoolNotes: () => { window.scrollTo(0, 0); setHomeMode('nav'); schoolNotes(root, nav.home); },
  schoolCheck: () => { window.scrollTo(0, 0); setHomeMode('activity'); schoolCheck(root, nav.home); },
  build: (id) => { window.scrollTo(0, 0); setHomeMode('nav'); runBuild(root, id, nav.home); },
  builds: () => { window.scrollTo(0, 0); setHomeMode('nav'); buildsList(root, nav); },
  chapter: (id) => { window.scrollTo(0, 0); chapterScreen(root, nav, id); },
  puzzles: () => { window.scrollTo(0, 0); puzzlesScreen(root, nav); },
  badges: () => { setHomeMode('nav'); badgesScreen(root, nav.home); },
  shop: () => { setHomeMode('nav'); shopScreen(root, nav.home); },
  choosePet: () => { window.scrollTo(0, 0); setHomeMode('nav'); choosePetScreen(root, nav.home); },
};

initHome(() => (app.state ? nav.home() : nav.login()));

async function boot() {
  if (location.hash === '#parent') { setHomeMode('nav'); return parentApp(root, () => { location.hash = ''; nav.login(); }); }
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

