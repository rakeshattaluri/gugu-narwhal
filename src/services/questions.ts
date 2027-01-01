// Math question generators (pure, unit-tested).
import { randInt, shuffle } from './adaptive';

export interface Choice { answer: number; choices: number[]; }

export function makeChoices(answer: number, lo: number, hi: number, count = 3): number[] {
  const set = new Set([answer]);
  const offsets = shuffle([-1, 1, -2, 2, -10, 10, 3, -3]);
  for (const o of offsets) {
    if (set.size >= count) break;
    const v = answer + o;
    if (v >= lo && v <= hi) set.add(v);
  }
  while (set.size < count) set.add(randInt(lo, hi));
  return shuffle([...set]);
}

/** Counting range by level: 1 => 21-40, 2 => 21-60, 3 => 21-80, 4 => 21-100 */
export const countingMax = (level: number) => Math.min(100, 20 + level * 20);

export interface TrailQ extends Choice { seq: (number | null)[]; }
export function bubbleTrail(level: number): TrailQ {
  const max = countingMax(level);
  const start = randInt(21, max - 4);
  const seq: (number | null)[] = [start, start + 1, start + 2, start + 3, start + 4];
  const hole = randInt(1, 4);
  const answer = seq[hole] as number;
  seq[hole] = null;
  return { seq, answer, choices: makeChoices(answer, 20, 100) };
}

export interface BeforeAfterQ extends Choice { n: number; kind: 'before' | 'after'; }
export function beforeAfter(level: number): BeforeAfterQ {
  const n = randInt(22, countingMax(level) - 1);
  const kind = Math.random() < 0.6 ? 'after' : 'before';
  const answer = kind === 'after' ? n + 1 : n - 1;
  return { n, kind, answer, choices: makeChoices(answer, 20, 100) };
}

export interface TensQ extends Choice { tens: number; ones: number; }
export function tensOnes(level: number): TensQ {
  const answer = randInt(21, countingMax(level));
  return { tens: Math.floor(answer / 10), ones: answer % 10, answer, choices: makeChoices(answer, 20, 100) };
}

export interface SkipQ extends Choice { step: number; seq: (number | null)[]; }
export function skipCount(level: number): SkipQ {
  const step = level <= 1 ? 10 : level === 2 ? shuffle([10, 5])[0] : shuffle([10, 5, 2])[0];
  const maxStart = step === 10 ? 60 : step === 5 ? 75 : 90;
  const start = step * randInt(1, Math.floor(maxStart / step));
  const seq: (number | null)[] = [0, 1, 2, 3, 4].map((i) => start + i * step);
  const hole = randInt(1, 4);
  const answer = seq[hole] as number;
  seq[hole] = null;
  const choices = shuffle([...new Set([answer, answer + step, answer - step, answer + 1].filter((v) => v > 0))].slice(0, 3));
  if (!choices.includes(answer)) choices[0] = answer;
  return { step, seq, answer, choices: shuffle(choices) };
}

export interface ArithQ extends Choice { a: number; b: number; op: '+' | '-'; }
/** Level 1-2: within 5 / within 10 with pictures; Level 3: within 10 numbers only. */
export function arith(op: '+' | '-', level: number): ArithQ {
  const max = level === 1 ? 5 : 10;
  let a: number, b: number, answer: number;
  if (op === '+') {
    answer = randInt(2, max); a = randInt(1, answer - 1); b = answer - a;
  } else {
    a = randInt(2, max); b = randInt(1, a - 1); answer = a - b;
  }
  return { a, b, op, answer, choices: makeChoices(answer, 0, 10) };
}
