// Text-to-speech (US English) + letter sound playback.
import { LETTER_SOUNDS } from '../data/phonics';

let rate = 0.85;
let voice: SpeechSynthesisVoice | null = null;
const listeners = new Set<(talking: boolean) => void>();

export function setRate(r: number) { rate = r; }
export function onTalking(fn: (t: boolean) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
const emit = (t: boolean) => listeners.forEach((f) => f(t));

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').startsWith('en-US'));
  const prefer = ['Google US English', 'Samantha', 'female'];
  voice = voices.find((v) => prefer.some((p) => v.name.includes(p))) ?? voices[0] ?? null;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  emit(false);
}

export function speak(text: string, opts: { rate?: number; pitch?: number } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    if (voice) u.voice = voice;
    u.rate = opts.rate ?? rate;
    u.pitch = opts.pitch ?? 1.15;
    const done = () => { emit(false); resolve(); };
    u.onstart = () => emit(true);
    u.onend = done;
    u.onerror = done;
    // Safety: Chrome sometimes never fires onend
    setTimeout(done, 1500 + text.length * 120);
    speechSynthesis.speak(u);
  });
}

const audioCache = new Map<string, boolean>();

function playFile(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (audioCache.get(url) === false) return resolve(false);
    const a = new Audio(url);
    a.onended = () => { emit(false); resolve(true); };
    a.onerror = () => { audioCache.set(url, false); emit(false); resolve(false); };
    a.play().then(() => { audioCache.set(url, true); emit(true); }).catch(() => resolve(false));
  });
}

/** Plays /sounds/letters/<l>.mp3 if present, otherwise an approximated TTS sound. */
export async function playLetterSound(letter: string): Promise<void> {
  const l = letter.toLowerCase();
  const ok = await playFile(`${import.meta.env.BASE_URL}sounds/letters/${l}.mp3`);
  if (ok) return;
  const info = LETTER_SOUNDS[l];
  if (info) await speak(info.tts, { rate: 0.7 });
}

/** "/s/ as in sun" style explanation. */
export async function sayLetterWithWord(letter: string) {
  const info = LETTER_SOUNDS[letter.toLowerCase()];
  await playLetterSound(letter);
  if (info) await speak(`as in ${info.word}`);
}
