import { describe, expect, it } from 'vitest';
import { estimate, isAccepted, nextItem, pCorrect } from '../adaptive';

describe('estimate', () => {
  it('returns the prior with no responses', () => {
    const e = estimate([]);
    expect(e.theta).toBeCloseTo(185, 0);
    expect(e.sd).toBeGreaterThan(15);
  });
  it('moves up after correct answers on hard items and narrows', () => {
    const e = estimate([
      { b: 200, correct: true },
      { b: 205, correct: true },
      { b: 210, correct: true },
      { b: 215, correct: false },
    ]);
    expect(e.theta).toBeGreaterThan(200);
    expect(e.sd).toBeLessThan(15);
  });
  it('recovers a simulated ability within a few points over 30 items', () => {
    const truth = 196;
    const responses = [];
    // deterministic "expected" responses: correct when p > .5
    for (let b = 165; b <= 220; b += 2) responses.push({ b, correct: pCorrect(truth, b) > 0.5 });
    const e = estimate(responses);
    expect(Math.abs(e.theta - truth)).toBeLessThan(5);
  });
});

describe('nextItem', () => {
  const pool = [
    { id: 'a', b: 170, type: 'mc' },
    { id: 'b', b: 190, type: 'mc' },
    { id: 'c', b: 192, type: 'open' },
    { id: 'd', b: 210, type: 'wf' },
  ];
  it('picks the item nearest the estimate, avoiding the previous type', () => {
    expect(nextItem(pool, new Set(), 190, 'mc')?.id).toBe('c');
    expect(nextItem(pool, new Set(), 190, 'open')?.id).toBe('b');
  });
  it('returns undefined when the pool is used up', () => {
    expect(nextItem(pool, new Set(['a', 'b', 'c', 'd']), 190)).toBeUndefined();
  });
});

describe('isAccepted', () => {
  it('ignores case, punctuation, spacing and curly apostrophes', () => {
    expect(isAccepted('  Wish I’d  studied ', ["wish I'd studied"])).toBe(true);
    expect(isAccepted('non-committal', ['noncommittal', 'non committal'])).toBe(true);
    expect(isAccepted('effectivity', ['ineffectiveness'])).toBe(false);
  });
});
