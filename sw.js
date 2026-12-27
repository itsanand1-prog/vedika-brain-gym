// Service worker: network first, cached copy when offline, so edited files go
// live at once and a session can still start on a weak connection.
// Requests to the data service (script.google.com) are never cached.
const CACHE = 'vbg-v19';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg',
  'fonts/baloo2-latin.woff2', 'js/pow.js',
  'js/main.js', 'js/homebtn.js', 'js/learn/learn.js', 'js/learn/chapters.js', 'js/learn/puzzles.js', 'js/config.js', 'js/util.js', 'js/api.js', 'js/state.js', 'js/speech.js', 'js/pet.js', 'js/shop.js', 'js/careful.js', 'js/chapterday.js', 'js/rewards.js', 'js/progress.js',
  'js/screens.js', 'js/session.js', 'js/parent.js', 'js/breaks.js',
  'js/games/index.js', 'js/games/engine.js', 'js/games/spans.js', 'js/games/skysteps.js', 'js/games/numberecho.js',
  'js/games/whichsecond.js', 'js/games/starcatcher.js', 'js/games/quickspot.js', 'js/games/switchtrail.js',
  'js/games/stopgo.js', 'js/games/clocklab.js', 'js/games/logicgrid.js', 'js/games/logicgrid-core.js', 'js/games/beaverlab.js', 'js/games/beaverlab-core.js', 'js/games/pairs.js', 'js/games/takeaway.js', 'js/games/sudoku.js', 'js/games/steplink.js', 'js/games/earspy.js', 'js/games/gardenorders.js', 'js/games/gardenorders-core.js',
  'js/olympiad/engine.js', 'js/olympiad/quiz.js', 'js/olympiad/templates.js', 'js/olympiad/figures.js', 'js/olympiad/topics.js',
  'js/school/engine.js', 'js/school/maths.js', 'js/school/figs.js', 'js/school/anim.js', 'js/school/content.js', 'js/school/player.js', 'js/school/ui.js', 'js/builds/data.js', 'js/builds/specs.js', 'js/builds/ui.js',
  'data/bank/index.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))),
  );
});
