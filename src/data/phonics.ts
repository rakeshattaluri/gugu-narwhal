// Phonics data. `tts` is the best-effort spoken approximation of the pure sound
// (used only when no MP3 exists in public/sounds/letters/).

export interface LetterSound { word: string; emoji: string; tts: string; }

export const LETTER_SOUNDS: Record<string, LetterSound> = {
  s: { word: 'sun', emoji: '☀️', tts: 'sss' },
  a: { word: 'apple', emoji: '🍎', tts: 'aah' },
  t: { word: 'turtle', emoji: '🐢', tts: 'tuh' },
  p: { word: 'penguin', emoji: '🐧', tts: 'puh' },
  i: { word: 'igloo', emoji: '🛖', tts: 'ih' },
  n: { word: 'nest', emoji: '🪺', tts: 'nnn' },
  m: { word: 'moon', emoji: '🌙', tts: 'mmm' },
  d: { word: 'dolphin', emoji: '🐬', tts: 'duh' },
  g: { word: 'goat', emoji: '🐐', tts: 'guh' },
  o: { word: 'octopus', emoji: '🐙', tts: 'aw' },
  c: { word: 'cat', emoji: '🐱', tts: 'kuh' },
  k: { word: 'kite', emoji: '🪁', tts: 'kuh' },
  e: { word: 'egg', emoji: '🥚', tts: 'eh' },
  u: { word: 'umbrella', emoji: '☂️', tts: 'uh' },
  r: { word: 'rainbow', emoji: '🌈', tts: 'rrr' },
  h: { word: 'hat', emoji: '🎩', tts: 'hah' },
  b: { word: 'bee', emoji: '🐝', tts: 'buh' },
  f: { word: 'fish', emoji: '🐟', tts: 'fff' },
  l: { word: 'lion', emoji: '🦁', tts: 'lll' },
  j: { word: 'jellyfish', emoji: '🪼', tts: 'juh' },
  v: { word: 'violin', emoji: '🎻', tts: 'vvv' },
  w: { word: 'whale', emoji: '🐋', tts: 'wuh' },
  x: { word: 'fox', emoji: '🦊', tts: 'ks' },
  y: { word: 'yo-yo', emoji: '🪀', tts: 'yuh' },
  z: { word: 'zebra', emoji: '🦓', tts: 'zzz' },
  q: { word: 'queen', emoji: '👑', tts: 'kwuh' },
};

/** Jolly-Phonics-style teaching order. */
export const PHONICS_ORDER = 'satpinmdgocke urhbflj vwxyzq'.replace(/ /g, '').split('');

/** Letters unlocked at a given letters-skill level (6 per level). */
export const lettersForLevel = (level: number) => PHONICS_ORDER.slice(0, Math.min(26, 6 + (level - 1) * 5));

/** Simple CVC words with pictures for pronunciation practice. */
export const CVC_WORDS: { word: string; emoji: string }[] = [
  { word: 'cat', emoji: '🐱' }, { word: 'sun', emoji: '☀️' }, { word: 'dog', emoji: '🐶' },
  { word: 'hat', emoji: '🎩' }, { word: 'pig', emoji: '🐷' }, { word: 'bed', emoji: '🛏️' },
  { word: 'bus', emoji: '🚌' }, { word: 'fox', emoji: '🦊' }, { word: 'cup', emoji: '🥤' },
  { word: 'map', emoji: '🗺️' }, { word: 'net', emoji: '🥅' }, { word: 'pen', emoji: '🖊️' },
  { word: 'bat', emoji: '🦇' }, { word: 'hen', emoji: '🐔' }, { word: 'jam', emoji: '🍓' },
  { word: 'log', emoji: '🪵' }, { word: 'mop', emoji: '🧹' }, { word: 'rug', emoji: '🧶' },
  { word: 'web', emoji: '🕸️' }, { word: 'van', emoji: '🚐' }, { word: 'fin', emoji: '🦈' },
  { word: 'bug', emoji: '🐛' }, { word: 'pot', emoji: '🍯' }, { word: 'box', emoji: '📦' },
];

/** Split "cat" into sounds for slow, sound-by-sound modeling: "c... a... t". */
export const segment = (word: string) => word.split('');
