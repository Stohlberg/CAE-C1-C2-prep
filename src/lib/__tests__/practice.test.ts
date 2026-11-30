import { describe, expect, it } from 'vitest';
import { SEED_CARDS, SEED_SETS, type ClozeSet, type KwtSet } from '../../data/practice';
import { examWordCount, gapCorrect, parseGaps, sentenceForGap, validateSet } from '../practice';
import { newCard, previewIntervals, Rating, review, State } from '../srs';

describe('seed content', () => {
  it.each(SEED_SETS.map((s) => [s.id, s] as const))('%s passes format validation', (_id, set) => {
    expect(validateSet(set)).toEqual([]);
  });
  it('has unique ids', () => {
    expect(new Set(SEED_SETS.map((s) => s.id)).size).toBe(SEED_SETS.length);
  });
  it('seed cards each have exactly one gap and an answer', () => {
    for (const c of SEED_CARDS) {
      expect(c.front.split('___').length - 1, c.front).toBe(1);
      expect(c.answers.length).toBeGreaterThan(0);
    }
  });
});

describe('validateSet catches broken sets', () => {
  const base = SEED_SETS.find((s) => s.id === 'seed-mc-c1-1') as ClozeSet;
  it('flags a missing gap and a wrong option count', () => {
    const broken: ClozeSet = { ...base, text: base.text.replace('[8]', ''), gaps: base.gaps.map((g) => (g.n === 2 ? { ...g, options: ['won', 'turned'] } : g)) };
    const errs = validateSet(broken);
    expect(errs.some((e) => e.includes('[8]'))).toBe(true);
    expect(errs.some((e) => e.includes('gap 2 needs exactly 4 options'))).toBe(true);
  });
  it('flags a KWT answer without the key word or over the word limit', () => {
    const kwt = SEED_SETS.find((s) => s.id === 'seed-kwt-c1-1') as KwtSet;
    const broken: KwtSet = { ...kwt, items: kwt.items.map((it, i) => (i === 0 ? { ...it, accepted: ['would prefer that you did not ever mention'] } : it)) };
    const errs = validateSet(broken);
    expect(errs.some((e) => e.includes('key word RATHER'))).toBe(true);
    expect(errs.some((e) => e.includes('words (allowed 3–6)'))).toBe(true);
  });
});

describe('helpers', () => {
  it('parses gaps in order', () => {
    const t = parseGaps('a [1] b [2] c');
    expect(t.map((x) => (x.type === 'gap' ? `#${x.n}` : x.value))).toEqual(['a ', '#1', ' b ', '#2', ' c']);
  });
  it('counts contractions as two words', () => {
    expect(examWordCount("rather you didn't mention")).toBe(5);
    expect(examWordCount('may have missed')).toBe(3);
  });
  it('extracts the sentence around a gap with other gaps filled', () => {
    const set = SEED_SETS.find((s) => s.id === 'seed-open-c1-1') as ClozeSet;
    expect(sentenceForGap(set, 6)).toBe('The biggest obstacle, it turns ___, may be psychological: many adults are so afraid of making mistakes that they avoid speaking altogether.');
  });
  it('marks gaps case- and punctuation-insensitively', () => {
    const set = SEED_SETS.find((s) => s.id === 'seed-wf-c2-1') as ClozeSet;
    expect(gapCorrect(set.gaps[2], 'Self-Justification')).toBe(true);
    expect(gapCorrect(set.gaps[2], '')).toBe(false);
  });
});

describe('spaced repetition', () => {
  it('schedules Good further out than Again, and moves a new card out of New', () => {
    const now = new Date('2026-12-01T09:00:00');
    const c = newCard(now);
    const iv = previewIntervals(c, now);
    expect(iv[Rating.Again]).toMatch(/min/);
    const next = review(c, Rating.Good, now);
    expect(next.state).not.toBe(State.New);
    expect(next.due.getTime()).toBeGreaterThan(now.getTime());
    const again = review(c, Rating.Again, now);
    expect(again.due.getTime()).toBeLessThan(next.due.getTime());
  });
});

import { stableShuffle } from '../../components/Players';
describe('stableShuffle', () => {
  it('is deterministic and spreads the first option across positions', () => {
    expect(stableShuffle(['a', 'b', 'c', 'd'], 'x:1')).toEqual(stableShuffle(['a', 'b', 'c', 'd'], 'x:1'));
    const set = SEED_SETS.filter((s) => s.kind === 'mc') as ClozeSet[];
    const positions = new Set(set.flatMap((s) => s.gaps.map((g) => stableShuffle(g.options!, `${s.id}:${g.n}`).indexOf(g.accepted[0]))));
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });
});
