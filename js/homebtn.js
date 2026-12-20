// A Home button on every screen except home and login.
// During an activity (session, test, game) it asks first, saves what is done,
// and reloads so that nothing keeps running in the background.
import { h, sleep } from './util.js';
import { sync } from './api.js';

let btn = null;
let mode = 'hidden';
let goHome = () => {};

export function initHome(fn) {
  goHome = fn;
  btn = h('button.homefab', { type: 'button', 'aria-label': 'Home', title: 'Back to the main menu', onclick: onClick }, '🏠 Home');
  btn.hidden = true;
  document.body.appendChild(btn);
}

/** 'hidden' on home/login, 'nav' on plain screens, 'activity' while something is running. */
export function setHomeMode(m) {
  mode = m;
  if (btn) btn.hidden = m === 'hidden';
}

async function onClick() {
  if (mode === 'nav') { goHome(); return; }
  if (mode !== 'activity') return;
  const ok = window.confirm('Go back to the main menu? Finished parts are saved. The part you are in now will start again next time.');
  if (!ok) return;
  btn.disabled = true; btn.textContent = 'Saving…';
  await Promise.race([sync(), sleep(4000)]);
  location.reload();
}
