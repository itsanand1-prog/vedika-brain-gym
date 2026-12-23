// 7. Stop-Go: inhibition. Tap for go signals; hold back for stop signals.
// Levels move from colour go/no-go to "Bird says" to a stop-signal task.
import { h, sleep, R } from '../util.js';
import { verdict, readyButton } from './engine.js';
import { say } from '../speech.js';

const LEVELS = [null,
  { type: 'color', win: 1500 }, { type: 'color', win: 1250 }, { type: 'color', win: 1000 },
  { type: 'simon', win: 2200 }, { type: 'simon', win: 1800 }, { type: 'simon', win: 1500 },
  { type: 'stop', win: 1200, ssd: 150 }, { type: 'stop', win: 1100, ssd: 250 }, { type: 'stop', win: 1100, ssd: 350 }, { type: 'stop', win: 1000, ssd: 420 },
];

// "Opposite": the bird calls a word; tap the opposite picture.
const OPP = [['day', '☀️', 'night', '🌙'], ['left', '⬅️', 'right', '➡️'], ['up', '⬆️', 'down', '⬇️'], ['hot', '🔥', 'cold', '❄️']];
async function opposite(level, area) {
  const pair = R.pick(level >= 7 ? OPP : OPP.slice(0, 2));
  const win = level >= 7 ? 1500 : 2000;
  const word = h('div.op-word', '');
  const btnA = h('button.btn.btn-lg.op-btn', { type: 'button', 'data-v': pair[0] }, pair[1]);
  const btnB = h('button.btn.btn-lg.op-btn', { type: 'button', 'data-v': pair[2] }, pair[3]);
  area.append(h('div.game-msg', `Opposite game! When the bird says "${pair[0]}", tap ${pair[3]}. When it says "${pair[2]}", tap ${pair[1]}.`), word, h('div.sw-row', btnA, btnB));
  say(`Opposite game. Tap the opposite of what the bird says.`);
  await readyButton(area, 'Ready');
  let right = 0;
  const rts = [];
  for (let i = 0; i < 10; i++) {
    const call = R() < 0.5 ? pair[0] : pair[2];
    const want = call === pair[0] ? pair[2] : pair[0];
    word.textContent = `🐦 "${call.toUpperCase()}"`; word.className = 'op-word';
    say(call, { rate: 1.2 });
    const t0 = performance.now();
    const v = await new Promise((res) => {
      const tm = setTimeout(() => res(null), win);
      const f = (e) => { clearTimeout(tm); btnA.removeEventListener('click', f); btnB.removeEventListener('click', f); res(e.currentTarget.dataset.v); };
      btnA.addEventListener('click', f); btnB.addEventListener('click', f);
    });
    const ok = v === want;
    if (ok) { right++; rts.push(performance.now() - t0); }
    word.classList.add(ok ? 'ok' : 'bad');
    await sleep(400);
  }
  word.textContent = `${right} / 10`; word.className = 'op-word';
  const correct = right >= 8;
  await verdict(area, correct, 900);
  return { correct, rt: rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0 };
}

let trialNo = 0;
export default {
  id: 'stopgo', name: 'Stop-Go', icon: '🚦', skill: 'Stopping yourself (inhibition)',
  maxLevel: LEVELS.length - 1,
  intro: 'Tap fast when the bird is green. Do not tap when it is red. Later, tap only when the bird says so, or play the Opposite game.',
  describe: (lv) => ({ color: 'Green = tap, red = wait', simon: 'Tap only when "Bird says"', stop: 'Tap, but stop if it turns red' }[LEVELS[lv].type]),
  async trial(level, area) {
    trialNo++;
    if (level >= 4 && trialNo % 3 === 0) return opposite(level, area);
    const L = LEVELS[level];
    const sig = h('div.sg-signal', '');
    const txt = h('div.sg-text', '');
    const tap = h('button.btn.btn-primary.btn-lg.sg-tap', { type: 'button' }, 'TAP');
    area.append(h('div.game-msg', ({ color: 'Green = tap, red = wait', simon: 'Tap only when "Bird says"', stop: 'Tap, but stop if it turns red' })[L.type]), sig, txt, tap);
    await readyButton(area, 'Ready');
    let goHit = 0, goN = 0, stopOk = 0, stopN = 0;
    const rts = [];
    for (let i = 0; i < 10; i++) {
      const isStop = R() < 0.3;
      sig.className = 'sg-signal'; txt.textContent = '';
      await sleep(R.int(500, 900));
      let pressedAt = null;
      const t0 = performance.now();
      const f = () => { if (pressedAt === null) pressedAt = performance.now(); };
      tap.addEventListener('click', f);
      if (L.type === 'color') sig.classList.add(isStop ? 'red' : 'green');
      else if (L.type === 'simon') {
        sig.classList.add('neutral');
        const line = isStop ? R.pick(['Tap!', 'Tap now!', 'Quick, tap!']) : R.pick(['Bird says: tap!', 'Bird says: tap now!']);
        txt.textContent = line; say(line, { rate: 1.2 });
      } else {
        sig.classList.add('green');
        if (isStop) setTimeout(() => { sig.classList.remove('green'); sig.classList.add('red'); }, L.ssd);
      }
      await sleep(L.win);
      tap.removeEventListener('click', f);
      const pressed = pressedAt !== null;
      if (isStop) { stopN++; if (!pressed) stopOk++; sig.classList.add(pressed ? 'oops' : 'good'); }
      else { goN++; if (pressed) { goHit++; rts.push(pressedAt - t0); } sig.classList.add(pressed ? 'good' : 'oops'); }
      await sleep(250);
    }
    sig.className = 'sg-signal'; txt.textContent = `Taps on time: ${goHit}/${goN}. Stopped: ${stopOk}/${stopN}.`;
    const correct = goN > 0 && goHit / goN >= 0.85 && (stopN === 0 || stopOk / stopN >= 0.66);
    await verdict(area, correct, 900);
    return { correct, rt: rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0 };
  },
};
