// 2. Number Echo: digit span. Digits are spoken and shown one at a time;
// type them back in order, or backwards at higher levels.
import { h, sleep, R } from '../util.js';
import { SPAN_LEVELS, SPAN_MAX, spanText } from './spans.js';
import { verdict, readyButton } from './engine.js';
import { say, voiceOn } from '../speech.js';

export async function spanTrial(n, back, area, { rate = 1 } = {}) {
  const msg = h('div.game-msg', back ? 'Listen. Then type the numbers BACKWARDS.' : 'Listen and watch.');
  const show = h('div.echo-show', '');
  const typed = h('div.echo-typed', '');
  const pad = h('div.keypad');
  area.append(msg, show, typed, pad);
  await readyButton(area, 'Ready');
  const seq = [];
  while (seq.length < n) { const d = R.int(1, 9); if (d !== seq[seq.length - 1]) seq.push(d); }
  await sleep(300);
  for (const d of seq) {
    show.textContent = String(d);
    show.classList.add('pop');
    const t = performance.now();
    if (voiceOn()) await say(String(d), { rate: 1.1 * rate });
    const left = 900 / rate - (performance.now() - t);
    if (left > 0) await sleep(left);
    show.textContent = ''; show.classList.remove('pop');
    await sleep(220);
  }
  msg.textContent = back ? 'Type them backwards.' : 'Type them in order.';
  const want = back ? seq.slice().reverse() : seq;
  const got = [];
  const t0 = performance.now();
  await new Promise((res) => {
    const render = () => { typed.textContent = got.join(' ') || ' '; ok.disabled = got.length !== n; };
    for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9]) pad.appendChild(h('button.key', { type: 'button', onclick: () => { if (got.length < n) { got.push(d); render(); } } }, String(d)));
    pad.appendChild(h('button.key.key-del', { type: 'button', 'aria-label': 'delete', onclick: () => { got.pop(); render(); } }, '⌫'));
    const ok = h('button.key.key-ok', { type: 'button', onclick: () => res() }, 'OK');
    pad.appendChild(ok);
    render();
  });
  const correct = got.every((d, i) => d === want[i]) && got.length === want.length;
  if (!correct) show.textContent = want.join(' ');
  await verdict(area, correct, correct ? 500 : 1300);
  return { correct, rt: (performance.now() - t0) / n };
}

export default {
  id: 'numberecho', name: 'Number Echo', icon: '🔢', skill: 'Number memory (verbal working memory)',
  maxLevel: SPAN_MAX,
  intro: 'You will hear and see some numbers. Type them back. Later you type them backwards.',
  describe: spanText,
  async trial(level, area) {
    const { n, back } = SPAN_LEVELS[level];
    return spanTrial(n, back, area);
  },
};
