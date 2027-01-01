import { useEffect, useMemo, useRef, useState } from "react";
import { Gugu } from './art/Gugu';
import { Activity, ALL_ACTIVITIES, ZONES, Zone, sightList } from './activities';
import { QuizRunner, TopBar } from './components/QuizRunner';
import { SpeakRunner } from './components/SpeakRunner';
import { Flashcards, SoundBoard } from './screens/FreePlay';
import { ParentArea, ParentGate } from './screens/Parent';
import { Progress, load, save } from './services/progress';
import { recordAnswer, recordWord, shuffle, today } from './services/adaptive';
import { setRate, speak, stopSpeaking } from './services/speech';

const STICKERS = ['🐠', '🐙', '🦀', '🐢', '🐬', '🐳', '🦈', '🪼', '🦑', '🐡', '🦞', '🦭', '🐧', '🐚', '⭐', '🪸', '🦐', '🐋', '🧜‍♀️', '🌈'];
const PEARLS_PER_STICKER = 10;
const ROUNDS = 5;

type Screen =
  | { name: 'home' }
  | { name: 'zone'; zone: Zone }
  | { name: 'activity'; activity: Activity; rounds: number; queue?: Activity[] }
  | { name: 'celebrate'; next?: Screen; newSticker?: string }
  | { name: 'stickers' }
  | { name: 'gate' }
  | { name: 'parent' };

export default function App() {
  const [progress, setProgressState] = useState<Progress>(load);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [started, setStarted] = useState(false);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const setProgress = (p: Progress) => { progressRef.current = p; setProgressState(p); save(p); };
  useEffect(() => setRate(progress.settings.ttsRate), [progress.settings.ttsRate]);

  const enabledActivities = useMemo(
    () => ALL_ACTIVITIES.filter((a) => progress.settings.enabled[a.skill]),
    [progress.settings.enabled],
  );

  const home = () => { stopSpeaking(); setScreen({ name: 'home' }); };

  /** Award pearls / update adaptive level / track words. */
  const handleAnswer = (a: Activity, correct: boolean, wordKey: string | undefined, firstTry: boolean) => {
    setProgressState((prev) => {
      const max = a.maxLevel;
      let p: Progress = { ...prev };
      if (firstTry) p.skills = { ...p.skills, [a.skill]: recordAnswer(p.skills[a.skill], correct, max) };
      if (correct) p.pearls += 1;
      if (wordKey && firstTry) {
        p.words = { ...p.words, [wordKey]: recordWord(p.words[wordKey], correct) };
        if (!correct) p.hardWords = { ...p.hardWords, [wordKey]: (p.hardWords[wordKey] ?? 0) + 1 };
      }
      save(p); progressRef.current = p;
      return p;
    });
  };

  const finishActivity = (queue?: Activity[]) => {
    const cur = progressRef.current;
    // Sticker for every 10 pearls earned
    let newSticker: string | undefined;
    const earned = Math.floor(cur.pearls / PEARLS_PER_STICKER);
    const p: Progress = { ...cur };
    if (earned > cur.stickers.length && cur.stickers.length < STICKERS.length) {
      newSticker = STICKERS[cur.stickers.length];
      p.stickers = [...cur.stickers, newSticker];
    }
    const next: Screen | undefined = queue && queue.length
      ? { name: 'activity', activity: queue[0], rounds: 3, queue: queue.slice(1) }
      : undefined;
    if (!next && queue) p.lastAdventure = today();
    setProgress(p);
    setScreen({ name: 'celebrate', next, newSticker });
  };

  const startAdventure = () => {
    // one activity from each of 4 different enabled zones
    const byZone = ZONES.map((z) => z.activities.filter((a) => a.kind !== 'free' && progress.settings.enabled[a.skill]))
      .filter((l) => l.length);
    const picks = shuffle(byZone).slice(0, 4).map((l) => shuffle(l)[0]);
    if (!picks.length) return;
    setScreen({ name: 'activity', activity: picks[0], rounds: 3, queue: picks.slice(1) });
  };

  if (!started) return <Splash onStart={() => { setStarted(true); speak('Hi Aarna! I am Gugu the Narwhal. Let us play and learn under the sea!'); }} />;

  switch (screen.name) {
    case 'home':
      return <Home progress={progress} onZone={(zone) => setScreen({ name: 'zone', zone })}
        onAdventure={startAdventure} onStickers={() => setScreen({ name: 'stickers' })}
        onParent={() => setScreen({ name: 'gate' })} />;
    case 'zone': {
      const acts = screen.zone.activities.filter((a) => enabledActivities.includes(a));
      return <ZoneScreen zone={screen.zone} activities={acts} onExit={home}
        onPick={(a) => setScreen({ name: 'activity', activity: a, rounds: ROUNDS })} />;
    }
    case 'activity': {
      const a = screen.activity;
      const ctx = { level: progress.skills[a.skill].level, words: progress.words };
      const exit = home;
      const done = () => finishActivity(screen.queue);
      const key = a.id + (screen.queue?.length ?? 'x');
      if (a.kind === 'free') {
        if (a.screen === 'soundboard') return <SoundBoard key={key} onExit={exit} onTap={() => {}} />;
        return <Flashcards key={key} list={sightList(ctx.level)} words={progress.words} onExit={exit} onDone={done} />;
      }
      if (a.kind === 'quiz')
        return <QuizRunner key={key} title={a.title} rounds={screen.rounds} makeRound={() => a.make({ level: progress.skills[a.skill].level, words: progress.words })}
          onAnswer={(c, r, f) => handleAnswer(a, c, r.wordKey, f)} onDone={done} onExit={exit} />;
      return <SpeakRunner key={key} title={a.title} rounds={screen.rounds} strictness={progress.settings.strictness}
        makeRound={() => a.make({ level: progress.skills[a.skill].level, words: progress.words })}
        onAnswer={(c, r, f) => {
          handleAnswer(a, c, r.wordKey, f);
          if (!c && a.skill === 'pronounce') setProgressState((p) => { const q = { ...p, hardWords: { ...p.hardWords, [r.target]: (p.hardWords[r.target] ?? 0) + 1 } }; save(q); progressRef.current = q; return q; });
        }}
        onDone={done} onExit={exit} />;
    }
    case 'celebrate':
      return <Celebrate pearls={progress.pearls} sticker={screen.newSticker} hasNext={!!screen.next}
        onNext={() => setScreen(screen.next ?? { name: 'home' })} />;
    case 'stickers':
      return <StickerBook stickers={progress.stickers} pearls={progress.pearls} onExit={home} />;
    case 'gate':
      return <ParentGate onPass={() => setScreen({ name: 'parent' })} onExit={home} />;
    case 'parent':
      return <ParentArea progress={progress} setProgress={setProgress} onExit={home} />;
  }
}

