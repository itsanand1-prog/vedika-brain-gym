// Topic keys follow PAPER.SECTION.topic. Names are shown on the parent page.
export const SECTION_NAMES = {
  'IMO.LR': 'IMO Logical Reasoning', 'IMO.MR': 'IMO Mathematical Reasoning', 'IMO.EM': 'IMO Everyday Mathematics', 'IMO.ACH': 'IMO Achievers',
  'NSO.LR': 'NSO Logical Reasoning', 'NSO.SCI': 'NSO Science', 'NSO.ACH': 'NSO Achievers',
};

export const TOPIC_NAMES = {
  patterns: 'Patterns', alphabet: 'Alphabet test', coding: 'Coding-decoding', ranking: 'Ranking', mirror: 'Mirror and water images',
  shapes: 'Shapes, solids and counting figures', embedded: 'Embedded figures', direction: 'Direction sense', combinations: 'Possible combinations',
  analogy: 'Analogy and classification', clockcal: 'Clock and calendar', figurematrix: 'Figure matrix', grouping: 'Grouping of figures', temperature: 'Temperature',
  numerals: 'Numerals and number names', numbersense: 'Number sense', operations: 'Operations', factors: 'Factors and multiples', fractions: 'Fractions', length: 'Length',
  weight: 'Weight', capacity: 'Capacity', time: 'Time', money: 'Money', geometry: 'Geometry', perimeter: 'Perimeter', symmetry: 'Symmetry', conversions: 'Conversions',
  data: 'Data handling', multistep: 'Multi-step problems',
  plants: 'Plants', animals: 'Animals', food: 'Food and digestion', needs: 'Human needs (housing, clothing)', matter: 'Matter and materials',
  force: 'Force, work and energy', environment: 'Our environment', earth: 'Earth and universe', birds: 'Birds', transport: 'Transport and safety',
  body: 'Human body', lightsound: 'Light and sound', water: 'Water', air: 'Air',
};

export function topicName(key) {
  const [paper, sec, t] = key.split('.');
  return `${TOPIC_NAMES[t] || t} (${paper} ${sec})`;
}
