// Speech recognition (en-US) with graceful fallback to record-and-playback.
import { matchSpeech, MatchResult } from './match';

type Rec = any;
const SR: any = typeof window !== 'undefined'
  ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  : undefined;

export function recognitionSupported(): boolean {
  return !!SR && navigator.onLine;
}

export interface ListenOutcome {
  result: MatchResult | 'unsupported' | 'silent';
  heard: string[];
  recordingUrl?: string;
}

async function startRecorder(): Promise<{ stop: () => Promise<string | undefined> } | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.start();
    return {
      stop: () => new Promise((res) => {
        mr.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          res(chunks.length ? URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })) : undefined);
        };
        try { mr.stop(); } catch { res(undefined); }
      }),
    };
  } catch {
    return null;
  }
}

/** Listen once for the target. Also records audio so she can hear herself. */
export async function listenFor(target: string, strictness = 1, maxMs = 6000): Promise<ListenOutcome> {
  const recorder = await startRecorder();
  if (!recognitionSupported()) {
    await new Promise((r) => setTimeout(r, 3000));
    const url = await recorder?.stop();
    return { result: 'unsupported', heard: [], recordingUrl: url };
  }
  return new Promise((resolve) => {
    const rec: Rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    let finished = false;
    const finish = async (out: Omit<ListenOutcome, 'recordingUrl'>) => {
      if (finished) return;
      finished = true;
      try { rec.abort(); } catch { /* ignore */ }
      const url = await recorder?.stop();
      resolve({ ...out, recordingUrl: url });
    };
    rec.onresult = (e: any) => {
      const alts: string[] = [];
      for (let i = 0; i < e.results.length; i++)
        for (let j = 0; j < e.results[i].length; j++) alts.push(e.results[i][j].transcript);
      finish({ result: matchSpeech(alts, target, strictness), heard: alts });
    };
    rec.onerror = (e: any) => {
      if (e.error === 'network' || e.error === 'not-allowed' || e.error === 'service-not-allowed')
        finish({ result: 'unsupported', heard: [] });
      else finish({ result: 'silent', heard: [] });
    };
    rec.onend = () => finish({ result: 'silent', heard: [] });
    setTimeout(() => finish({ result: 'silent', heard: [] }), maxMs);
    try { rec.start(); } catch { finish({ result: 'unsupported', heard: [] }); }
  });
}
