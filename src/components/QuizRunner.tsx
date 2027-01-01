import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Gugu, Mood } from '../art/Gugu';
import { speak, stopSpeaking } from '../services/speech';

export interface QuizChoice { label: ReactNode; value: string | number; say?: string; }
export interface QuizRound {
  /** Spoken (and shown) instruction. */
  prompt: string;
  /** Optional extra audio played after the prompt (e.g., a letter sound). */
  promptAudio?: () => Promise<void>;
  visual: ReactNode;
  choices: QuizChoice[];
  answer: string | number;
  /** Said after a correct answer, e.g. "Twenty three!" */
  praise?: string;
  /** Sight-word key for spaced repetition tracking. */
  wordKey?: string;
  big?: boolean;
}

const CHEERS = ['Great job, Aarna!', 'You got it!', 'Wonderful!', 'Super star!', 'Yay! Pearl for you!', 'Amazing!'];
const RETRY = ['Almost! Try again.', 'Hmm, let us try another one.', 'Good try! Look again.'];
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

interface Props {
  makeRound: () => QuizRound;
  rounds: number;
  onAnswer: (correct: boolean, round: QuizRound, firstTry: boolean) => void;
  onDone: () => void;
  onExit: () => void;
  title: string;
}

/** Shared multiple-choice runner: spoken prompt, big bubble answers, hints after 2 misses, no penalties. */
export function QuizRunner({ makeRound, rounds, onAnswer, onDone, onExit, title }: Props) {
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState<QuizRound>(() => makeRound());
  const [wrong, setWrong] = useState<(string | number)[]>([]);
  const [solved, setSolved] = useState(false);
  const [mood, setMood] = useState<Mood>('idle');
  const busy = useRef(false);

  const sayPrompt = useCallback(async (r: QuizRound) => {
    await speak(r.prompt);
    if (r.promptAudio) await r.promptAudio();
  }, []);

  useEffect(() => { sayPrompt(round); return () => stopSpeaking(); }, [round, sayPrompt]);

  const choose = async (c: QuizChoice) => {
    if (busy.current || solved || wrong.includes(c.value)) return;
    busy.current = true;
    if (c.value === round.answer) {
      setSolved(true);
      setMood('happy');
      onAnswer(true, round, wrong.length === 0);
      await speak(`${round.praise ? round.praise + ' ' : ''}${pick(CHEERS)}`);
      await new Promise((r) => setTimeout(r, 400));
      if (index + 1 >= rounds) onDone();
      else {
        setIndex(index + 1);
        setWrong([]);
        setSolved(false);
        setMood('idle');
        setRound(makeRound());
      }
    } else {
      const w = [...wrong, c.value];
      setWrong(w);
      setMood('thinking');
      if (wrong.length === 0) onAnswer(false, round, true);
      if (c.say) await speak(`That is ${c.say}.`);
      await speak(w.length >= 2 ? 'Here is a hint. Tap the sparkly one!' : pick(RETRY));
      setMood('idle');
    }
    busy.current = false;
  };

  const hint = wrong.length >= 2;

  return (
    <div className="activity">
      <TopBar title={title} onExit={onExit} index={index} total={rounds} />
      <div className="activity-body">
        <div className="activity-gugu" onClick={() => sayPrompt(round)}>
          <Gugu mood={mood} size={200} />
          <button className="speaker" aria-label="Hear again">🔊</button>
        </div>
        <div className="activity-main">
          <div className="prompt">{round.prompt}</div>
          <div className="visual">{round.visual}</div>
          <div className="choices">
            {round.choices.map((c) => (
              <button
                key={String(c.value)}
                className={[
                  'answer-bubble',
                  round.big ? 'big' : '',
                  wrong.includes(c.value) ? 'wrong' : '',
                  solved && c.value === round.answer ? 'right' : '',
                  hint && c.value === round.answer && !solved ? 'hint' : '',
                ].join(' ')}
                onClick={() => choose(c)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TopBar({ title, onExit, index, total }: { title: string; onExit: () => void; index?: number; total?: number }) {
  return (
    <div className="topbar">
      <button className="back" onClick={() => { stopSpeaking(); onExit(); }} aria-label="Back">⬅</button>
      <div className="title">{title}</div>
      <div className="dots">
        {total !== undefined && Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < (index ?? 0) ? 'dot done' : i === index ? 'dot now' : 'dot'} />
        ))}
      </div>
    </div>
  );
}
