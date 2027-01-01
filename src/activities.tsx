import { ReactNode } from 'react';
import { QuizRound } from './components/QuizRunner';
import { SpeakRound } from './components/SpeakRunner';
import { SkillId } from './services/progress';
import { arith, beforeAfter, bubbleTrail, skipCount, tensOnes, countingMax, makeChoices } from './services/questions';
import { numberToWords } from './services/match';
import { randInt, shuffle, pickWords, WordState } from './services/adaptive';
import { CVC_WORDS, LETTER_SOUNDS, lettersForLevel, segment } from './data/phonics';
import { PREK_WORDS, K_WORDS, sentenceFor } from './data/dolch';
import { playLetterSound, speak } from './services/speech';

export interface Ctx { level: number; words: Record<string, WordState>; }

interface Base { id: string; title: string; emoji: string; skill: SkillId; maxLevel: number; }
export type Activity =
  | (Base & { kind: 'quiz'; make: (c: Ctx) => QuizRound })
  | (Base & { kind: 'speak'; make: (c: Ctx) => SpeakRound })
  | (Base & { kind: 'free'; screen: 'soundboard' | 'flashcards' });

export interface Zone { id: string; name: string; emoji: string; color: string; activities: Activity[]; }

const numChoices = (cs: number[]) => cs.map((n) => ({ label: n, value: n, say: String(n) }));
const SEA = ['🐟', '🐠', '🐡', '🦀', '🐙', '🐚', '⭐', '🪼'];

// ---------- visuals ----------
const Trail = ({ seq }: { seq: (number | null)[] }) => (
  <div className="trail">
    {seq.map((n, i) => (
      <div key={i} className={`trail-bubble ${n === null ? 'missing' : ''}`}>{n ?? '?'}</div>
    ))}
  </div>
);

const Pearls = ({ tens, ones }: { tens: number; ones: number }) => (
  <div className="pearls">
    {Array.from({ length: tens }, (_, i) => (
      <div key={i} className="pearl-bag" title="bag of 10">
        {Array.from({ length: 10 }, (_, j) => <span key={j} className="pearl" />)}
        <b>10</b>
      </div>
    ))}
    <div className="loose">
      {Array.from({ length: ones }, (_, j) => <span key={j} className="pearl" />)}
    </div>
  </div>
);

const Group = ({ n, emoji, popped = 0 }: { n: number; emoji: string; popped?: number }) => (
  <div className="group">
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className={`obj ${i >= n - popped ? 'popped' : ''}`} style={{ animationDelay: `${i * 0.08}s` }}>{emoji}</span>
    ))}
  </div>
);

const TenFrame = ({ a, b }: { a: number; b: number }) => (
  <div className="tenframe">
    {Array.from({ length: 10 }, (_, i) => (
      <div key={i} className="cell">{i < a ? <span className="dot-a" /> : i < a + b ? <span className="dot-b" /> : null}</div>
    ))}
  </div>
);

function arithVisual(op: '+' | '-', a: number, b: number, level: number, emoji: string): ReactNode {
  if (level >= 3) return <div className="equation">{a} {op === '+' ? '+' : '−'} {b} = ?</div>;
  const eq = level >= 2 ? <div className="equation small">{a} {op === '+' ? '+' : '−'} {b} = ?</div> : null;
  if (op === '+')
    return (
      <div className="arith">
        <div className="arith-row"><Group n={a} emoji={emoji} /><span className="op">+</span><Group n={b} emoji={emoji} /></div>
        {level >= 2 && <TenFrame a={a} b={b} />}
        {eq}
      </div>
    );
  return <div className="arith"><Group n={a} emoji={emoji} popped={b} />{eq}</div>;
}

// ---------- word list for sight words by level ----------
export const sightList = (level: number) => (level <= 2 ? PREK_WORDS : [...PREK_WORDS, ...K_WORDS]);

