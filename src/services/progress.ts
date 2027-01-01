// Progress persisted on-device. localStorage is sufficient for this data size
// (a few KB) and is synchronous, which keeps the React code simple.
import { SkillState, WordState, newSkill } from './adaptive';

export type SkillId = 'counting' | 'addition' | 'subtraction' | 'letters' | 'sightwords' | 'pronounce';

export interface Settings {
  enabled: Record<SkillId, boolean>;
  ttsRate: number;
  strictness: 0 | 1 | 2;
}

export interface Progress {
  pearls: number;
  stickers: string[];
  skills: Record<SkillId, SkillState>;
  words: Record<string, WordState>;
  hardWords: Record<string, number>;
  settings: Settings;
  lastAdventure?: string;
}

const KEY = 'gugu-progress-v1';
const ALL: SkillId[] = ['counting', 'addition', 'subtraction', 'letters', 'sightwords', 'pronounce'];

export function defaultProgress(): Progress {
  return {
    pearls: 0,
    stickers: [],
    skills: Object.fromEntries(ALL.map((s) => [s, newSkill()])) as Progress['skills'],
    words: {},
    hardWords: {},
    settings: {
      enabled: Object.fromEntries(ALL.map((s) => [s, true])) as Settings['enabled'],
      ttsRate: 0.85,
      strictness: 1,
    },
  };
}

export function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    const d = defaultProgress();
    const p = JSON.parse(raw);
    return { ...d, ...p, skills: { ...d.skills, ...p.skills }, settings: { ...d.settings, ...p.settings,
      enabled: { ...d.settings.enabled, ...p.settings?.enabled } } };
  } catch {
    return defaultProgress();
  }
}

export function save(p: Progress) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export function exportProgress(p: Progress) {
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `gugu-progress-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

export async function importProgress(file: File): Promise<Progress> {
  const p = JSON.parse(await file.text());
  save(p);
  return load();
}
