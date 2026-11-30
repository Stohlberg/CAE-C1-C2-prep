import Dexie, { type Table } from 'dexie';
import type { ExamId, PaperId } from './exam';
import type { WritingFeedback, SpeakingFeedback } from './claude';
import type { PracticeSet, SetKind, Level } from '../data/practice';
import type { Card } from 'ts-fsrs';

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

export interface Attempt {
  id?: number;
  setId: string;
  kind: SetKind;
  level: Level;
  at: string; // ISO
  correct: number;
  total: number;
}

export interface StudyCard {
  id: string;
  front: string;
  answers: string[];
  note: string;
  tag: string;
  source: 'seed' | 'mistake' | 'own';
  createdAt: string;
  /** Next review time (ms), duplicated from `fsrs.due` for indexing. */
  due: number;
  fsrs: Card;
  /** Date (YYYY-MM-DD) the card was first studied, if it has been. */
  introduced?: string;
}

export interface ReviewEntry {
  id?: number;
  cardId: string;
  at: string;
  date: string;
  rating: number;
  wasNew: boolean;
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
  sets!: Table<PracticeSet, string>;
  attempts!: Table<Attempt, number>;
  cards!: Table<StudyCard, string>;
  reviews!: Table<ReviewEntry, number>;
  constructor() {
    super('proficio');
    this.version(1).stores({ kv: 'key', days: 'date', audio: 'key' });
    this.version(2).stores({
      kv: 'key', days: 'date', audio: 'key',
      sets: 'id, kind, level, source',
      attempts: '++id, setId, kind, level, at',
      cards: 'id, due, source, introduced',
      reviews: '++id, cardId, date',
    });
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
  const sets = await db.sets.where('source').equals('ai').toArray();
  const attempts = await db.attempts.toArray();
  const cards = await db.cards.toArray();
  const reviews = await db.reviews.toArray();
  return JSON.stringify({ app: 'proficio', version: 2, exportedAt: new Date().toISOString(), kv, days, sets, attempts, cards, reviews }, null, 2);
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  if (data?.app !== 'proficio' || !Array.isArray(data.kv) || !Array.isArray(data.days)) {
    throw new Error('This file isn’t a Proficio backup.');
  }
  const reviveCard = (c: StudyCard): StudyCard => ({
    ...c,
    fsrs: { ...c.fsrs, due: new Date(c.fsrs.due), last_review: c.fsrs.last_review ? new Date(c.fsrs.last_review) : undefined },
  });
  await db.transaction('rw', [db.kv, db.days, db.sets, db.attempts, db.cards, db.reviews], async () => {
    for (const r of data.kv as KV[]) if (r.key !== 'settings') await db.kv.put(r);
    await db.days.clear();
    await db.days.bulkPut(data.days as DayLog[]);
    if (Array.isArray(data.sets)) await db.sets.bulkPut(data.sets as PracticeSet[]);
    if (Array.isArray(data.attempts)) { await db.attempts.clear(); await db.attempts.bulkPut(data.attempts as Attempt[]); }
    if (Array.isArray(data.cards)) { await db.cards.clear(); await db.cards.bulkPut((data.cards as StudyCard[]).map(reviveCard)); }
    if (Array.isArray(data.reviews)) { await db.reviews.clear(); await db.reviews.bulkPut(data.reviews as ReviewEntry[]); }
  });
}

export async function resetAll(): Promise<void> {
  await db.transaction('rw', [db.kv, db.days, db.audio, db.sets, db.attempts, db.cards, db.reviews], async () => {
    const settings = await db.kv.get('settings');
    await db.kv.clear();
    await db.days.clear();
    await db.audio.clear();
    await db.sets.clear();
    await db.attempts.clear();
    await db.cards.clear();
    await db.reviews.clear();
    if (settings) await db.kv.put(settings);
  });
}
