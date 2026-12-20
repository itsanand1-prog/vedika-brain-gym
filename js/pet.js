// The pet bird: an egg that hatches after the first session and grows through
// six stages at 3, 7, 14, 30, 60 and 100 completed sessions. It never shrinks.

export const STAGES = [
  { at: 0, name: 'Egg' },
  { at: 1, name: 'Hatchling' },
  { at: 3, name: 'Chick' },
  { at: 7, name: 'Fledgling' },
  { at: 14, name: 'Young bird' },
  { at: 30, name: 'Songbird' },
  { at: 60, name: 'Sky bird' },
  { at: 100, name: 'Wise bird' },
];

export function stageFor(sessionsDone) {
  let s = 0;
  STAGES.forEach((st, i) => { if (sessionsDone >= st.at) s = i; });
  return s;
}
export function nextStageAt(sessionsDone) {
  const n = STAGES.find((st) => st.at > sessionsDone);
  return n ? n.at : null;
}

export const SHOP = [
  { id: 'hat-party', kind: 'hat', name: 'Party hat', cost: 15 },
  { id: 'hat-cap', kind: 'hat', name: 'Cricket cap', cost: 25 },
  { id: 'hat-flower', kind: 'hat', name: 'Flower crown', cost: 35 },
  { id: 'hat-crown', kind: 'hat', name: 'Gold crown', cost: 80 },
  { id: 'nest-flowers', kind: 'nest', name: 'Nest flowers', cost: 20 },
  { id: 'nest-bunting', kind: 'nest', name: 'Bunting', cost: 30 },
  { id: 'nest-lantern', kind: 'nest', name: 'Lantern', cost: 45 },
  { id: 'nest-stars', kind: 'nest', name: 'Star lights', cost: 60 },
];

const INK = '#1b2440';

