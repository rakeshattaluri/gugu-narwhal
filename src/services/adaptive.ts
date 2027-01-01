// Adaptive difficulty + sight-word spaced repetition (pure functions, unit-tested).

export interface SkillState { level: number; recent: boolean[]; missStreak: number; }

export const newSkill = (level = 1): SkillState => ({ level, recent: [], missStreak: 0 });

/** Level up at >=80% over last 10 (min 5 answers); level down after 3 misses in a row. */
export function recordAnswer(s: SkillState, correct: boolean, maxLevel: number): SkillState {
  const recent = [...s.recent, correct].slice(-10);
  const missStreak = correct ? 0 : s.missStreak + 1;
  let level = s.level;
  const acc = recent.filter(Boolean).length / recent.length;
  if (recent.length >= 5 && acc >= 0.8 && level < maxLevel) return { level: level + 1, recent: [], missStreak: 0 };
  if (missStreak >= 3 && level > 1) return { level: level - 1, recent: [], missStreak: 0 };
  return { level, recent, missStreak };
}

export interface WordState { correctDays: string[]; misses: number; }

export const today = (d = new Date()) => d.toISOString().slice(0, 10);

/** A word is mastered after correct answers on 3 different days. */
export function recordWord(w: WordState | undefined, correct: boolean, day = today()): WordState {
  const s = w ?? { correctDays: [], misses: 0 };
  if (!correct) return { ...s, misses: s.misses + 1 };
  return s.correctDays.includes(day) ? s : { ...s, correctDays: [...s.correctDays, day] };
}

export const isMastered = (w?: WordState) => !!w && w.correctDays.length >= 3;

/** Pick practice words: unmastered words in list order, never practiced today first. */
export function pickWords(list: string[], states: Record<string, WordState>, n: number, day = today()): string[] {
  const unmastered = list.filter((w) => !isMastered(states[w]));
  const fresh = unmastered.filter((w) => !states[w]?.correctDays.includes(day));
  const pool = [...fresh, ...unmastered.filter((w) => !fresh.includes(w))];
  const active = pool.slice(0, Math.max(n, 8)); // work on a small window at a time
  const picked = shuffle(active).slice(0, n);
  if (picked.length < n) picked.push(...shuffle(list.filter((w) => !picked.includes(w))).slice(0, n - picked.length));
  return picked;
}

export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