// ---------- activities ----------
const counting: Activity[] = [
  {
    id: 'trail', title: 'Bubble Trail', emoji: '🫧', skill: 'counting', maxLevel: 4, kind: 'quiz',
    make: ({ level }) => {
      const q = bubbleTrail(level);
      return { prompt: 'Which number is missing from the bubble trail?', visual: <Trail seq={q.seq} />,
        choices: numChoices(q.choices), answer: q.answer, praise: `${q.answer}!` };
    },
  },
  {
    id: 'pearls', title: 'Pearl Bags', emoji: '🦪', skill: 'counting', maxLevel: 4, kind: 'quiz',
    make: ({ level }) => {
      const q = tensOnes(level);
      return { prompt: 'Each bag has 10 pearls. How many pearls in all?', visual: <Pearls tens={q.tens} ones={q.ones} />,
        choices: numChoices(q.choices), answer: q.answer,
        praise: `${q.tens} tens and ${q.ones} ones make ${q.answer}!` };
    },
  },
  {
    id: 'beforeafter', title: 'What Comes Next?', emoji: '➡️', skill: 'counting', maxLevel: 4, kind: 'quiz',
    make: ({ level }) => {
      const q = beforeAfter(level);
      return { prompt: `What number comes ${q.kind} ${q.n}?`,
        visual: <Trail seq={q.kind === 'after' ? [q.n, null] : [null, q.n]} />,
        choices: numChoices(q.choices), answer: q.answer, praise: `${q.answer}!` };
    },
  },
  {
    id: 'skip', title: 'Skip Counting', emoji: '🐬', skill: 'counting', maxLevel: 4, kind: 'quiz',
    make: ({ level }) => {
      const q = skipCount(level);
      return { prompt: `Let's count by ${q.step}s! Which number is missing?`, visual: <Trail seq={q.seq} />,
        choices: numChoices(q.choices), answer: q.answer,
        praise: (q.seq.map((n) => n ?? q.answer)).join(', ') + '!' };
    },
  },
  {
    id: 'saynext', title: 'Say the Number', emoji: '🗣️', skill: 'counting', maxLevel: 4, kind: 'speak',
    make: ({ level }) => {
      const n = randInt(21, countingMax(level) - 1);
      return { prompt: `What comes after ${n}? Tap the shell and say it!`, model: `${n}, ${n + 1}`,
        target: numberToWords(n + 1), display: <Trail seq={[n - 1, n, null]} /> };
    },
  },
];

const bubbleBay: Activity[] = [
  {
    id: 'add', title: 'Fish Friends Join', emoji: '➕', skill: 'addition', maxLevel: 3, kind: 'quiz',
    make: ({ level }) => {
      const q = arith('+', level);
      const e = SEA[randInt(0, 4)];
      return { prompt: `${q.a} swim here, and ${q.b} more come. How many now?`,
        visual: arithVisual('+', q.a, q.b, level, e), choices: numChoices(q.choices), answer: q.answer,
        praise: `${q.a} plus ${q.b} is ${q.answer}!` };
    },
  },
  {
    id: 'sub', title: 'Pop the Bubbles', emoji: '➖', skill: 'subtraction', maxLevel: 3, kind: 'quiz',
    make: ({ level }) => {
      const q = arith('-', level);
      return { prompt: `There are ${q.a} bubbles. ${q.b} pop! How many are left?`,
        visual: arithVisual('-', q.a, q.b, level, '🫧'), choices: numChoices(q.choices), answer: q.answer,
        praise: `${q.a} take away ${q.b} is ${q.answer}!` };
    },
  },
  {
    id: 'make10', title: 'Make 10', emoji: '🔟', skill: 'addition', maxLevel: 3, kind: 'quiz',
    make: () => {
      const a = randInt(1, 9);
      return { prompt: `Gugu has ${a} starfish. How many more to make 10?`,
        visual: <TenFrame a={a} b={0} />, choices: numChoices(makeChoices(10 - a, 0, 10)), answer: 10 - a,
        praise: `${a} and ${10 - a} make 10!` };
    },
  },
];

const letterLagoon: Activity[] = [
  { id: 'soundboard', title: 'Sound Board', emoji: '🔤', skill: 'letters', maxLevel: 5, kind: 'free', screen: 'soundboard' },
  {
    id: 'startswith', title: 'Which Starts With…', emoji: '🎯', skill: 'letters', maxLevel: 5, kind: 'quiz',
    make: ({ level }) => {
      const letters = lettersForLevel(level);
      const target = letters[randInt(0, letters.length - 1)];
      const others = shuffle(Object.keys(LETTER_SOUNDS).filter((l) => l !== target && !(target === 'c' && l === 'k') && !(target === 'k' && l === 'c'))).slice(0, 2);
      const opts = shuffle([target, ...others]);
      return {
        prompt: 'Which picture starts with this sound?',
        promptAudio: () => playLetterSound(target),
        visual: <div className="big-letter">{target}</div>,
        choices: opts.map((l) => ({ label: <span className="pic">{LETTER_SOUNDS[l].emoji}</span>, value: l, say: LETTER_SOUNDS[l].word })),
        answer: target, big: true,
        praise: `${LETTER_SOUNDS[target].word} starts with ${target}!`,
      };
    },
  },
  {
    id: 'whichletter', title: 'Find the Letter', emoji: '🔎', skill: 'letters', maxLevel: 5, kind: 'quiz',
    make: ({ level }) => {
      const letters = lettersForLevel(level);
      const target = letters[randInt(0, letters.length - 1)];
      const opts = shuffle([target, ...shuffle(letters.filter((l) => l !== target)).slice(0, 2)]);
      return {
        prompt: 'Listen! Which letter makes this sound?',
        promptAudio: () => playLetterSound(target),
        visual: <div className="pic">{LETTER_SOUNDS[target].emoji}</div>,
        choices: opts.map((l) => ({ label: <span className="letter-choice">{l}</span>, value: l })),
        answer: target, praise: `${target}, as in ${LETTER_SOUNDS[target].word}!`,
      };
    },
  },
];

