// Official exam structure (Cambridge English, format unchanged since 2015/2013).
export type ExamId = 'C1' | 'C2';
export type PaperId = 'reading' | 'use' | 'writing' | 'listening' | 'speaking';

export const PAPERS: { id: PaperId; name: string; short: string }[] = [
  { id: 'reading', name: 'Reading', short: 'Reading' },
  { id: 'use', name: 'Use of English', short: 'Use of English' },
  { id: 'writing', name: 'Writing', short: 'Writing' },
  { id: 'listening', name: 'Listening', short: 'Listening' },
  { id: 'speaking', name: 'Speaking', short: 'Speaking' },
];

export interface PartSpec {
  paper: 'readingUse' | 'writing' | 'listening' | 'speaking';
  part: number;
  task: string;
  questions?: number;
  words?: [number, number];
}

export interface ExamSpec {
  id: ExamId;
  name: string;
  /** Cambridge English Scale range reported on the certificate. */
  reportRange: [number, number];
  /** Pass mark for the exam's own level, and grade A threshold. */
  pass: number;
  gradeA: number;
  parts: PartSpec[];
}

export const EXAMS: Record<ExamId, ExamSpec> = {
  C1: {
    id: 'C1',
    name: 'C1 Advanced',
    reportRange: [160, 210],
    pass: 180,
    gradeA: 200,
    parts: [
      { paper: 'readingUse', part: 1, task: 'Multiple-choice cloze', questions: 8 },
      { paper: 'readingUse', part: 2, task: 'Open cloze', questions: 8 },
      { paper: 'readingUse', part: 3, task: 'Word formation', questions: 8 },
      { paper: 'readingUse', part: 4, task: 'Key word transformation (3–6 words)', questions: 6 },
      { paper: 'readingUse', part: 5, task: 'Multiple choice, long text', questions: 6 },
      { paper: 'readingUse', part: 6, task: 'Cross-text multiple matching', questions: 4 },
      { paper: 'readingUse', part: 7, task: 'Gapped text (paragraphs)', questions: 6 },
      { paper: 'readingUse', part: 8, task: 'Multiple matching', questions: 10 },
      { paper: 'writing', part: 1, task: 'Essay (compulsory)', words: [220, 260] },
      { paper: 'writing', part: 2, task: 'Email/letter, proposal, report or review', words: [220, 260] },
      { paper: 'listening', part: 1, task: 'Multiple choice, 3 short extracts', questions: 6 },
      { paper: 'listening', part: 2, task: 'Sentence completion', questions: 8 },
      { paper: 'listening', part: 3, task: 'Multiple choice, interview', questions: 6 },
      { paper: 'listening', part: 4, task: 'Multiple matching, 5 speakers', questions: 10 },
      { paper: 'speaking', part: 1, task: 'Interview' },
      { paper: 'speaking', part: 2, task: 'Long turn: compare pictures (1 min)' },
      { paper: 'speaking', part: 3, task: 'Collaborative task' },
      { paper: 'speaking', part: 4, task: 'Discussion' },
    ],
  },
  C2: {
    id: 'C2',
    name: 'C2 Proficiency',
    reportRange: [180, 230],
    pass: 200,
    gradeA: 220,
    parts: [
      { paper: 'readingUse', part: 1, task: 'Multiple-choice cloze', questions: 8 },
      { paper: 'readingUse', part: 2, task: 'Open cloze', questions: 8 },
      { paper: 'readingUse', part: 3, task: 'Word formation', questions: 8 },
      { paper: 'readingUse', part: 4, task: 'Key word transformation (3–8 words)', questions: 6 },
      { paper: 'readingUse', part: 5, task: 'Multiple choice, long text', questions: 6 },
      { paper: 'readingUse', part: 6, task: 'Gapped text (paragraphs)', questions: 7 },
      { paper: 'readingUse', part: 7, task: 'Multiple matching', questions: 10 },
      { paper: 'writing', part: 1, task: 'Essay summarising and evaluating two texts', words: [240, 280] },
      { paper: 'writing', part: 2, task: 'Article, letter, report or review', words: [280, 320] },
      { paper: 'listening', part: 1, task: 'Multiple choice, 4 short extracts', questions: 8 },
      { paper: 'listening', part: 2, task: 'Sentence completion', questions: 9 },
      { paper: 'listening', part: 3, task: 'Multiple choice, interview', questions: 5 },
      { paper: 'listening', part: 4, task: 'Multiple matching, 5 speakers', questions: 10 },
      { paper: 'speaking', part: 1, task: 'Interview' },
      { paper: 'speaking', part: 2, task: 'Collaborative task' },
      { paper: 'speaking', part: 3, task: 'Long turn (2 min) and discussion' },
    ],
  },
};

/** The scale shown in charts: covers both exams. */
export const SCALE_MIN = 160;
export const SCALE_MAX = 230;

export function cefrFor(score: number): string {
  if (score >= 200) return 'C2';
  if (score >= 180) return 'C1';
  if (score >= 160) return 'B2';
  return 'B1';
}

/** Result an exam would report for an overall score (null = below the reported range). */
export function gradeFor(exam: ExamId, overall: number): string {
  const s = EXAMS[exam];
  if (exam === 'C1') {
    if (overall >= 200) return 'Grade A (C2 level)';
    if (overall >= 193) return 'Grade B';
    if (overall >= 180) return 'Grade C';
    if (overall >= 160) return 'B2 certificate';
    return 'No certificate';
  }
  if (overall >= s.gradeA) return 'Grade A';
  if (overall >= 213) return 'Grade B';
  if (overall >= 200) return 'Grade C';
  if (overall >= 180) return 'C1 certificate';
  return 'No certificate';
}

/**
 * Convert a percentage on a practice task to an approximate scale score.
 * Cambridge does not publish fixed conversion tables (they vary by test);
 * these anchors follow the commonly cited ~60% pass / ~80% top-grade pattern.
 */
export function percentToScale(exam: ExamId, pct: number): number {
  const anchors: [number, number][] =
    exam === 'C1'
      ? [[0, 120], [45, 160], [60, 180], [80, 200], [100, 210]]
      : [[0, 140], [45, 180], [60, 200], [80, 220], [100, 230]];
  const p = Math.max(0, Math.min(100, pct));
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1];
    const [x1, y1] = anchors[i];
    if (p <= x1) return Math.round(y0 + ((p - x0) / (x1 - x0)) * (y1 - y0));
  }
  return anchors[anchors.length - 1][1];
}

export function overallScore(scores: Record<PaperId, number>): number {
  const v = PAPERS.map((p) => scores[p.id]);
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}

function interpolate(anchors: [number, number][], x: number): number {
  if (x <= anchors[0][0]) return anchors[0][1];
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1];
    const [x1, y1] = anchors[i];
    if (x <= x1) return Math.round(y0 + ((x - x0) / (x1 - x0)) * (y1 - y0));
  }
  return anchors[anchors.length - 1][1];
}

/**
 * One C1 writing task marked on the four subscales (total out of 20) → approximate scale score.
 * Anchored on official sample marking: an all-3 script (with Content 5, total 14) is a solid
 * pass, 4s are strong, and 5s on the language subscales are rare at C1.
 */
export function writingToScale(total: number): number {
  return interpolate([[0, 130], [8, 162], [12, 178], [14, 186], [16, 194], [18, 203], [20, 212]], total);
}

/** Mean of the speaking analytic scales (0–5) → approximate scale score. */
export function speakingToScale(mean: number): number {
  return interpolate([[0, 130], [1, 150], [2, 165], [3, 182], [4, 196], [4.5, 204], [5, 212]], mean);
}
