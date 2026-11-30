import { describe, expect, it } from 'vitest';
import { calcPlan, paceOptions, phasesFor, recommendExam, sessionFor, sharesFor, type Scores } from '../planner';
import { gradeFor, percentToScale } from '../exam';

const example: Scores = { reading: 196, use: 188, writing: 182, listening: 201, speaking: 193 };

describe('calcPlan', () => {
  it('computes gaps against target + margin and the hours they need', () => {
    const p = calcPlan(example, 200, { daysPerWeek: 6, minutesPerDay: 90, weeks: 12 });
    expect(p.gaps).toEqual({ reading: 9, use: 17, writing: 23, listening: 4, speaking: 12 });
    expect(p.practiceHours).toBeCloseTo(115);
    expect(p.availableHours).toBe(108);
    expect(p.fits).toBe(false);
  });

  it('counts one full mock per exam-practice week and a mini-mock every two weeks before', () => {
    const p = calcPlan(example, 200, { daysPerWeek: 6, minutesPerDay: 90, weeks: 12 });
    expect(p.fullMocks).toBe(3);
    expect(p.miniMocks).toBe(4);
    expect(p.mockHours).toBeCloseTo(3 * 3.75 + 4);
  });
});

describe('phasesFor', () => {
  it('splits 12 weeks 4/5/3', () => {
    expect(phasesFor(12).map((p) => [p.fromWeek, p.toWeek])).toEqual([[1, 4], [5, 9], [10, 12]]);
  });
  it('keeps every phase at least a week for short plans', () => {
    const ph = phasesFor(4);
    expect(ph.every((p) => p.toWeek >= p.fromWeek)).toBe(true);
    expect(ph[2].toWeek).toBe(4);
  });
});

describe('sharesFor', () => {
  it('gives every paper at least 10% and sums to 1', () => {
    const s = sharesFor({ reading: 0, use: 10, writing: 30, listening: 0, speaking: 0 });
    const vals = Object.values(s);
    expect(Math.min(...vals)).toBeCloseTo(0.1);
    expect(vals.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(s.writing).toBeGreaterThan(s.use);
  });
});

describe('paceOptions', () => {
  it('offers more minutes, 7 days, a later date and a lower target when short', () => {
    const o = paceOptions(example, 'C1', 200, { daysPerWeek: 6, minutesPerDay: 90, weeks: 12 });
    const kinds = o.map((x) => x.kind);
    expect(kinds).toEqual(['as-is', 'more-minutes', 'seven-days', 'later-date', 'lower-target']);
    const more = o.find((x) => x.kind === 'more-minutes')!;
    const check = calcPlan(example, 200, more.constraints);
    expect(check.fits).toBe(true);
  });
  it('returns only the as-is option when time is enough', () => {
    const o = paceOptions(example, 'C1', 180, { daysPerWeek: 6, minutesPerDay: 90, weeks: 12 });
    expect(o).toHaveLength(1);
    expect(o[0].fits).toBe(true);
  });
});

describe('recommendExam', () => {
  it('recommends C1 when a paper is below 195', () => {
    expect(recommendExam(example).exam).toBe('C1');
  });
  it('recommends C2 for a strong, even profile', () => {
    expect(recommendExam({ reading: 210, use: 206, writing: 200, listening: 212, speaking: 205 }).exam).toBe('C2');
  });
});

describe('sessionFor', () => {
  const phases = phasesFor(12);
  const shares = sharesFor(calcPlan(example, 200, { daysPerWeek: 6, minutesPerDay: 110, weeks: 12 }).gaps);
  it('fills roughly the daily minutes and starts with cards', () => {
    const s = sessionFor({ date: new Date('2026-12-01T10:00:00'), startISO: '2026-11-30', phases, shares, minutes: 110, daysPerWeek: 6, exam: 'C1' });
    expect(s.blocks[0].kind).toBe('cards');
    const total = s.blocks.reduce((a, b) => a + b.minutes, 0);
    expect(total).toBeGreaterThanOrEqual(95);
    expect(total).toBeLessThanOrEqual(125);
    expect(s.blocks.some((b) => b.focus && b.paper === 'writing')).toBe(true);
  });
  it('rests on days beyond the weekly study days', () => {
    const s = sessionFor({ date: new Date('2026-12-06T10:00:00'), startISO: '2026-11-30', phases, shares, minutes: 110, daysPerWeek: 6, exam: 'C1' });
    expect(s.restDay).toBe(true);
  });
  it('schedules a full mock on the last study day of exam-practice weeks', () => {
    const s = sessionFor({ date: new Date('2027-02-06T10:00:00'), startISO: '2026-11-30', phases, shares, minutes: 110, daysPerWeek: 6, exam: 'C1' });
    expect(s.week).toBe(10);
    expect(s.blocks[0].kind).toBe('mock');
  });
});

describe('exam scoring helpers', () => {
  it('maps percentages to the scale at the anchor points', () => {
    expect(percentToScale('C1', 60)).toBe(180);
    expect(percentToScale('C1', 80)).toBe(200);
    expect(percentToScale('C2', 60)).toBe(200);
  });
  it('reports C1 grades', () => {
    expect(gradeFor('C1', 201)).toMatch(/Grade A/);
    expect(gradeFor('C1', 185)).toBe('Grade C');
  });
});

import { speakingToScale, writingToScale } from '../exam';
describe('productive-skill scoring', () => {
  it('treats a typical 5/3/3/3 script as a C1 pass and 4s as strong', () => {
    expect(writingToScale(14)).toBeGreaterThanOrEqual(180);
    expect(writingToScale(14)).toBeLessThan(193);
    expect(writingToScale(17)).toBeGreaterThanOrEqual(195);
    expect(writingToScale(8)).toBeLessThan(170);
  });
  it('maps a speaking mean of 3 to a pass', () => {
    expect(speakingToScale(3)).toBeGreaterThanOrEqual(180);
    expect(speakingToScale(2)).toBeLessThan(180);
  });
});