const wordWhirlpool: Activity[] = [
  { id: 'flashcards', title: 'Word Cards', emoji: '🃏', skill: 'sightwords', maxLevel: 4, kind: 'free', screen: 'flashcards' },
  {
    id: 'popword', title: 'Pop the Word', emoji: '🫧', skill: 'sightwords', maxLevel: 4, kind: 'quiz',
    make: ({ level, words }) => {
      const list = sightList(level);
      const [target] = pickWords(list, words, 1);
      const opts = shuffle([target, ...shuffle(list.filter((w) => w !== target)).slice(0, level >= 3 ? 3 : 2)]);
      return {
        prompt: `Pop the bubble that says "${target}".`,
        visual: null,
        choices: opts.map((w) => ({ label: <span className="word">{w}</span>, value: w })),
        answer: target, wordKey: target, praise: sentenceFor(target),
      };
    },
  },
  {
    id: 'readtogugu', title: 'Read to Gugu', emoji: '📖', skill: 'sightwords', maxLevel: 4, kind: 'speak',
    make: ({ level, words }) => {
      const [w] = pickWords(sightList(level), words, 1);
      return { prompt: 'Can you read this word to Gugu?', model: w, target: w,
        display: <div className="word huge">{w}</div>, wordKey: w };
    },
  },
];

const soundShell: Activity[] = [
  {
    id: 'listensay', title: 'Listen & Say', emoji: '🐚', skill: 'pronounce', maxLevel: 3, kind: 'speak',
    make: () => {
      const w = CVC_WORDS[randInt(0, CVC_WORDS.length - 1)];
      return { prompt: 'Listen to Gugu, then say it!', model: w.word, target: w.word, segments: segment(w.word),
        display: <div className="say-card"><span className="pic">{w.emoji}</span><span className="word">{w.word}</span></div> };
    },
  },
  {
    id: 'blend', title: 'Blend the Sounds', emoji: '🧩', skill: 'pronounce', maxLevel: 3, kind: 'quiz',
    make: () => {
      const w = CVC_WORDS[randInt(0, CVC_WORDS.length - 1)];
      const others = shuffle(CVC_WORDS.filter((x) => x.word !== w.word)).slice(0, 2);
      return {
        prompt: 'Listen to the sounds. Which picture is it?',
        promptAudio: async () => { for (const l of segment(w.word)) await playLetterSound(l); },
        visual: <div className="blend">{segment(w.word).map((l, i) => <span key={i} className="blend-fish">{l}</span>)}</div>,
        choices: shuffle([w, ...others]).map((x) => ({ label: <span className="pic">{x.emoji}</span>, value: x.word, say: x.word })),
        answer: w.word, big: true, praise: `${segment(w.word).join(', ')}. ${w.word}!`,
      };
    },
  },
];

export const ZONES: Zone[] = [
  { id: 'reef', name: 'Counting Coral Reef', emoji: '🪸', color: '#ff8fab', activities: counting },
  { id: 'bay', name: 'Bubble Bay', emoji: '🫧', color: '#74c0fc', activities: bubbleBay },
  { id: 'lagoon', name: 'Letter Lagoon', emoji: '🔤', color: '#69db7c', activities: letterLagoon },
  { id: 'whirl', name: 'Word Whirlpool', emoji: '🌀', color: '#b197fc', activities: wordWhirlpool },
  { id: 'cove', name: 'Sound Shell Cove', emoji: '🐚', color: '#ffc078', activities: soundShell },
];

export const ALL_ACTIVITIES = ZONES.flatMap((z) => z.activities);
export const findActivity = (id: string) => ALL_ACTIVITIES.find((a) => a.id === id)!;

export { speak };
