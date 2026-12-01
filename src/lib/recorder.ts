// Microphone recording plus live transcription (browser) or file transcription (OpenAI).
import type { SttEngine } from './db';
import { isNative } from './platform';

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function recognitionCtor(): (new () => SpeechRecognitionLike) | undefined {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => SpeechRecognitionLike) | undefined;
}

/** Free on-device transcription: the phone's speech recognition in the app, the browser's elsewhere. */
export function browserSttAvailable() {
  return isNative || !!recognitionCtor();
}

/** Android app: transcribe with the phone's speech recognition (Google or Samsung). Restarts after pauses. */
async function startNativeRecognition(): Promise<Recording> {
  const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
  const perm = await SpeechRecognition.requestPermissions();
  if (perm.speechRecognition !== 'granted') throw new Error('Microphone permission was refused. Allow it in your phone’s app settings.');
  const { available } = await SpeechRecognition.available();
  if (!available) throw new Error('Speech recognition isn’t available on this phone. Switch transcription to OpenAI in Settings.');
  const started = performance.now();
  let committed = '';
  let current = '';
  let stopping = false;
  let listener: ((t: string) => void) | undefined;
  const text = () => `${committed} ${current}`.trim();
  const opts = { language: 'en-GB', partialResults: true, popup: false };
  const h1 = await SpeechRecognition.addListener('partialResults', (d) => {
    current = d.matches?.[0] ?? current;
    listener?.(text());
  });
  const h2 = await SpeechRecognition.addListener('listeningState', (d) => {
    if (d.status !== 'stopped') return;
    committed = text();
    current = '';
    if (!stopping) SpeechRecognition.start(opts).catch(() => {});
  });
  await SpeechRecognition.start(opts);
  return {
    onTranscript: (cb) => { listener = cb; },
    stop: async () => {
      stopping = true;
      await SpeechRecognition.stop().catch(() => {});
      await new Promise((r) => setTimeout(r, 600));
      await h1.remove();
      await h2.remove();
      return { blob: new Blob([]), transcript: text(), seconds: Math.round((performance.now() - started) / 1000) };
    },
  };
}

export interface Recording {
  stop: () => Promise<{ blob: Blob; transcript: string; seconds: number }>;
  onTranscript: (cb: (text: string) => void) => void;
}

export async function startRecording(engine: SttEngine): Promise<Recording> {
  if (isNative && engine === 'browser') return startNativeRecognition();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser can’t record audio.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start();
  const started = performance.now();

  let finalText = '';
  let interim = '';
  let listener: ((t: string) => void) | undefined;
  let recog: SpeechRecognitionLike | undefined;
  let stopping = false;
  const Ctor = engine === 'browser' ? recognitionCtor() : undefined;
  if (Ctor) {
    recog = new Ctor();
    recog.lang = 'en-GB';
    recog.continuous = true;
    recog.interimResults = true;
    recog.onresult = (e) => {
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      listener?.((finalText + interim).trim());
    };
    // Chrome ends recognition after silences; restart until we stop.
    recog.onend = () => { if (!stopping) try { recog!.start(); } catch { /* already started */ } };
    recog.onerror = () => {};
    recog.start();
  }

  return {
    onTranscript: (cb) => { listener = cb; },
    stop: () =>
      new Promise((resolve) => {
        stopping = true;
        recog?.stop();
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const seconds = Math.round((performance.now() - started) / 1000);
          // Give recognition a moment to deliver its last result.
          setTimeout(() => resolve({ blob: new Blob(chunks, { type: rec.mimeType }), transcript: (finalText + interim).trim(), seconds }), 600);
        };
        rec.stop();
      }),
  };
}

export async function transcribeOpenAI(blob: Blob, apiKey: string): Promise<string> {
  const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const form = new FormData();
  form.append('file', blob, `answer.${ext}`);
  form.append('model', 'gpt-4o-transcribe');
  form.append('language', 'en');
  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (res.status === 401) throw new Error('Your OpenAI key was rejected. Check it in Settings.');
  if (!res.ok) throw new Error(`Transcription failed (${res.status}).`);
  const data = (await res.json()) as { text?: string };
  return data.text ?? '';
}
