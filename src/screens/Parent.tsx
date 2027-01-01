import { useRef, useState } from 'react';
import { Gugu } from '../art/Gugu';
import { TopBar } from '../components/QuizRunner';
import { Progress, SkillId, exportProgress, importProgress, defaultProgress } from '../services/progress';
import { isMastered } from '../services/adaptive';
import { PREK_WORDS, K_WORDS } from '../data/dolch';
import { speak } from '../services/speech';
import { recognitionSupported } from '../services/listen';

const SKILL_NAMES: Record<SkillId, string> = {
  counting: 'Counting 21–100', addition: 'Addition', subtraction: 'Subtraction',
  letters: 'Letter Sounds', sightwords: 'Sight Words', pronounce: 'Pronunciation',
};
const MAX: Record<SkillId, number> = { counting: 4, addition: 3, subtraction: 3, letters: 5, sightwords: 4, pronounce: 3 };

/** Hold-for-3-seconds gate so little fingers don't wander in. */
export function ParentGate({ onPass, onExit }: { onPass: () => void; onExit: () => void }) {
  const [pct, setPct] = useState(0);
  const timer = useRef<number>();
  const start = () => {
    const t0 = Date.now();
    timer.current = window.setInterval(() => {
      const p = Math.min(100, ((Date.now() - t0) / 3000) * 100);
      setPct(p);
      if (p >= 100) { clearInterval(timer.current); onPass(); }
    }, 50);
  };
  const stop = () => { clearInterval(timer.current); setPct(0); };
  return (
    <div className="activity">
      <TopBar title="Grown-ups only" onExit={onExit} />
      <div className="gate">
        <p>Press and hold the button for 3 seconds.</p>
        <button className="hold" onPointerDown={start} onPointerUp={stop} onPointerLeave={stop}
          style={{ background: `linear-gradient(90deg, #ffd43b ${pct}%, #fff ${pct}%)` }}>
          Hold 🔒
        </button>
      </div>
    </div>
  );
}

export function ParentArea({ progress, setProgress, onExit }: {
  progress: Progress; setProgress: (p: Progress) => void; onExit: () => void;
}) {
  const s = progress.settings;
  const update = (patch: Partial<typeof s>) => setProgress({ ...progress, settings: { ...s, ...patch } });
  const setLevel = (k: SkillId, level: number) =>
    setProgress({ ...progress, skills: { ...progress.skills, [k]: { level, recent: [], missStreak: 0 } } });
  const mastered = (list: string[]) => list.filter((w) => isMastered(progress.words[w])).length;
  const hard = Object.entries(progress.hardWords).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const fileRef = useRef<HTMLInputElement>(null);


  return (
    <div className="activity parent">
      <TopBar title="Parent Area" onExit={onExit} />
      <div className="parent-grid">
        <section>
          <h2>Progress</h2>
          <p>🦪 Pearls: <b>{progress.pearls}</b> · Stickers: <b>{progress.stickers.length}</b></p>
          <table>
            <thead><tr><th>Skill</th><th>Level</th><th>Start level</th></tr></thead>
            <tbody>
              {(Object.keys(SKILL_NAMES) as SkillId[]).map((k) => (
                <tr key={k}>
                  <td>{SKILL_NAMES[k]}</td>
                  <td>{progress.skills[k].level} / {MAX[k]}</td>
                  <td>
                    <select value={progress.skills[k].level} onChange={(e) => setLevel(k, +e.target.value)}>
                      {Array.from({ length: MAX[k] }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Sight words mastered: Pre-K <b>{mastered(PREK_WORDS)}/40</b>, K <b>{mastered(K_WORDS)}/52</b></p>
          <h3>Words to practice</h3>
          <p className="hard">{hard.length ? hard.map(([w, n]) => <span key={w}>{w} ({n})</span>) : 'None yet 🎉'}</p>
        </section>
        <section>
          <h2>Settings</h2>
          <h3>Subjects</h3>
          {(Object.keys(SKILL_NAMES) as SkillId[]).map((k) => (
            <label key={k} className="row">
              <input type="checkbox" checked={s.enabled[k]}
                onChange={(e) => update({ enabled: { ...s.enabled, [k]: e.target.checked } })} />
              {SKILL_NAMES[k]}
            </label>
          ))}
          <h3>Voice speed</h3>
          <input type="range" min={0.6} max={1.1} step={0.05} value={s.ttsRate}
            onChange={(e) => update({ ttsRate: +e.target.value })} />
          <button onClick={() => speak('Hi Aarna! I am Gugu the Narwhal.', { rate: s.ttsRate })}>Test voice</button>
          <h3>Pronunciation checking</h3>
          <select value={s.strictness} onChange={(e) => update({ strictness: +e.target.value as 0 | 1 | 2 })}>
            <option value={0}>Very lenient</option>
            <option value={1}>Normal</option>
            <option value={2}>Strict</option>
          </select>
          <p className="note">Speech recognition: {recognitionSupported() ? '✅ available' : '⚠️ unavailable (offline or unsupported browser)'}</p>
          <h3>Backup</h3>
          <button onClick={() => exportProgress(progress)}>Export progress</button>
          <button onClick={() => fileRef.current?.click()}>Import progress</button>
          <input ref={fileRef} type="file" accept="application/json" hidden
            onChange={async (e) => { const f = e.target.files?.[0]; if (f) setProgress(await importProgress(f)); }} />
          <button className="danger" onClick={() => confirm('Reset all progress?') && setProgress(defaultProgress())}>Reset</button>
        </section>
      </div>
      <div className="parent-gugu"><Gugu size={120} /></div>
    </div>
  );
}
