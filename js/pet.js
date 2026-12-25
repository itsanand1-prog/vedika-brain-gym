// Pets: the bird first, then a pet she chooses each time one is fully grown.
// Every pet grows through 8 stages at 0, 1, 3, 7, 14, 30, 60 and 100 of its own
// completed sessions (the count starts again for each new pet). It never shrinks.
// From the 4th stage on, growing also needs progress in all 5 areas (progress.js).
// A pet's stage is for show only: no game level or question depends on it.
import { ITEM } from './shop.js';

const AT = [0, 1, 3, 7, 14, 30, 60, 100];
const named = (names) => names.map((name, i) => ({ at: AT[i], name }));

export const PETS = {
  bird: { name: 'bird', title: 'Bird', stages: named(['Egg', 'Hatchling', 'Chick', 'Fledgling', 'Young bird', 'Songbird', 'Sky bird', 'Wise bird']) },
  puppy: { name: 'puppy', title: 'Puppy', blurb: 'Loyal and playful. Loves a game of catch.', stages: named(['Sleepy pup', 'Little pup', 'Playful pup', 'Young dog', 'Clever dog', 'Brave dog', 'Loyal dog', 'Wise dog']) },
  kitten: { name: 'kitten', title: 'Kitten', blurb: 'Curious and quick. Notices everything.', stages: named(['Sleepy kitten', 'Little kitten', 'Playful kitten', 'Young cat', 'Curious cat', 'Clever cat', 'Graceful cat', 'Wise cat']) },
  turtle: { name: 'turtle', title: 'Turtle', blurb: 'Calm and steady. Never gives up.', stages: named(['Turtle egg', 'Hatchling', 'Little turtle', 'Young turtle', 'Swimmer', 'Explorer', 'Big turtle', 'Wise turtle']) },
  elephant: { name: 'elephant', title: 'Baby elephant', blurb: 'Gentle and strong. Never forgets.', stages: named(['Sleepy calf', 'Little calf', 'Playful calf', 'Young elephant', 'Strong elephant', 'Gentle giant', 'Big elephant', 'Wise elephant']) },
};
export const NEXT_PETS = ['puppy', 'kitten', 'turtle', 'elephant'];
export const TOP_STAGE = AT.length - 1;

// The bird's stages, kept under the old name for older code.
export const STAGES = PETS.bird.stages;

export function stageFor(petSessionsDone) {
  let s = 0;
  AT.forEach((at, i) => { if (petSessionsDone >= at) s = i; });
  return s;
}
export function nextStageAt(petSessionsDone) {
  const n = AT.find((at) => at > petSessionsDone);
  return n === undefined ? null : n;
}
/** Completed sessions of the current pet. */
export function petSessions(r) {
  return Math.max(0, (r.sessionsDone || 0) - ((r.pet && r.pet.start) || 0));
}
export function petKind(r) { return (r.pet && r.pet.kind) || 'bird'; }
export function stageName(kind, stage) { return (PETS[kind] || PETS.bird).stages[stage].name; }

/* ------------------------------------------------------------- items --- */
const INK = '#1b2440';
const SW = `stroke="${INK}" stroke-width="3"`;

