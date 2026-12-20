// Level table shared by Sky Steps and Number Echo:
// forward spans 3 to 9 interleaved with backward spans from level 5.
export const SPAN_LEVELS = [null,
  { n: 3, back: false }, { n: 4, back: false }, { n: 5, back: false }, { n: 6, back: false },
  { n: 4, back: true }, { n: 7, back: false }, { n: 5, back: true }, { n: 8, back: false },
  { n: 6, back: true }, { n: 9, back: false }, { n: 7, back: true }, { n: 8, back: true }, { n: 9, back: true },
];
export const SPAN_MAX = SPAN_LEVELS.length - 1;
export const spanText = (lv) => { const s = SPAN_LEVELS[lv]; return `${s.n} steps, ${s.back ? 'backwards' : 'in order'}`; };