function Splash({ onStart }: { onStart: () => void }) {
  // A tap is required before the browser allows audio, so we start with a big "Play" button.
  return (
    <div className="splash" onClick={onStart}>
      <Bubbles />
      <h1>Aarna's Adventures<br />with Gugu</h1>
      <div className="float"><Gugu mood="happy" size={340} /></div>
      <button className="big-button play">▶ Play</button>
    </div>
  );
}

function Home({ progress, onZone, onAdventure, onStickers, onParent }: {
  progress: Progress; onZone: (z: Zone) => void; onAdventure: () => void; onStickers: () => void; onParent: () => void;
}) {
  const doneToday = progress.lastAdventure === today();
  return (
    <div className="home">
      <Bubbles />
      <div className="home-top">
        <button className="pearl-count" onClick={onStickers}>🦪 {progress.pearls} · 📒 {progress.stickers.length}</button>
        <button className="parent-btn" onClick={onParent} aria-label="Parents">⚙️</button>
      </div>
      <div className="home-center">
        <div className="float" onClick={() => speak('Hi Aarna! Where shall we swim today?')}><Gugu size={260} /></div>
        <button className={`big-button adventure ${doneToday ? 'done' : ''}`} onClick={onAdventure}>
          {doneToday ? '⭐ Another Adventure!' : "🌟 Today's Adventure"}
        </button>
      </div>
      <div className="zones">
        {ZONES.map((z) => (
          <button key={z.id} className="zone" style={{ background: z.color }}
            onClick={() => { speak(z.name); onZone(z); }}>
            <span className="zone-emoji">{z.emoji}</span>
            <span>{z.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ZoneScreen({ zone, activities, onPick, onExit }: {
  zone: Zone; activities: Activity[]; onPick: (a: Activity) => void; onExit: () => void;
}) {
  return (
    <div className="activity zone-screen" style={{ ['--zone' as string]: zone.color }}>
      <TopBar title={`${zone.emoji} ${zone.name}`} onExit={onExit} />
      <div className="activity-list">
        {activities.map((a) => (
          <button key={a.id} className="activity-card" onClick={() => onPick(a)}>
            <span className="act-emoji">{a.emoji}</span>
            <span>{a.title}</span>
          </button>
        ))}
        {!activities.length && <p>This zone is turned off in the parent area.</p>}
      </div>
    </div>
  );
}

function Celebrate({ pearls, sticker, hasNext, onNext }: { pearls: number; sticker?: string; hasNext: boolean; onNext: () => void }) {
  useEffect(() => {
    speak(sticker ? `Hooray Aarna! You earned a new sticker!` : hasNext ? 'Great job! On to the next one!' : 'Hooray! You did it, Aarna!');
  }, [sticker, hasNext]);
  return (
    <div className="celebrate" onClick={onNext}>
      <Confetti />
      <div className="spin"><Gugu mood="happy" size={300} /></div>
      <h1>{sticker ? <>New sticker! <span className="sticker-big">{sticker}</span></> : 'Hooray!'}</h1>
      <p>🦪 {pearls} pearls</p>
      <button className="big-button">{hasNext ? 'Next ➡️' : 'Home 🏠'}</button>
    </div>
  );
}

function StickerBook({ stickers, pearls, onExit }: { stickers: string[]; pearls: number; onExit: () => void }) {
  useEffect(() => { speak(`You have ${stickers.length} stickers!`); }, [stickers.length]);
  const toNext = PEARLS_PER_STICKER - (pearls % PEARLS_PER_STICKER);
  return (
    <div className="activity">
      <TopBar title="📒 My Sticker Book" onExit={onExit} />
      <p className="sticker-hint">{toNext} more pearls for the next sticker!</p>
      <div className="sticker-grid">
        {STICKERS.map((s, i) => (
          <div key={i} className={`sticker ${i < stickers.length ? 'got' : ''}`}>{i < stickers.length ? s : '?'}</div>
        ))}
      </div>
    </div>
  );
}

function Bubbles() {
  return (
    <div className="bubbles" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 7.3) % 100}%`, animationDelay: `${(i * 1.7) % 9}s`, width: 10 + (i % 4) * 8, height: 10 + (i % 4) * 8 }} />
      ))}
    </div>
  );
}

function Confetti() {
  const colors = ['#ff7aa2', '#ffab5e', '#ffe45e', '#7ee081', '#5cb8ff', '#b48cff', '#ffd43b'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 2.5) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 10) * 0.12}s` }} />
      ))}
    </div>
  );
}
