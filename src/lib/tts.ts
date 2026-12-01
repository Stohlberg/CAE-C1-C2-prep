// Text-to-speech for Listening tasks: neural voices (OpenAI) or the device's own voices.
// Device voices use whatever engine the phone or computer provides (e.g. Samsung TTS or
// Google TTS on Android, the system voices on Windows and Apple devices).
import { db, type VoiceEngine } from './db';
import { isNative } from './platform';

export type VoiceKind = 'female' | 'male';
export interface Line {
  voice: VoiceKind;
  text: string;
}

const NEURAL_VOICE: Record<VoiceKind, string> = { female: 'coral', male: 'ash' };
const ACCENT = 'Speak naturally at a normal conversational pace with a standard British English accent, as in a recorded English exam.';

async function hashKey(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Fetch (or load from cache) neural audio for one line. */
async function neuralClip(line: Line, apiKey: string): Promise<Blob> {
  const key = await hashKey(`v1|${NEURAL_VOICE[line.voice]}|${line.text}`);
  const cached = await db.audio.get(key);
  if (cached) return cached.blob;
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: NEURAL_VOICE[line.voice], input: line.text, instructions: ACCENT, response_format: 'mp3' }),
  });
  if (res.status === 401) throw new Error('Your OpenAI key was rejected. Check it in Settings, or switch to browser voices.');
  if (!res.ok) throw new Error(`Voice service error (${res.status}). Try again, or switch to browser voices in Settings.`);
  const blob = await res.blob();
  await db.audio.put({ key, blob });
  return blob;
}

export interface DeviceVoice {
  /** Browser: the voice name. Android app: the index in the engine's voice list. */
  id: string;
  name: string;
  lang: string;
}

let voiceCache: DeviceVoice[] | null = null;

function browserVoices(): DeviceVoice[] {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().map((v) => ({ id: v.name, name: v.name, lang: v.lang }));
}

const englishFirst = (list: DeviceVoice[]) =>
  list
    .filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en'))
    .sort((a, b) => (a.lang.replace('_', '-') === 'en-GB' ? -1 : 0) - (b.lang.replace('_', '-') === 'en-GB' ? -1 : 0) || a.name.localeCompare(b.name));

/** English voices offered by the device (Samsung/Google TTS on Android, system voices elsewhere). */
export async function loadDeviceVoices(): Promise<DeviceVoice[]> {
  if (voiceCache?.length) return voiceCache;
  if (isNative) {
    const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
    const { voices } = await TextToSpeech.getSupportedVoices();
    voiceCache = englishFirst(voices.map((v, i) => ({ id: String(i), name: v.name, lang: v.lang })));
    return voiceCache;
  }
  const now = browserVoices();
  if (now.length || !('speechSynthesis' in window)) return (voiceCache = englishFirst(now));
  return new Promise((resolve) => {
    const done = () => resolve((voiceCache = englishFirst(browserVoices())));
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}

export interface DeviceVoicePrefs {
  female?: string;
  male?: string;
}

function pickDeviceVoice(kind: VoiceKind, prefs: DeviceVoicePrefs, pool: DeviceVoice[]): DeviceVoice | undefined {
  const chosen = kind === 'female' ? prefs.female : prefs.male;
  if (chosen) {
    const v = pool.find((x) => x.id === chosen);
    if (v) return v;
  }
  const female = /female|woman|libby|sonia|mia|hazel|susan|kate|serena|martha|fiona|moira|tessa|karen|samantha/i;
  const male = /\bmale|\bman\b|ryan|thomas|george|daniel|arthur|oliver|alex|fred|rishi/i;
  const re = kind === 'female' ? female : male;
  return pool.find((v) => re.test(v.name) && !(kind === 'male' && /female/i.test(v.name))) ?? pool[kind === 'female' ? 0 : Math.min(1, pool.length - 1)];
}

async function speakDevice(line: Line, rate: number, prefs: DeviceVoicePrefs, signal: AbortSignal): Promise<void> {
  const pool = await loadDeviceVoices();
  const v = pickDeviceVoice(line.voice, prefs, pool);
  const other = pickDeviceVoice(line.voice === 'female' ? 'male' : 'female', prefs, pool);
  // If both speakers end up on the same voice (common on phones), separate them by pitch.
  const pitch = v && other && v.id === other.id ? (line.voice === 'female' ? 1.2 : 0.8) : 1;

  if (isNative) {
    const { TextToSpeech, QueueStrategy } = await import('@capacitor-community/text-to-speech');
    const onAbort = () => void TextToSpeech.stop();
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      await TextToSpeech.speak({ text: line.text, lang: v?.lang.replace('_', '-') ?? 'en-GB', rate, pitch, voice: v ? Number(v.id) : undefined, queueStrategy: QueueStrategy.Flush });
    } catch (e) {
      if (!signal.aborted) throw new Error(`Your phone’s voice engine reported an error: ${(e as Error).message}. Check Settings → Text-to-speech on your phone.`);
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
    return;
  }

  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) return reject(new Error('This browser has no built-in voices. Add an OpenAI key in Settings for natural voices.'));
    const u = new SpeechSynthesisUtterance(line.text);
    const sv = speechSynthesis.getVoices().find((x) => x.name === v?.id);
    if (sv) u.voice = sv;
    u.lang = sv?.lang ?? 'en-GB';
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => resolve();
    u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(new Error(`Speech error: ${e.error}`)));
    signal.addEventListener('abort', () => speechSynthesis.cancel(), { once: true });
    speechSynthesis.speak(u);
  });
}

function playBlob(blob: Blob, rate: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.playbackRate = rate;
    const done = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    a.onended = done;
    a.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Couldn’t play the audio.'));
    };
    signal.addEventListener('abort', () => { a.pause(); done(); }, { once: true });
    a.play().catch(reject);
  });
}

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((r) => {
    const t = setTimeout(r, ms);
    signal.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true });
  });

/** Play a script line by line. Neural audio is fetched up front so playback doesn't stall between speakers. */
export async function playScript(
  lines: Line[],
  opts: { engine: VoiceEngine; openaiKey: string; device?: DeviceVoicePrefs; rate?: number; signal: AbortSignal; onLine?: (i: number) => void },
): Promise<void> {
  const rate = opts.rate ?? 1;
  const useNeural = opts.engine === 'neural' && !!opts.openaiKey;
  const clips = useNeural ? await Promise.all(lines.map((l) => neuralClip(l, opts.openaiKey))) : [];
  for (let i = 0; i < lines.length; i++) {
    if (opts.signal.aborted) return;
    opts.onLine?.(i);
    if (useNeural) await playBlob(clips[i], rate, opts.signal);
    else await speakDevice(lines[i], rate, opts.device ?? {}, opts.signal);
    await pause(450, opts.signal);
  }
}

export function neuralAvailable(engine: VoiceEngine, openaiKey: string) {
  return engine === 'neural' && !!openaiKey;
}
