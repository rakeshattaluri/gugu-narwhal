import { ReactNode, useEffect, useRef, useState } from 'react';
import { Gugu, Mood } from '../art/Gugu';
import { speak, stopSpeaking } from '../services/speech';
import { listenFor, recognitionSupported } from '../services/listen';
import { pick, TopBar } from './QuizRunner';

export interface SpeakRound {
  prompt: string;       // "Say this word!"
  model: string;        // what Gugu says as the example
  target: string;       // what Aarna should say
  display: ReactNode;   // word / picture shown
  segments?: string[];  // sound-by-sound modeling, e.g. ['c','a','t']
  wordKey?: string;
}

interface Props {
  makeRound: () => SpeakRound;
  rounds: number;
  strictness: 0 | 1 | 2;
  onAnswer: (correct: boolean, round: SpeakRound, firstTry: boolean) => void;
  onDone: () => void;
  onExit: () => void;
  title: string;
}

type Phase = 'intro' | 'ready' | 'listening' | 'feedback';

/** Listen-and-say runner: Gugu models, Aarna taps the mic shell, speech recognition checks it. */
export function SpeakRunner({ makeRound, rounds, strictness, onAnswer, onDone, onExit, title }: Props) {
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState<SpeakRound>(() => makeRound());
  const [phase, setPhase] = useState<Phase>('intro');
  const [tries, setTries] = useState(0);
  const [mood, setMood] = useState<Mood>('idle');
  const [recording, setRecording] = useState<string | undefined>();
  const [message, setMessage] = useState('');
  const alive = useRef(true);

  useEffect(() => () => { alive.current = false; stopSpeaking(); }, []);

  const model = async (r = round) => {
    await speak(r.prompt);
    await speak(r.model, { rate: 0.75 });
    if (alive.current) setPhase('ready');
  };

  useEffect(() => { setPhase('intro'); model(round); }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = async () => {
    await new Promise((r) => setTimeout(r, 500));
    if (index + 1 >= rounds) return onDone();
    setIndex(index + 1);
    setTries(0);
    setRecording(undefined);
    setMessage('');
    setMood('idle');
    setRound(makeRound());
  };

  const slowModel = async () => {
    if (round.segments) {
      for (const s of round.segments) await speak(s, { rate: 0.6 });
    }
    await speak(round.model, { rate: 0.65 });
  };

  const listen = async () => {
    if (phase !== 'ready') return;
    stopSpeaking();
    setPhase('listening');
    setMessage('Listening… 👂');
    const out = await listenFor(round.target, strictness);
    if (!alive.current) return;
    setRecording(out.recordingUrl);
    setPhase('feedback');

    if (out.result === 'unsupported') {
      setMessage('Listen to yourself! 🎧');
      await speak('Let us listen to you!');
      if (out.recordingUrl) await playUrl(out.recordingUrl);
      await speak('And here is Gugu.');
      await speak(round.model, { rate: 0.75 });
      onAnswer(true, round, tries === 0);
      setMood('happy');
      await speak('Great practice!');
      return next();
    }

    if (out.result === 'match') {
      setMood('happy');
      setMessage('🎉 You said it!');
      onAnswer(true, round, tries === 0);
      await speak(`${pick(['Yes!', 'Perfect!', 'Wonderful!', 'You said it!'])} ${round.model}! Great job, Aarna!`);
      return next();
    }

    const t = tries + 1;
    setTries(t);
    if (t === 1) onAnswer(false, round, true);
    setMood('thinking');
    if (out.result === 'silent') {
      setMessage('I did not hear you 🙉');
      await speak('I did not hear you. Tap the shell and say it loud and proud!');
      setPhase('ready');
      return;
    }
    if (t >= 3) {
      setMessage('Good trying! 💖');
      await speak(`Good trying, Aarna! It is ${round.model}. We will practice it again later.`);
      return next();
    }
    setMessage(out.result === 'close' ? 'So close! 🌟' : "Let's try together 💫");
    await speak(out.result === 'close' ? 'So close! Listen carefully.' : 'Let us say it together. Listen.');
    await slowModel();
    await speak('Your turn!');
    if (alive.current) setPhase('ready');
  };

  return (
    <div className="activity">
      <TopBar title={title} onExit={onExit} index={index} total={rounds} />
      <div className="activity-body">
        <div className="activity-gugu" onClick={() => phase === 'ready' && model()}>
          <Gugu mood={mood} size={200} />
          <button className="speaker" aria-label="Hear again">🔊</button>
        </div>
        <div className="activity-main">
          <div className="prompt">{round.prompt}</div>
          <div className="visual speak-display">{round.display}</div>
          <button
            className={`mic-shell ${phase === 'listening' ? 'listening' : ''} ${phase !== 'ready' && phase !== 'listening' ? 'disabled' : ''}`}
            onClick={listen}
            aria-label="Tap and speak"
          >
            🐚<span>{phase === 'listening' ? 'Listening…' : 'Tap & Say'}</span>
          </button>
          <div className="speak-message">
            {message}
            {recording && (
              <button className="play-me" onClick={() => playUrl(recording)}>▶️ Hear me</button>
            )}
          </div>
          {!recognitionSupported() && <div className="note">Offline: Gugu will play back your voice.</div>}
        </div>
      </div>
    </div>
  );
}

function playUrl(url: string): Promise<void> {
  return new Promise((res) => {
    const a = new Audio(url);
    a.onended = () => res();
    a.onerror = () => res();
    a.play().catch(() => res());
  });
}