function hat(id, cx, top, s) {
  switch (id) {
    case 'hat-party': return `<polygon points="${cx - 14 * s},${top + 4} ${cx + 14 * s},${top + 4} ${cx},${top - 34 * s}" fill="#e5477d" stroke="${INK}" stroke-width="3"/><circle cx="${cx}" cy="${top - 34 * s}" r="${5 * s}" fill="#ffb703" stroke="${INK}" stroke-width="2"/>`;
    case 'hat-cap': return `<path d="M${cx - 20 * s},${top + 4} Q${cx},${top - 26 * s} ${cx + 20 * s},${top + 4} Z" fill="#3657c9" stroke="${INK}" stroke-width="3"/><rect x="${cx + 8 * s}" y="${top}" width="${24 * s}" height="${6 * s}" rx="3" fill="#3657c9" stroke="${INK}" stroke-width="3"/>`;
    case 'hat-flower': return [-16, -6, 4, 14].map((dx, i) => `<circle cx="${cx + dx * s}" cy="${top - 2}" r="${6 * s}" fill="${['#e5477d', '#ffb703', '#f0562b', '#3e9b3a'][i]}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'hat-crown': return `<polygon points="${cx - 18 * s},${top + 4} ${cx - 18 * s},${top - 16 * s} ${cx - 9 * s},${top - 6 * s} ${cx},${top - 22 * s} ${cx + 9 * s},${top - 6 * s} ${cx + 18 * s},${top - 16 * s} ${cx + 18 * s},${top + 4}" fill="#ffb703" stroke="${INK}" stroke-width="3"/>`;
    default: return '';
  }
}

function nestDeco(id) {
  switch (id) {
    case 'nest-flowers': return [40, 75, 125, 160].map((x, i) => `<circle cx="${x}" cy="170" r="7" fill="${['#e5477d', '#ffb703', '#f0562b', '#3657c9'][i]}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'nest-bunting': return `<path d="M10,22 Q100,52 190,22" fill="none" stroke="${INK}" stroke-width="2"/>` + [30, 60, 90, 120, 150].map((x, i) => `<polygon points="${x},${26 + (i === 2 ? 8 : 4)} ${x + 16},${26 + (i === 2 ? 8 : 4)} ${x + 8},${44 + (i === 2 ? 8 : 4)}" fill="${['#f0562b', '#ffb703', '#0c8f8f', '#e5477d', '#3657c9'][i]}" stroke="${INK}" stroke-width="2"/>`).join('');
    case 'nest-lantern': return `<line x1="170" y1="0" x2="170" y2="30" stroke="${INK}" stroke-width="2"/><rect x="158" y="30" width="24" height="32" rx="8" fill="#f0562b" stroke="${INK}" stroke-width="3"/><rect x="164" y="38" width="12" height="16" rx="4" fill="#ffb703"/>`;
    case 'nest-stars': return [[25, 30], [60, 15], [150, 20], [180, 50], [15, 70]].map(([x, y]) => `<polygon points="${x},${y - 7} ${x + 2},${y - 2} ${x + 7},${y - 2} ${x + 3},${y + 2} ${x + 5},${y + 7} ${x},${y + 4} ${x - 5},${y + 7} ${x - 3},${y + 2} ${x - 7},${y - 2} ${x - 2},${y - 2}" fill="#ffb703" stroke="${INK}" stroke-width="1.5"/>`).join('');
    default: return '';
  }
}

/** Returns SVG markup for the bird at a stage, wearing items. */
export function birdSVG(stage = 0, wearing = {}, { talking = false, size = 160 } = {}) {
  const nest = `<ellipse cx="100" cy="172" rx="78" ry="20" fill="#b8743a" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M30,166 L70,176 M60,162 L105,178 M95,164 L140,176 M130,162 L168,172" stroke="#7a4a1f" stroke-width="3" stroke-linecap="round"/>`;
  const deco = nestDeco(wearing.nest);
  if (stage === 0) {
    return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="Egg in a nest">${deco}${nest}
      <ellipse cx="100" cy="118" rx="38" ry="48" fill="#fffdf6" stroke="${INK}" stroke-width="3"/>
      <circle cx="86" cy="100" r="6" fill="#bfe6e2"/><circle cx="112" cy="128" r="8" fill="#bfe6e2"/><circle cx="104" cy="92" r="4" fill="#ffb703"/></svg>`;
  }
  const s = [0, 0.62, 0.72, 0.82, 0.9, 1, 1.06, 1.12][stage];
  const cy = 120 - (s - 0.6) * 30;
  const rx = 46 * s, ry = 50 * s;
  const headY = cy - ry * 0.55;
  const parts = [];
  // tail
  if (stage >= 3) {
    const tl = stage >= 6 ? 46 : 28;
    parts.push(`<path d="M${100 - rx * 0.7},${cy + 10} L${100 - rx - tl},${cy + 30} L${100 - rx - tl + 10},${cy + 42} Z" fill="#3657c9" stroke="${INK}" stroke-width="3"/>`);
  }
  // body and belly
  parts.push(`<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0c8f8f" stroke="${INK}" stroke-width="3"/>`);
  parts.push(`<ellipse cx="104" cy="${cy + ry * 0.25}" rx="${rx * 0.6}" ry="${ry * 0.55}" fill="#ffb703"/>`);
  // shell bits for hatchling
  if (stage === 1) parts.push(`<path d="M${100 - rx},${cy + ry * 0.45} l12,-12 l10,10 l12,-12 l10,10 l12,-12 l10,10 l12,-12 l${rx * 2 - 84},12 L${100 + rx},${cy + ry} L${100 - rx},${cy + ry} Z" fill="#fffdf6" stroke="${INK}" stroke-width="3"/>`);
  // wing
  if (stage >= 2) parts.push(`<path d="M${100 - rx * 0.2},${cy - 4} q${-rx * 0.9},${ry * 0.3} ${-rx * 0.5},${ry * 0.75} q${rx * 0.5},${-ry * 0.05} ${rx * 0.5},${-ry * 0.75}" fill="#086d6d" stroke="${INK}" stroke-width="3"/>`);
  // crest
  if (stage >= 5) parts.push(`<path d="M92,${headY - ry * 0.35} q-6,-22 8,-26 q-2,12 6,16 q4,-14 16,-12 q-10,8 -10,24 Z" fill="#f0562b" stroke="${INK}" stroke-width="3"/>`);
  // eyes and cheeks
  parts.push(`<circle cx="${112 + rx * 0.1}" cy="${headY}" r="${7 * s + 2}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${114 + rx * 0.1}" cy="${headY + 1}" r="${3.5 * s + 1}" fill="${INK}"/>`);
  parts.push(`<circle cx="${122 + rx * 0.25}" cy="${headY + 14 * s}" r="${6 * s}" fill="#e5477d" opacity=".45"/>`);
  // beak
  const bx = 100 + rx * 0.82, by = headY + 6 * s;
  parts.push(`<g class="${talking ? 'beak-talk' : ''}" transform-origin="${bx} ${by}"><polygon points="${bx},${by - 8 * s} ${bx + 22 * s},${by + 2} ${bx},${by + 10 * s}" fill="#f0562b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`);
  // legs
  if (stage >= 2) parts.push(`<path d="M90,${cy + ry - 2} v12 m-6,0 h12 M112,${cy + ry - 2} v12 m-6,0 h12" stroke="#f0562b" stroke-width="4" stroke-linecap="round"/>`);
  // sparkle for the last stage
  if (stage >= 7) parts.push(`<circle cx="40" cy="70" r="4" fill="#ffb703"/><circle cx="168" cy="92" r="3" fill="#ffb703"/><circle cx="150" cy="40" r="5" fill="#ffb703"/>`);
  const top = headY - ry * 0.45;
  const hatSvg = stage >= 2 ? hat(wearing.hat, 104, top, s) : '';
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${STAGES[stage].name}">${deco}${nest}${parts.join('')}${hatSvg}</svg>`;
}
