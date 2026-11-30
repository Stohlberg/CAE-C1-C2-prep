import Dexie, { type Table } from 'dexie';
import type { ExamId, PaperId } from './exam';
import type { WritingFeedback, SpeakingFeedback } from './claude';

export type VoiceEngine = 'neural' | 'browser';
export type SttEngine = 'browser' | 'openai';
export type ClaudeModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5';

export interface Settings {
  claudeKey: string;
  claudeModel: ClaudeModel;
  openaiKey: string;
  voiceEngine: VoiceEngine;
  /** Device voice names chosen for the female and male speaker ('' = automatic). */
  deviceVoiceFemale: string;
  deviceVoiceMale: string;
  sttEngine: SttEngine;
}

export const DEFAULT_SETTINGS: Settings = {
  claudeKey: '',
  claudeModel: 'claude-opus-5-5',
  openaiKey: '',
  voiceEngine: 'neural',
  deviceVoiceFemale: '',
  deviceVoiceMale: '',
  sttEngine: 'browser',
};

export interface PaperEstimate {
  score: number;
  /** ± range (one standard deviation). */
  range: number;
  source: 'adaptive' | 'claude' | 'self' | 'skipped';
}

export interface PlacementResult {
  completedAt: string;
  scores: Record<PaperId, PaperEstimate>;
  writing?: { text: string; feedback?: WritingFeedback; selfScores?: number[] };
  speaking?: { transcript: string; feedback?: SpeakingFeedback; selfScores?: number[] };
  constraints: { daysPerWeek: number; minutesPerDay: number; weeks: number; examDate?: string };
  ambition: 'pass' | 'gradeA';
}

export interface Plan {
  exam: ExamId;
  target: number;
  startISO: string;
  examDateISO: string;
  weeks: number;
  daysPerWeek: number;
  minutesPerDay: number;
  createdAt: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  done: string[]; // block ids
  minutes: number;
}

interface KV {
  key: string;
  value: unknown;
}

interface AudioEntry {
  key: string;
  blob: Blob;
}

class AppDB extends Dexie {
  kv!: Table<KV, string>;
  days!: Table<DayLog, string>;
  audio!: Table<AudioEntry, string>;
  constructor() {
    super('proficio');
    this.version(1).stores({ kv: 'key', days: 'date', audio: 'key' });
  }
}

export const db = new AppDB();

export async function getKV<T>(key: string, fallback: T): Promise<T> {
  const row = await db.kv.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setKV<T>(key: string, value: T): Promise<void> {
  await db.kv.put({ key, value });
}

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...(await getKV<Partial<Settings>>('settings', {})) };
}

export function todayISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Everything except cached audio, for the backup file. */
export async function exportData(): Promise<string> {
  const kv = (await db.kv.toArray()).filter((r) => r.key !== 'settings');
  const days = await db.days.toArray();
  return JSON.stringify({ app: 'proficio', version: 1, exportedAt: new Date().toISOString(), kv, days }, null, 2);
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  if (data?.app !== 'proficio' || !Array.isArray(data.kv) || !Array.isArray(data.days)) {
    throw new Error('This file isn’t a Proficio backup.');
  }
  await db.transaction('rw', db.kv, db.days, async () => {
    for (const r of data.kv as KV[]) if (r.key !== 'settings') await db.kv.put(r);
    await db.days.clear();
    await db.days.bulkPut(data.days as DayLog[]);
  });
}

export async function resetAll(): Promise<void> {
  await db.transaction('rw', db.kv, db.days, db.audio, async () => {
    const settings = await db.kv.get('settings');
    await db.kv.clear();
    await db.days.clear();
    await db.audio.clear();
    if (settings) await db.kv.put(settings);
  });
}