function hat(id, cx, top, s) {
  switch (id) {
    case 'hat-party': return `<polygon points="${cx - 14 * s},${top + 4} ${cx + 14 * s},${top + 4} ${cx},${top - 34 * s}" fill="#e5477d" ${SW}/><circle cx="${cx}" cy="${top - 34 * s}" r="${5 * s}" fill="#ffb703" stroke="${INK}" stroke-width="2"/>`;
    case 'hat-cap': return `<path d="M${cx - 20 * s},${top + 4} Q${cx},${top - 26 * s} ${cx + 20 * s},${top + 4} Z" fill="#3657c9" ${SW}/><rect x="${cx + 8 * s}" y="${top}" width="${24 * s}" height="${6 * s}" rx="3" fill="#3657c9" ${SW}/>`;
    case 'hat-flower': return [-16, -6, 4, 14].map((dx, i) => `<circle cx="${cx + dx * s}" cy="${top - 2}" r="${6 * s}" fill="${['#e5477d', '#ffb703', '#f0562b', '#3e9b3a'][i]}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'hat-crown': return `<polygon points="${cx - 18 * s},${top + 4} ${cx - 18 * s},${top - 16 * s} ${cx - 9 * s},${top - 6 * s} ${cx},${top - 22 * s} ${cx + 9 * s},${top - 6 * s} ${cx + 18 * s},${top - 16 * s} ${cx + 18 * s},${top + 4}" fill="#ffb703" ${SW}/>`;
    case 'hat-wizard': return `<polygon points="${cx - 20 * s},${top + 4} ${cx + 20 * s},${top + 4} ${cx + 4 * s},${top - 44 * s}" fill="#5b3fa8" ${SW}/><circle cx="${cx - 2 * s}" cy="${top - 14 * s}" r="${3 * s}" fill="#ffb703"/><circle cx="${cx + 7 * s}" cy="${top - 26 * s}" r="${2.5 * s}" fill="#ffb703"/>`;
    case 'hat-beanie': return `<path d="M${cx - 20 * s},${top + 4} Q${cx - 20 * s},${top - 24 * s} ${cx},${top - 24 * s} Q${cx + 20 * s},${top - 24 * s} ${cx + 20 * s},${top + 4} Z" fill="#0c8f8f" ${SW}/><rect x="${cx - 21 * s}" y="${top - 2 * s}" width="${42 * s}" height="${8 * s}" rx="3" fill="#ffb703" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${top - 27 * s}" r="${6 * s}" fill="#e5477d" stroke="${INK}" stroke-width="2"/>`;
    case 'hat-tophat': return `<rect x="${cx - 13 * s}" y="${top - 32 * s}" width="${26 * s}" height="${32 * s}" fill="#1b2440"/><rect x="${cx - 22 * s}" y="${top - 2}" width="${44 * s}" height="${6 * s}" rx="2" fill="#1b2440"/><rect x="${cx - 13 * s}" y="${top - 10 * s}" width="${26 * s}" height="${5 * s}" fill="#e5477d"/>`;
    case 'hat-chef': return `<rect x="${cx - 14 * s}" y="${top - 14 * s}" width="${28 * s}" height="${16 * s}" fill="#fff" ${SW}/><circle cx="${cx - 10 * s}" cy="${top - 20 * s}" r="${10 * s}" fill="#fff" ${SW}/><circle cx="${cx + 10 * s}" cy="${top - 20 * s}" r="${10 * s}" fill="#fff" ${SW}/><circle cx="${cx}" cy="${top - 26 * s}" r="${11 * s}" fill="#fff" ${SW}/>`;
    case 'hat-pirate': return `<path d="M${cx - 26 * s},${top + 2} Q${cx},${top - 30 * s} ${cx + 26 * s},${top + 2} Q${cx},${top - 6 * s} ${cx - 26 * s},${top + 2} Z" fill="#1b2440" ${SW}/><circle cx="${cx}" cy="${top - 10 * s}" r="${4 * s}" fill="#fff"/>`;
    case 'hat-sunhat': return `<ellipse cx="${cx}" cy="${top + 2}" rx="${32 * s}" ry="${7 * s}" fill="#e9c46a" ${SW}/><path d="M${cx - 15 * s},${top + 2} Q${cx},${top - 24 * s} ${cx + 15 * s},${top + 2} Z" fill="#e9c46a" ${SW}/><rect x="${cx - 15 * s}" y="${top - 6 * s}" width="${30 * s}" height="${5 * s}" fill="#e5477d"/>`;
    case 'hat-gradcap': return `<rect x="${cx - 12 * s}" y="${top - 10 * s}" width="${24 * s}" height="${12 * s}" fill="#1b2440"/><polygon points="${cx - 28 * s},${top - 12 * s} ${cx},${top - 22 * s} ${cx + 28 * s},${top - 12 * s} ${cx},${top - 2 * s}" fill="#1b2440"/><path d="M${cx + 20 * s},${top - 12 * s} v${16 * s}" stroke="#ffb703" stroke-width="3"/>`;
    case 'hat-bow': return `<polygon points="${cx},${top - 6 * s} ${cx - 22 * s},${top - 18 * s} ${cx - 22 * s},${top + 4 * s}" fill="#e5477d" ${SW}/><polygon points="${cx},${top - 6 * s} ${cx + 22 * s},${top - 18 * s} ${cx + 22 * s},${top + 4 * s}" fill="#e5477d" ${SW}/><circle cx="${cx}" cy="${top - 6 * s}" r="${5 * s}" fill="#ffb703" stroke="${INK}" stroke-width="2"/>`;
    case 'hat-tiara': return `<path d="M${cx - 20 * s},${top + 2} L${cx - 14 * s},${top - 10 * s} L${cx - 6 * s},${top - 2 * s} L${cx},${top - 18 * s} L${cx + 6 * s},${top - 2 * s} L${cx + 14 * s},${top - 10 * s} L${cx + 20 * s},${top + 2} Z" fill="#d9dde8" ${SW}/><circle cx="${cx}" cy="${top - 10 * s}" r="${3.5 * s}" fill="#e5477d"/>`;
    case 'hat-helmet': return `<path d="M${cx - 26 * s},${top + 8 * s} Q${cx - 26 * s},${top - 30 * s} ${cx},${top - 30 * s} Q${cx + 26 * s},${top - 30 * s} ${cx + 26 * s},${top + 8 * s}" fill="#bfe6e2" fill-opacity=".45" ${SW}/><rect x="${cx - 6 * s}" y="${top - 38 * s}" width="${12 * s}" height="${8 * s}" rx="2" fill="#f0562b" stroke="${INK}" stroke-width="2"/>`;
    default: return '';
  }
}

function glasses(id, eyes, r) {
  if (!id || !eyes.length) return '';
  const lens = (x, y) => {
    switch (id) {
      case 'glasses-round': return `<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="none" ${SW}/>`;
      case 'glasses-square': return `<rect x="${x - r * 1.7}" y="${y - r * 1.4}" width="${r * 3.4}" height="${r * 2.8}" rx="2" fill="none" ${SW}/>`;
      case 'glasses-sun': return `<circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="#1b2440" fill-opacity=".85" ${SW}/>`;
      case 'glasses-goggles': return `<circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="#bfe6e2" fill-opacity=".55" stroke="#0c8f8f" stroke-width="4"/>`;
      case 'glasses-heart': { const k = r * 1.6; return `<path d="M${x},${y + k} L${x - k * 1.2},${y - k * 0.1} A${k * 0.6},${k * 0.6} 0 0 1 ${x},${y - k * 0.6} A${k * 0.6},${k * 0.6} 0 0 1 ${x + k * 1.2},${y - k * 0.1} Z" fill="#e5477d" fill-opacity=".55" stroke="${INK}" stroke-width="2.5"/>`; }
      case 'glasses-star': { const k = r * 2; const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const q = i % 2 ? k * 0.5 : k; pts.push(`${x + q * Math.cos(a)},${y + q * Math.sin(a)}`); } return `<polygon points="${pts.join(' ')}" fill="#ffb703" fill-opacity=".6" stroke="${INK}" stroke-width="2.5"/>`; }
      default: return '';
    }
  };
  const bridge = eyes.length === 2 ? `<line x1="${eyes[0][0] + r * 1.6}" y1="${eyes[0][1]}" x2="${eyes[1][0] - r * 1.6}" y2="${eyes[1][1]}" stroke="${INK}" stroke-width="3"/>` : '';
  return eyes.map(([x, y]) => lens(x, y)).join('') + bridge;
}

