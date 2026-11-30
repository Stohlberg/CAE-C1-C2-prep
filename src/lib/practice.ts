import type { ClozeSet, Gap, KwtSet, Level, PracticeSet, R5Set, R8Set } from '../data/practice';
import { isAccepted, normaliseAnswer } from './adaptive';

export type Token = { type: 'text'; value: string } | { type: 'gap'; n: number };

export function parseGaps(text: string): Token[] {
  const out: Token[] = [];
  const re = /\[(\d+)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ type: 'text', value: text.slice(last, m.index) });
    out.push({ type: 'gap', n: Number(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) });
  return out;
}

/** Exam word count: contractions count as two words (“didn’t” = did + not). */
export function examWordCount(s: string): number {
  return normaliseAnswer(s)
    .split(' ')
    .filter(Boolean)
    .reduce((n, w) => n + (/'(t|d|s|ll|re|ve|m)$/.test(w) ? 2 : 1), 0);
}

export const KWT_RANGE: Record<Level, [number, number]> = { C1: [3, 6], C2: [3, 8] };

export function gapCorrect(gap: Gap, answer: string | undefined): boolean {
  return !!answer && answer.trim() !== '' && isAccepted(answer, gap.accepted);
}

/** The sentence containing gap n, with that gap blanked and the other gaps filled in. */
export function sentenceForGap(set: ClozeSet, n: number): string {
  const filled = set.text.replace(/\[(\d+)\]/g, (_, k) => (Number(k) === n ? '¶' : set.gaps.find((g) => g.n === Number(k))?.accepted[0] ?? '…'));
  const sentences = filled.match(/[^.!?]+[.!?]+["”’]?|[^.!?]+$/g) ?? [filled];
  const s = sentences.find((x) => x.includes('¶')) ?? filled;
  return s.trim().replace('¶', '___');
}

export function validateSet(set: PracticeSet): string[] {
  const errs: string[] = [];
  if (set.kind === 'mc' || set.kind === 'open' || set.kind === 'wf') {
    const nums = parseGaps(set.text).filter((t) => t.type === 'gap').map((t) => (t as { n: number }).n);
    if (nums.length !== 8) errs.push(`expected 8 gaps in the text, found ${nums.length}`);
    for (let i = 1; i <= 8; i++) {
      if (nums.filter((n) => n === i).length !== 1) errs.push(`gap [${i}] must appear exactly once in the text`);
      const g = set.gaps.find((x) => x.n === i);
      if (!g) { errs.push(`gap ${i} has no answer`); continue; }
      if (!g.accepted.length || g.accepted.some((a) => !a.trim())) errs.push(`gap ${i} has an empty answer`);
      if (set.kind === 'mc') {
        if (g.options?.length !== 4) errs.push(`gap ${i} needs exactly 4 options`);
        else if (normaliseAnswer(g.options[0] ?? '') !== normaliseAnswer(g.accepted[0]) && !g.options.some((o) => normaliseAnswer(o) === normaliseAnswer(g.accepted[0]))) errs.push(`gap ${i}: the answer must be one of the options`);
        if (g.options && new Set(g.options.map(normaliseAnswer)).size !== g.options.length) errs.push(`gap ${i} has duplicate options`);
      }
      if (set.kind === 'open' && g.accepted.some((a) => normaliseAnswer(a).split(' ').length > 1 && !a.includes('-'))) errs.push(`gap ${i}: open cloze answers must be one word`);
      if (set.kind === 'wf') {
        if (!g.stem || g.stem !== g.stem.toUpperCase()) errs.push(`gap ${i} needs a stem word in capitals`);
        else if (g.accepted.some((a) => normaliseAnswer(a) === normaliseAnswer(g.stem!))) errs.push(`gap ${i}: the answer must change the stem word`);
      }
    }
  } else if (set.kind === 'kwt') {
    const s = set as KwtSet;
    if (s.items.length !== 6) errs.push(`expected 6 items, found ${s.items.length}`);
    const [lo, hi] = KWT_RANGE[s.level];
    s.items.forEach((it, i) => {
      if (!it.second.includes('___')) errs.push(`item ${i + 1}: second sentence needs ___`);
      if (!it.accepted.length) errs.push(`item ${i + 1}: no answers`);
      for (const a of it.accepted) {
        const words = normaliseAnswer(a).split(' ');
        const key = it.key.toLowerCase();
        if (!words.some((w) => w === key || w.replace(/'.*$/, '') === key)) errs.push(`item ${i + 1}: answer “${a}” must contain the key word ${it.key}`);
        const wc = examWordCount(a);
        if (wc < lo || wc > hi) errs.push(`item ${i + 1}: answer “${a}” has ${wc} words (allowed ${lo}–${hi})`);
      }
    });
  } else if (set.kind === 'r5') {
    const s = set as R5Set;
    if (s.questions.length !== 6) errs.push(`expected 6 questions, found ${s.questions.length}`);
    const body = s.paragraphs.join(' ');
    s.questions.forEach((q, i) => {
      if (q.options.length !== 4) errs.push(`question ${i + 1} needs 4 options`);
      if (q.answer < 0 || q.answer > 3) errs.push(`question ${i + 1}: answer index out of range`);
      if (q.evidence && !body.includes(q.evidence)) errs.push(`question ${i + 1}: evidence is not quoted exactly from the text`);
    });
  } else if (set.kind === 'r8') {
    const s = set as R8Set;
    const labels = s.sections.map((x) => x.label);
    if (s.sections.length < 4) errs.push('needs at least 4 sections');
    if (s.questions.length !== 10) errs.push(`expected 10 questions, found ${s.questions.length}`);
    s.questions.forEach((q, i) => {
      if (!labels.includes(q.answer)) errs.push(`question ${i + 1}: answer must be one of ${labels.join(', ')}`);
      const sec = s.sections.find((x) => x.label === q.answer);
      if (q.evidence && sec && !sec.text.includes(q.evidence)) errs.push(`question ${i + 1}: evidence is not quoted exactly from section ${q.answer}`);
    });
    for (const l of labels) if (!s.questions.some((q) => q.answer === l)) errs.push(`section ${l} is never an answer`);
  }
  return errs;
}

export function totalItems(set: PracticeSet): number {
  if (set.kind === 'kwt') return set.items.length;
  if (set.kind === 'r5' || set.kind === 'r8') return set.questions.length;
  return set.gaps.length;
}

/** Exam marks: Part 4 is worth 2 per item, Reading Part 5 is 2 per question; others 1. */
export function marksPerItem(kind: PracticeSet['kind']): number {
  return kind === 'kwt' || kind === 'r5' ? 2 : 1;
}
