import { useEffect, useState } from 'react';
import { Gugu } from '../art/Gugu';
import { TopBar } from '../components/QuizRunner';
import { LETTER_SOUNDS, PHONICS_ORDER } from '../data/phonics';
import { sayLetterWithWord, speak, stopSpeaking } from '../services/speech';
import { pickWords, WordState } from '../services/adaptive';
import { sentenceFor } from '../data/dolch';

/** Free play: tap a letter to hear its sound and example word. */
export function SoundBoard({ onExit, onTap }: { onExit: () => void; onTap: () => void }) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => { speak('Tap a letter to hear its sound!'); return () => stopSpeaking(); }, []);
  const tap = async (l: string) => {
    setActive(l);
    onTap();
    await sayLetterWithWord(l);
  };
  return (
    <div className="activity">
      <TopBar title="Sound Board" onExit={onExit} />
      <div className="soundboard">
        {PHONICS_ORDER.map((l) => (
          <button key={l} className={`sb-letter ${active === l ? 'active' : ''}`} onClick={() => tap(l)}>
            <span className="sb-char">{l}</span>
            <span className="sb-pic">{LETTER_SOUNDS[l].emoji}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Sight-word flashcards: word shown, spoken, used in a sentence. */
export function Flashcards({ list, words, onExit, onDone }: {
  list: string[]; words: Record<string, WordState>; onExit: () => void; onDone: () => void;
}) {
  const [deck] = useState(() => pickWords(list, words, 6));
  const [i, setI] = useState(0);
  const w = deck[i];
  const present = async () => {
    await speak(w);
    await speak(sentenceFor(w));
    await speak(w);
  };
  useEffect(() => { present(); return () => stopSpeaking(); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="activity">
      <TopBar title="Word Cards" onExit={onExit} index={i} total={deck.length} />
      <div className="activity-body">
        <div className="activity-gugu" onClick={present}><Gugu size={200} /><button className="speaker">🔊</button></div>
        <div className="activity-main">
          <div className="flashcard" onClick={present}>
            <div className="word huge">{w}</div>
            <div className="sentence">{sentenceFor(w).split(' ').map((t, k) => (
              <span key={k} className={t.replace(/[^a-zA-Z]/g, '').toLowerCase() === w.toLowerCase() ? 'hl' : ''}>{t} </span>
            ))}</div>
          </div>
          <button className="big-button" onClick={() => (i + 1 >= deck.length ? onDone() : setI(i + 1))}>
            {i + 1 >= deck.length ? 'Done! 🎉' : 'Next ➡️'}
          </button>
        </div>
      </div>
    </div>
  );
}
