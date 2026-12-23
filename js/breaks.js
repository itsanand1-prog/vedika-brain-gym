// Two fixed 1-minute breaks: Balloon Breathing and Move Like Me.
import { h, sleep, clear, R } from './util.js';
import { say } from './speech.js';

export async function balloonBreathing(root, seconds = 60) {
  clear(root);
  const balloon = h('div.balloon', h('div.balloon-knot'));
  const label = h('div.breath-label', 'Get ready');
  const left = h('div.breath-left', '');
  root.append(h('h2.title', 'Balloon Breathing'), h('p.lead', 'Breathe in slowly as the balloon grows. Breathe out slowly as it shrinks.'), h('div.breath-stage', balloon), label, left);
  const end = performance.now() + seconds * 1000;
  await say('Balloon breathing. Breathe in slowly as the balloon grows, and out as it shrinks.');
  while (performance.now() < end) {
    label.textContent = 'Breathe in…'; balloon.className = 'balloon grow'; say('Breathe in', { rate: 0.8 });
    await sleep(4000);
    label.textContent = 'Hold…'; await sleep(1500);
    label.textContent = 'Breathe out…'; balloon.className = 'balloon shrink'; say('And out', { rate: 0.8 });
    await sleep(5000);
    left.textContent = Math.max(0, Math.ceil((end - performance.now()) / 1000)) + ' seconds left';
  }
  label.textContent = 'Well done. You feel calm and ready.';
  balloon.className = 'balloon';
  await sleep(800);
}

const MOVES = [
  { name: 'Reach up slowly, like a tall tree', cls: 'mv-up' },
  { name: 'Lean slowly to one side, then the other', cls: 'mv-side' },
  { name: 'Turn your head slowly left, then right', cls: 'mv-head' },
  { name: 'Roll your shoulders slowly backwards', cls: 'mv-shoulder' },
  { name: 'Stand on one foot like a heron. Switch feet', cls: 'mv-heron' },
  { name: 'Wave your arms slowly like wings', cls: 'mv-wings' },
];

function stickSVG() {
  return `<svg viewBox="0 0 120 160" width="160" height="200" class="stick">
    <circle class="st-head" cx="60" cy="26" r="14" fill="#ffb703" stroke="#1b2440" stroke-width="4"/>
    <line class="st-body" x1="60" y1="40" x2="60" y2="98" stroke="#1b2440" stroke-width="5" stroke-linecap="round"/>
    <line class="st-armL" x1="60" y1="54" x2="30" y2="80" stroke="#0c8f8f" stroke-width="5" stroke-linecap="round"/>
    <line class="st-armR" x1="60" y1="54" x2="90" y2="80" stroke="#0c8f8f" stroke-width="5" stroke-linecap="round"/>
    <line class="st-legL" x1="60" y1="98" x2="42" y2="148" stroke="#3657c9" stroke-width="5" stroke-linecap="round"/>
    <line class="st-legR" x1="60" y1="98" x2="78" y2="148" stroke="#3657c9" stroke-width="5" stroke-linecap="round"/></svg>`;
}

export async function moveLikeMe(root, seconds = 60) {
  clear(root);
  const fig = h('div.move-fig', { html: stickSVG() });
  const label = h('div.breath-label', '');
  root.append(h('h2.title', 'Move Like Me'), h('p.lead', 'Copy the slow moves. Slow movement helps you notice your body.'), fig, label);
  const per = (seconds * 1000) / MOVES.length;
  for (const m of MOVES) {
    fig.className = 'move-fig ' + m.cls;
    label.textContent = m.name;
    say(m.name, { rate: 0.85 });
    await sleep(per);
  }
  fig.className = 'move-fig';
  label.textContent = 'Nice and slow. Ready for the next part!';
  await sleep(800);
}

/* Freeze pose: dance while the beat plays; when it stops, freeze in the pose shown. */
const POSES = [
  { name: 'Star', arms: [[30, 20], [90, 20]], legs: [[34, 150], [86, 150]] },
  { name: 'Tree', arms: [[52, 4], [68, 4]], legs: [[60, 150], [76, 118]] },
  { name: 'Aeroplane', arms: [[14, 56], [106, 56]], legs: [[50, 150], [70, 150]] },
  { name: 'Robot', arms: [[34, 54], [86, 54]], legs: [[46, 150], [74, 150]] },
  { name: 'Reach to one side', arms: [[100, 18], [92, 40]], legs: [[44, 150], [76, 150]] },
];
function poseSVG(p) {
  const [aL, aR] = p.arms, [lL, lR] = p.legs;
  return `<svg viewBox="0 0 120 160" width="160" height="200" class="stick">
    <circle cx="60" cy="26" r="14" fill="#ffb703" stroke="#1b2440" stroke-width="4"/>
    <line x1="60" y1="40" x2="60" y2="98" stroke="#1b2440" stroke-width="5" stroke-linecap="round"/>
    <line x1="60" y1="54" x2="${aL[0]}" y2="${aL[1]}" stroke="#0c8f8f" stroke-width="5" stroke-linecap="round"/>
    <line x1="60" y1="54" x2="${aR[0]}" y2="${aR[1]}" stroke="#0c8f8f" stroke-width="5" stroke-linecap="round"/>
    <line x1="60" y1="98" x2="${lL[0]}" y2="${lL[1]}" stroke="#3657c9" stroke-width="5" stroke-linecap="round"/>
    <line x1="60" y1="98" x2="${lR[0]}" y2="${lR[1]}" stroke="#3657c9" stroke-width="5" stroke-linecap="round"/></svg>`;
}
function beat(ms) {
  // a soft drum beat made in the browser; silent where Web Audio is missing
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    const ctx = new AC();
    for (let t = 0; t < ms / 1000; t += 0.5) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = t % 1 === 0 ? 180 : 260;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.15);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.16);
    }
    setTimeout(() => ctx.close && ctx.close(), ms + 400);
  } catch (e) { /* no sound */ }
}
export async function freezePose(root, seconds = 60) {
  clear(root);
  const fig = h('div.move-fig', '');
  const label = h('div.breath-label', '');
  root.append(h('h2.title', 'Freeze Pose'), h('p.lead', 'Dance while the beat plays. When it stops, freeze in the pose you see!'), fig, label);
  await say('Freeze pose. Dance while the beat plays. When it stops, freeze in the pose you see.');
  const end = performance.now() + seconds * 1000;
  let i = 0;
  const poses = R.shuffle(POSES);
  while (performance.now() < end - 4000) {
    const dance = R.int(4000, 7000);
    fig.innerHTML = ''; fig.className = 'move-fig dancing';
    label.textContent = '💃 Dance!';
    beat(dance);
    await sleep(dance);
    const p = poses[i++ % poses.length];
    fig.className = 'move-fig'; fig.innerHTML = poseSVG(p);
    label.textContent = `❄️ Freeze! ${p.name}`;
    say(`Freeze! ${p.name}`, { rate: 1.1 });
    await sleep(5000);
  }
  label.textContent = 'Great freezing! Ready for the next part.';
  await sleep(800);
}