function homeDeco(id) {
  switch (id) {
    case 'nest-flowers': return [40, 75, 125, 160].map((x, i) => `<circle cx="${x}" cy="182" r="7" fill="${['#e5477d', '#ffb703', '#f0562b', '#3657c9'][i]}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'nest-bunting': return `<path d="M10,22 Q100,52 190,22" fill="none" stroke="${INK}" stroke-width="2"/>` + [30, 60, 90, 120, 150].map((x, i) => `<polygon points="${x},${26 + (i === 2 ? 8 : 4)} ${x + 16},${26 + (i === 2 ? 8 : 4)} ${x + 8},${44 + (i === 2 ? 8 : 4)}" fill="${['#f0562b', '#ffb703', '#0c8f8f', '#e5477d', '#3657c9'][i]}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'nest-lantern': return `<line x1="170" y1="0" x2="170" y2="30" stroke="${INK}" stroke-width="2"/><rect x="158" y="30" width="24" height="32" rx="8" fill="#f0562b" ${SW}/><rect x="164" y="38" width="12" height="16" rx="4" fill="#ffb703"/>`;
    case 'nest-stars': return [[25, 30], [60, 15], [150, 20], [180, 50], [15, 70]].map(([x, y]) => `<polygon points="${x},${y - 7} ${x + 2},${y - 2} ${x + 7},${y - 2} ${x + 3},${y + 2} ${x + 5},${y + 7} ${x},${y + 4} ${x - 5},${y + 7} ${x - 3},${y + 2} ${x - 7},${y - 2} ${x - 2},${y - 2}" fill="#ffb703" stroke="${INK}" stroke-width="1.5"/>`).join('');
    case 'home-balloons': return [[160, 40, '#e5477d'], [178, 55, '#ffb703'], [148, 62, '#3657c9']].map(([x, y, c]) => `<path d="M${x},${y + 14} Q${x - 4},${y + 40} 168,120" fill="none" stroke="${INK}" stroke-width="1.5"/><ellipse cx="${x}" cy="${y}" rx="11" ry="14" fill="${c}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'home-plant': return `<path d="M170,150 q-10,-30 -2,-44 M170,150 q12,-26 4,-40 M170,150 q-20,-18 -18,-30" fill="none" stroke="#3e9b3a" stroke-width="5" stroke-linecap="round"/><path d="M156,148 h28 l-4,24 h-20 Z" fill="#b8743a" stroke="${INK}" stroke-width="2.5"/>`;
    case 'home-kite': return `<polygon points="40,14 56,34 40,62 24,34" fill="#f0562b" stroke="${INK}" stroke-width="2"/><line x1="24" y1="34" x2="56" y2="34" stroke="${INK}" stroke-width="1.5"/><path d="M40,62 q8,12 -2,22 q-8,10 4,20" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    case 'home-pinwheel': return `<line x1="172" y1="96" x2="172" y2="170" stroke="${INK}" stroke-width="3"/>` + ['#e5477d', '#ffb703', '#0c8f8f', '#3657c9'].map((c, i) => `<polygon points="172,96 ${172 + 18 * Math.cos(i * Math.PI / 2)},${96 + 18 * Math.sin(i * Math.PI / 2)} ${172 + 18 * Math.cos(i * Math.PI / 2 + 0.9)},${96 + 18 * Math.sin(i * Math.PI / 2 + 0.9)}" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`).join('');
    case 'home-fairylights': return `<path d="M5,15 Q50,40 100,20 Q150,0 195,25" fill="none" stroke="${INK}" stroke-width="1.5"/>` + [[20, 23], [45, 30], [70, 29], [100, 20], [125, 12], [150, 10], [175, 17]].map(([x, y], i) => `<circle cx="${x}" cy="${y + 5}" r="4.5" fill="${['#ffb703', '#e5477d', '#0c8f8f', '#f0562b'][i % 4]}"/>`).join('');
    case 'home-mushrooms': return `<rect x="22" y="160" width="8" height="16" fill="#fffdf6" stroke="${INK}" stroke-width="2"/><path d="M14,162 Q26,140 38,162 Z" fill="#f0562b" stroke="${INK}" stroke-width="2"/><rect x="40" y="166" width="6" height="11" fill="#fffdf6" stroke="${INK}" stroke-width="2"/><path d="M34,168 Q43,152 52,168 Z" fill="#e5477d" stroke="${INK}" stroke-width="2"/>`;
    case 'home-fence': return [10, 28, 172, 190].map((x) => `<path d="M${x - 6},186 v-26 l6,-8 l6,8 v26 Z" fill="#fffdf6" stroke="${INK}" stroke-width="2"/>`).join('') + `<line x1="2" y1="168" x2="36" y2="168" stroke="${INK}" stroke-width="2"/><line x1="164" y1="168" x2="198" y2="168" stroke="${INK}" stroke-width="2"/>`;
    case 'home-flag': return `<line x1="30" y1="60" x2="30" y2="172" stroke="${INK}" stroke-width="3"/><path d="M30,62 h34 l-8,12 l8,12 h-34 Z" fill="#0c8f8f" stroke="${INK}" stroke-width="2"/>`;
    default: return '';
  }
}

function background(id) {
  const frame = (fill, extra = '') => `<rect x="0" y="0" width="200" height="200" rx="18" fill="${fill}"/>${extra}`;
  switch (id) {
    case 'bg-sunrise': return frame('#ffe1c2', `<rect x="0" y="110" width="200" height="90" rx="18" fill="#ffc7a1"/><circle cx="150" cy="110" r="26" fill="#ffb703"/>`);
    case 'bg-night': return frame('#22305e', `<circle cx="160" cy="40" r="16" fill="#fff6d5"/><circle cx="167" cy="36" r="14" fill="#22305e"/>` + [[30, 30], [70, 55], [110, 22], [40, 90], [130, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join(''));
    case 'bg-rainbow': return frame('#e6f4ff', ['#f0562b', '#ffb703', '#3e9b3a', '#3657c9', '#5b3fa8'].map((c, i) => `<path d="M${10 + i * 8},150 A${90 - i * 8},${90 - i * 8} 0 0 1 ${190 - i * 8},150" fill="none" stroke="${c}" stroke-width="8"/>`).join(''));
    case 'bg-beach': return frame('#bfe6ff', `<rect x="0" y="100" width="200" height="40" fill="#3aa0d8"/><rect x="0" y="140" width="200" height="60" rx="18" fill="#f4dca4"/><circle cx="40" cy="40" r="16" fill="#ffd34d"/>`);
    case 'bg-forest': return frame('#dff2d8', [20, 55, 150, 185].map((x) => `<polygon points="${x},40 ${x - 22},120 ${x + 22},120" fill="#3e9b3a"/><rect x="${x - 4}" y="120" width="8" height="20" fill="#7a4a1f"/>`).join(''));
    case 'bg-snow': return frame('#e3f0ff', [[20, 30], [60, 70], [100, 20], [150, 50], [180, 100], [30, 120], [170, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join('') + `<rect x="0" y="160" width="200" height="40" rx="18" fill="#fff"/>`);
    case 'bg-desert': return frame('#ffeac2', `<path d="M0,150 Q60,120 120,150 T200,140 V200 H0 Z" fill="#e9b872"/><circle cx="160" cy="40" r="18" fill="#ffb703"/><path d="M30,150 v-40 m0,14 h-10 v-12 m10,22 h10 v-16" stroke="#3e9b3a" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    case 'bg-underwater': return frame('#8fd3e8', `<path d="M10,200 q10,-40 0,-70 M190,200 q-12,-50 2,-80" stroke="#3e9b3a" stroke-width="6" fill="none"/>` + [[40, 40, 6], [55, 70, 4], [160, 30, 5], [150, 60, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="2"/>`).join(''));
    case 'bg-space': return frame('#141a33', `<circle cx="40" cy="45" r="18" fill="#e9734b"/><ellipse cx="40" cy="45" rx="30" ry="6" fill="none" stroke="#ffd34d" stroke-width="3"/>` + [[120, 20], [170, 60], [90, 80], [180, 120], [20, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join(''));
    case 'bg-hills': return frame('#dff3ff', `<ellipse cx="50" cy="190" rx="110" ry="60" fill="#8fcf6a"/><ellipse cx="170" cy="195" rx="100" ry="50" fill="#6ab04c"/>`);
    case 'bg-garden': return frame('#eaf7e1', [15, 45, 75, 125, 155, 185].map((x, i) => `<line x1="${x}" y1="200" x2="${x}" y2="150" stroke="#3e9b3a" stroke-width="3"/><circle cx="${x}" cy="146" r="8" fill="${['#e5477d', '#ffb703', '#f0562b'][i % 3]}"/>`).join(''));
    case 'bg-clouds': return frame('#cfe9ff', [[40, 40], [140, 30], [100, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="12" fill="#fff"/><ellipse cx="${x + 14}" cy="${y - 8}" rx="16" ry="12" fill="#fff"/>`).join(''));
    default: return '';
  }
}

function toy(id) {
  switch (id) {
    case 'toy-seedbell': return `<line x1="34" y1="96" x2="34" y2="112" stroke="${INK}" stroke-width="2"/><path d="M20,140 Q20,112 34,112 Q48,112 48,140 Z" fill="#e9c46a" stroke="${INK}" stroke-width="2.5"/>` + [[28, 126], [38, 130], [32, 136], [40, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#7a4a1f"/>`).join('');
    case 'toy-mirror': return `<rect x="30" y="118" width="6" height="44" fill="#b8743a" stroke="${INK}" stroke-width="2"/><ellipse cx="33" cy="112" rx="14" ry="18" fill="#bfe6e2" stroke="${INK}" stroke-width="2.5"/>`;
    case 'toy-feather': return `<path d="M24,170 Q30,130 52,118 Q48,150 24,170 Z" fill="#e5477d" stroke="${INK}" stroke-width="2"/><path d="M24,170 L46,126" stroke="${INK}" stroke-width="1.5"/>`;
    case 'toy-bone': return `<rect x="20" y="164" width="34" height="8" rx="4" fill="#fffdf6" stroke="${INK}" stroke-width="2"/>` + [[20, 164], [20, 172], [54, 164], [54, 172]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fffdf6" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'toy-ball': return `<circle cx="36" cy="164" r="12" fill="#f0562b" stroke="${INK}" stroke-width="2.5"/><path d="M26,158 Q36,166 46,158" fill="none" stroke="#fff" stroke-width="2.5"/>`;
    case 'toy-rope': return `<path d="M18,168 Q36,150 54,168" fill="none" stroke="#e9c46a" stroke-width="7" stroke-linecap="round"/><circle cx="18" cy="168" r="5" fill="#f0562b"/><circle cx="54" cy="168" r="5" fill="#3657c9"/>`;
    case 'toy-yarn': return `<circle cx="34" cy="164" r="13" fill="#e5477d" stroke="${INK}" stroke-width="2.5"/><path d="M24,158 Q34,170 44,156 M26,168 Q36,160 44,170" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M46,170 q10,6 18,0" fill="none" stroke="#e5477d" stroke-width="2"/>`;
    case 'toy-mouse': return `<ellipse cx="36" cy="168" rx="14" ry="9" fill="#9aa3b5" stroke="${INK}" stroke-width="2"/><circle cx="26" cy="160" r="5" fill="#9aa3b5" stroke="${INK}" stroke-width="2"/><path d="M50,170 q10,4 12,-6" fill="none" stroke="${INK}" stroke-width="2"/>`;
    case 'toy-fish': return `<ellipse cx="34" cy="166" rx="14" ry="8" fill="#3aa0d8" stroke="${INK}" stroke-width="2"/><polygon points="48,166 58,158 58,174" fill="#3aa0d8" stroke="${INK}" stroke-width="2"/><circle cx="26" cy="164" r="2" fill="${INK}"/>`;
    case 'toy-lettuce': return `<path d="M20,172 Q18,148 36,146 Q54,148 52,172 Z" fill="#8fcf6a" stroke="${INK}" stroke-width="2"/><path d="M36,172 V150" stroke="#3e9b3a" stroke-width="2"/>`;
    case 'toy-pebbles': return `<ellipse cx="36" cy="172" rx="16" ry="6" fill="#9aa3b5" stroke="${INK}" stroke-width="2"/><ellipse cx="36" cy="162" rx="12" ry="5" fill="#b7bfcf" stroke="${INK}" stroke-width="2"/><ellipse cx="36" cy="153" rx="8" ry="4" fill="#d9dde8" stroke="${INK}" stroke-width="2"/>`;
    case 'toy-boat': return `<path d="M18,162 h36 l-6,12 h-24 Z" fill="#f0562b" stroke="${INK}" stroke-width="2"/><line x1="36" y1="162" x2="36" y2="136" stroke="${INK}" stroke-width="2"/><polygon points="36,138 52,156 36,156" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    case 'toy-bucket': return `<path d="M22,150 h28 l-4,26 h-20 Z" fill="#3aa0d8" stroke="${INK}" stroke-width="2.5"/><path d="M22,150 Q36,132 50,150" fill="none" stroke="${INK}" stroke-width="2"/>`;
    case 'toy-peanuts': return `<path d="M20,176 v-22 l8,-6 h16 l8,6 v22 Z" fill="#e9c46a" stroke="${INK}" stroke-width="2"/><ellipse cx="36" cy="164" rx="6" ry="4" fill="#b8743a"/>`;
    case 'toy-drum': return `<rect x="18" y="152" width="36" height="22" fill="#e5477d" stroke="${INK}" stroke-width="2.5"/><ellipse cx="36" cy="152" rx="18" ry="5" fill="#fffdf6" stroke="${INK}" stroke-width="2.5"/><path d="M18,160 l12,10 l12,-10 l12,10" fill="none" stroke="#ffb703" stroke-width="2"/>`;
    default: return '';
  }
}

/* ----------------------------------------------------------- animals --- */
const SCALE = [0.55, 0.62, 0.72, 0.82, 0.9, 1, 1.06, 1.12];
const sparkle = '<circle cx="40" cy="70" r="4" fill="#ffb703"/><circle cx="168" cy="92" r="3" fill="#ffb703"/><circle cx="150" cy="40" r="5" fill="#ffb703"/>';
const zzz = '<text x="128" y="96" font-size="16" font-weight="700" fill="#3657c9">z</text><text x="140" y="82" font-size="12" font-weight="700" fill="#3657c9">z</text>';

function eyesSVG(eyes, r, sleeping) {
  return eyes.map(([x, y]) => (sleeping
    ? `<path d="M${x - r},${y} q${r},${r} ${r * 2},0" fill="none" stroke="${INK}" stroke-width="2.5"/>`
    : `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`)).join('');
}

function bird(stage, talking) {
  const base = `<ellipse cx="100" cy="172" rx="78" ry="20" fill="#b8743a" ${SW}/><path d="M30,166 L70,176 M60,162 L105,178 M95,164 L140,176 M130,162 L168,172" stroke="#7a4a1f" stroke-width="3" stroke-linecap="round"/>`;
  if (stage === 0) {
    return { base, body: `<ellipse cx="100" cy="118" rx="38" ry="48" fill="#fffdf6" ${SW}/><circle cx="86" cy="100" r="6" fill="#bfe6e2"/><circle cx="112" cy="128" r="8" fill="#bfe6e2"/><circle cx="104" cy="92" r="4" fill="#ffb703"/>`, hat: null, eyes: [], eyeR: 0 };
  }
  const s = [0, 0.62, 0.72, 0.82, 0.9, 1, 1.06, 1.12][stage];
  const cy = 120 - (s - 0.6) * 30;
  const rx = 46 * s, ry = 50 * s;
  const headY = cy - ry * 0.55;
  const p = [];
  if (stage >= 3) { const tl = stage >= 6 ? 46 : 28; p.push(`<path d="M${100 - rx * 0.7},${cy + 10} L${100 - rx - tl},${cy + 30} L${100 - rx - tl + 10},${cy + 42} Z" fill="#3657c9" ${SW}/>`); }
  p.push(`<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0c8f8f" ${SW}/>`);
  p.push(`<ellipse cx="104" cy="${cy + ry * 0.25}" rx="${rx * 0.6}" ry="${ry * 0.55}" fill="#ffb703"/>`);
  if (stage === 1) p.push(`<path d="M${100 - rx},${cy + ry * 0.45} l12,-12 l10,10 l12,-12 l10,10 l12,-12 l10,10 l12,-12 l${rx * 2 - 84},12 L${100 + rx},${cy + ry} L${100 - rx},${cy + ry} Z" fill="#fffdf6" ${SW}/>`);
  if (stage >= 2) p.push(`<path d="M${100 - rx * 0.2},${cy - 4} q${-rx * 0.9},${ry * 0.3} ${-rx * 0.5},${ry * 0.75} q${rx * 0.5},${-ry * 0.05} ${rx * 0.5},${-ry * 0.75}" fill="#086d6d" ${SW}/>`);
  if (stage >= 5) p.push(`<path d="M92,${headY - ry * 0.35} q-6,-22 8,-26 q-2,12 6,16 q4,-14 16,-12 q-10,8 -10,24 Z" fill="#f0562b" ${SW}/>`);
  const ex = 112 + rx * 0.1;
  p.push(`<circle cx="${ex}" cy="${headY}" r="${7 * s + 2}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${114 + rx * 0.1}" cy="${headY + 1}" r="${3.5 * s + 1}" fill="${INK}"/>`);
  p.push(`<circle cx="${122 + rx * 0.25}" cy="${headY + 14 * s}" r="${6 * s}" fill="#e5477d" opacity=".45"/>`);
  const bx = 100 + rx * 0.82, by = headY + 6 * s;
  p.push(`<g class="${talking ? 'beak-talk' : ''}" transform-origin="${bx} ${by}"><polygon points="${bx},${by - 8 * s} ${bx + 22 * s},${by + 2} ${bx},${by + 10 * s}" fill="#f0562b" ${SW} stroke-linejoin="round"/></g>`);
  if (stage >= 2) p.push(`<path d="M90,${cy + ry - 2} v12 m-6,0 h12 M112,${cy + ry - 2} v12 m-6,0 h12" stroke="#f0562b" stroke-width="4" stroke-linecap="round"/>`);
  if (stage >= 7) p.push(sparkle);
  return { base, body: p.join(''), hat: { x: 104, top: headY - ry * 0.45, s }, eyes: [[ex, headY]], eyeR: 5 * s + 1.5 };
}

/** Puppy, kitten and elephant share one front-facing, sitting shape. */
function mammal(kind, stage, talking) {
  const s = SCALE[stage];
  const sleeping = stage === 0;
  const C = {
    puppy: { fur: '#c98a4b', light: '#f3d7b0', dark: '#7a4a1f', base: '#d1495b', baseLight: '#e98a96' },
    kitten: { fur: '#f2a65a', light: '#fde3c6', dark: '#d9822b', base: '#7b5ea7', baseLight: '#a993cc' },
    elephant: { fur: '#9aa3b5', light: '#d9dde8', dark: '#6f788c', base: '#6aa84f', baseLight: '#8fcf6a' },
  }[kind];
  const base = kind === 'elephant'
    ? `<ellipse cx="100" cy="174" rx="80" ry="18" fill="${C.base}" ${SW}/><path d="M34,170 l4,-10 l4,10 M150,172 l4,-10 l4,10 M90,178 l4,-9 l4,9" stroke="#3e7a2e" stroke-width="3" fill="none"/>`
    : `<ellipse cx="100" cy="172" rx="78" ry="20" fill="${C.base}" ${SW}/><ellipse cx="100" cy="168" rx="60" ry="12" fill="${C.baseLight}"/>`;
  const ground = 168;
  const bry = 36 * s, brx = 40 * s;
  const bcy = ground - bry;
  const hr = (kind === 'elephant' ? 34 : 31) * s;
  const hcy = bcy - bry * 0.75 - hr * 0.55;
  const p = [];
  // tail
  if (kind === 'puppy' && stage >= 1) p.push(`<path d="M${100 + brx * 0.8},${bcy + bry * 0.3} q${24 * s},${-6 * s} ${26 * s},${-30 * s}" fill="none" stroke="${C.fur}" stroke-width="${8 * s}" stroke-linecap="round"/>`);
  if (kind === 'kitten' && stage >= 1) p.push(`<path d="M${100 + brx * 0.8},${bcy + bry * 0.6} q${36 * s},${0} ${30 * s},${-40 * s} q${-2 * s},${-10 * s} ${-10 * s},${-6 * s}" fill="none" stroke="${C.fur}" stroke-width="${7 * s}" stroke-linecap="round"/>`);
  // elephant ears go behind the head
  if (kind === 'elephant') for (const d of [-1, 1]) p.push(`<ellipse cx="${100 + d * hr * 1.05}" cy="${hcy + 2 * s}" rx="${hr * 0.75}" ry="${hr * 0.85}" fill="${C.fur}" ${SW}/><ellipse cx="${100 + d * hr * 1.1}" cy="${hcy + 4 * s}" rx="${hr * 0.45}" ry="${hr * 0.55}" fill="#e5a3b5"/>`);
  // body, belly, front paws
  p.push(`<ellipse cx="100" cy="${bcy}" rx="${brx}" ry="${bry}" fill="${C.fur}" ${SW}/>`);
  p.push(`<ellipse cx="100" cy="${bcy + bry * 0.2}" rx="${brx * 0.55}" ry="${bry * 0.6}" fill="${C.light}"/>`);
  if (kind === 'elephant') for (const d of [-1, 1]) p.push(`<rect x="${100 + d * 16 * s - 9 * s}" y="${ground - 22 * s}" width="${18 * s}" height="${22 * s}" rx="${6 * s}" fill="${C.fur}" ${SW}/>`);
  else for (const d of [-1, 1]) p.push(`<ellipse cx="${100 + d * 15 * s}" cy="${ground - 3}" rx="${11 * s}" ry="${6 * s}" fill="${C.fur}" ${SW}/>`);
  if (kind === 'kitten' && stage >= 3) for (const k of [-1, 0, 1]) p.push(`<path d="M${100 + k * 12 * s - 6 * s},${bcy - bry * 0.55} q${6 * s},${6 * s} ${12 * s},0" fill="none" stroke="${C.dark}" stroke-width="3"/>`);
  // puppy ears
  if (kind === 'puppy') for (const d of [-1, 1]) p.push(`<ellipse cx="${100 + d * hr * 0.92}" cy="${hcy + 4 * s}" rx="${10 * s}" ry="${22 * s}" fill="${C.dark}" ${SW} transform="rotate(${d * 18} ${100 + d * hr * 0.92} ${hcy + 4 * s})"/>`);
  // kitten ears
  if (kind === 'kitten') for (const d of [-1, 1]) p.push(`<polygon points="${100 + d * hr * 0.9},${hcy - hr * 0.2} ${100 + d * hr * 0.75},${hcy - hr * 1.25} ${100 + d * hr * 0.2},${hcy - hr * 0.8}" fill="${C.fur}" ${SW} stroke-linejoin="round"/><polygon points="${100 + d * hr * 0.75},${hcy - hr * 0.4} ${100 + d * hr * 0.7},${hcy - hr * 1.0} ${100 + d * hr * 0.35},${hcy - hr * 0.75}" fill="#e5a3b5"/>`);
  // head
  p.push(`<circle cx="100" cy="${hcy}" r="${hr}" fill="${C.fur}" ${SW}/>`);
  if (kind === 'puppy' && stage >= 3) p.push(`<ellipse cx="${100 - 12 * s}" cy="${hcy - 6 * s}" rx="${10 * s}" ry="${9 * s}" fill="${C.dark}" opacity=".55"/>`);
  if (kind === 'kitten' && stage >= 3) p.push(`<path d="M${100 - 8 * s},${hcy - hr * 0.9} l${4 * s},${10 * s} M100,${hcy - hr} v${11 * s} M${100 + 8 * s},${hcy - hr * 0.9} l${-4 * s},${10 * s}" stroke="${C.dark}" stroke-width="3"/>`);
  const eyes = [[100 - 12 * s, hcy - 5 * s], [100 + 12 * s, hcy - 5 * s]];
  const er = 4.2 * s + 1;
  p.push(eyesSVG(eyes, er, sleeping));
  // cheeks
  for (const d of [-1, 1]) p.push(`<circle cx="${100 + d * 20 * s}" cy="${hcy + 9 * s}" r="${5 * s}" fill="#e5477d" opacity=".35"/>`);
  if (kind === 'puppy') {
    p.push(`<ellipse cx="100" cy="${hcy + 12 * s}" rx="${15 * s}" ry="${10 * s}" fill="${C.light}"/><ellipse cx="100" cy="${hcy + 7 * s}" rx="${5.5 * s}" ry="${4 * s}" fill="${INK}"/>`);
    p.push(`<path d="M${100 - 6 * s},${hcy + 15 * s} q${6 * s},${5 * s} ${6 * s},${-2 * s} q0,${7 * s} ${6 * s},${2 * s}" fill="none" stroke="${INK}" stroke-width="2"/>`);
    if (stage >= 2 && !sleeping) p.push(`<ellipse cx="${100 + 2 * s}" cy="${hcy + 21 * s}" rx="${4 * s}" ry="${5 * s}" fill="#e5477d" class="${talking ? 'beak-talk' : ''}"/>`);
  }
  if (kind === 'kitten') {
    p.push(`<polygon points="${100 - 4 * s},${hcy + 6 * s} ${100 + 4 * s},${hcy + 6 * s} 100,${hcy + 11 * s}" fill="#e5477d"/>`);
    p.push(`<path d="M${100 - 6 * s},${hcy + 14 * s} q${3 * s},${4 * s} ${6 * s},${-2 * s} q${3 * s},${6 * s} ${6 * s},${2 * s}" fill="none" stroke="${INK}" stroke-width="2"/>`);
    for (const d of [-1, 1]) p.push(`<path d="M${100 + d * 10 * s},${hcy + 9 * s} l${d * 22 * s},${-4 * s} M${100 + d * 10 * s},${hcy + 12 * s} l${d * 22 * s},${3 * s}" stroke="${INK}" stroke-width="1.5"/>`);
  }
  if (kind === 'elephant') {
    const trunk = `M100,${hcy + 6 * s} q${-4 * s},${24 * s} ${2 * s},${34 * s} q${6 * s},${8 * s} ${14 * s},${2 * s}`;
    p.push(`<path d="${trunk}" fill="none" stroke="${INK}" stroke-width="${13 * s + 5}" stroke-linecap="round"/><path d="${trunk}" fill="none" stroke="${C.fur}" stroke-width="${13 * s}" stroke-linecap="round"/>`);
    for (const k of [1, 2, 3]) p.push(`<path d="M${100 - 5 * s},${hcy + (10 + k * 8) * s} q${5 * s},${2 * s} ${10 * s},0" fill="none" stroke="${C.dark}" stroke-width="1.5"/>`);
    if (stage >= 5) for (const d of [-1, 1]) p.push(`<path d="M${100 + d * 9 * s},${hcy + 18 * s} q${d * 4 * s},${10 * s} ${d * 12 * s},${10 * s}" fill="none" stroke="#fffdf6" stroke-width="${4 * s}" stroke-linecap="round"/>`);
  }
  // collar from the 5th stage, with a tag or bell from the 6th
  if (kind !== 'elephant' && stage >= 4) {
    const cy = hcy + hr + 1 * s;
    p.push(`<rect x="${100 - 18 * s}" y="${cy - 3 * s}" width="${36 * s}" height="${7 * s}" rx="${3 * s}" fill="${kind === 'puppy' ? '#f0562b' : '#3657c9'}" stroke="${INK}" stroke-width="2"/>`);
    if (stage >= 5) p.push(`<circle cx="100" cy="${cy + 8 * s}" r="${5 * s}" fill="#ffb703" stroke="${INK}" stroke-width="2"/>`);
  }
  if (sleeping) p.push(zzz);
  if (stage >= 7) p.push(sparkle);
  return { base, body: p.join(''), hat: { x: 100, top: hcy - hr * (kind === 'kitten' ? 0.82 : 0.9), s }, eyes: sleeping ? [] : eyes, eyeR: er };
}

function turtle(stage) {
  const base = `<ellipse cx="100" cy="174" rx="82" ry="18" fill="#e9c46a" ${SW}/><path d="M140,170 q14,-8 28,0 q-14,8 -28,0" fill="#3aa0d8"/>`;
  if (stage === 0) {
    return { base, body: `<ellipse cx="100" cy="134" rx="30" ry="36" fill="#fffdf6" ${SW}/><circle cx="90" cy="122" r="5" fill="#8fcf6a"/><circle cx="110" cy="140" r="7" fill="#8fcf6a"/><circle cx="104" cy="116" r="3" fill="#8fcf6a"/>`, hat: null, eyes: [], eyeR: 0 };
  }
  const s = SCALE[stage];
  const ground = 168;
  const srx = 52 * s, sry = 40 * s;
  const scy = ground - 12 * s;
  const p = [];
  for (const d of [-1, 1]) p.push(`<ellipse cx="${100 + d * srx * 0.85}" cy="${ground - 2}" rx="${12 * s}" ry="${8 * s}" fill="#8fcf6a" ${SW}/>`);
  p.push(`<path d="M${100 - srx},${scy} A${srx},${sry} 0 0 1 ${100 + srx},${scy} Z" fill="#3e9b3a" ${SW}/>`);
  p.push(`<path d="M${100 - srx},${scy} h${srx * 2}" stroke="#2c6e2a" stroke-width="${6 * s}"/>`);
  if (stage >= 2) {
    const cells = stage >= 4 ? [[0, -0.55], [-0.5, -0.3], [0.5, -0.3], [-0.25, -0.12], [0.25, -0.12]] : [[0, -0.5], [-0.45, -0.2], [0.45, -0.2]];
    for (const [fx, fy] of cells) {
      const cx = 100 + fx * srx, cy = scy + fy * sry * 1.5, k = 9 * s;
      p.push(`<polygon points="${[0, 1, 2, 3, 4, 5].map((i) => `${cx + k * Math.cos(i * Math.PI / 3)},${cy + k * Math.sin(i * Math.PI / 3)}`).join(' ')}" fill="#5bb55a" stroke="#2c6e2a" stroke-width="2"/>`);
    }
  }
  const hr = 18 * s, hcy = scy - 2 * s;
  p.push(`<circle cx="100" cy="${hcy}" r="${hr}" fill="#8fcf6a" ${SW}/>`);
  const eyes = [[100 - 7 * s, hcy - 4 * s], [100 + 7 * s, hcy - 4 * s]];
  const er = 3.2 * s + 1;
  p.push(eyesSVG(eyes, er, false));
  p.push(`<path d="M${100 - 6 * s},${hcy + 7 * s} q${6 * s},${5 * s} ${12 * s},0" fill="none" stroke="${INK}" stroke-width="2"/>`);
  for (const d of [-1, 1]) p.push(`<circle cx="${100 + d * 12 * s}" cy="${hcy + 5 * s}" r="${3.5 * s}" fill="#e5477d" opacity=".4"/>`);
  if (stage >= 7) p.push(sparkle);
  return { base, body: p.join(''), hat: { x: 100, top: hcy - hr * 0.85, s: s * 0.8 }, eyes, eyeR: er };
}

/** SVG for any pet, at a stage, wearing items. */
export function petSVG(kind = 'bird', stage = 0, wearing = {}, { talking = false, size = 160, label = '' } = {}) {
  const w = wearing || {};
  const a = kind === 'bird' ? bird(stage, talking) : kind === 'turtle' ? turtle(stage) : mammal(kind, stage, talking);
  const toyId = w.toy && ITEM[w.toy] && ITEM[w.toy].animal === kind ? w.toy : null;
  const dressed = stage >= 2 && a.hat;
  const name = label || (PETS[kind] || PETS.bird).stages[stage].name;
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${name}">${background(w.bg)}${a.base}${homeDeco(w.nest)}${a.body}${toy(toyId)}${dressed ? glasses(w.glasses, a.eyes, a.eyeR) : ''}${dressed ? hat(w.hat, a.hat.x, a.hat.top, a.hat.s) : ''}</svg>`;
}

/** The bird (login screen and older callers). */
export function birdSVG(stage = 0, wearing = {}, opts = {}) { return petSVG('bird', stage, wearing, opts); }

/** The current pet of a rewards record. */
export function myPetSVG(r, opts = {}) { return petSVG(petKind(r), r.petStage || 0, r.wearing, opts); }
