import { type ExamId, type PaperId, PAPERS, EXAMS } from './exam';

/** Starting estimate of study hours needed to gain one scale point, per paper. Recalibrated later. */
export const HOURS_PER_POINT: Record<PaperId, number> = {
  reading: 1.5,
  use: 1.5,
  listening: 1.5,
  writing: 2,
  speaking: 2,
};
export const SAFETY_MARGIN = 5;
export const FULL_MOCK_HOURS = 3.75; // R&UoE 90 + Writing 90 + Listening 40 + Speaking 15 min
export const MINI_MOCK_HOURS = 1;
export const MIN_SHARE = 0.1;

export type Scores = Record<PaperId, number>;

export interface Constraints {
  daysPerWeek: number;
  minutesPerDay: number;
  weeks: number;
}

export interface Phase {
  name: 'Foundation' | 'Build' | 'Exam practice';
  fromWeek: number;
  toWeek: number;
}

export interface PlanCalc {
  gaps: Scores;
  practiceHours: number;
  mockHours: number;
  neededHours: number;
  availableHours: number;
  fits: boolean;
  shares: Scores;
  phases: Phase[];
  fullMocks: number;
  miniMocks: number;
}

export function targetFor(exam: ExamId, ambition: 'pass' | 'gradeA'): number {
  return ambition === 'gradeA' ? EXAMS[exam].gradeA : EXAMS[exam].pass;
}

export function phasesFor(weeks: number): Phase[] {
  const sim = Math.max(1, Math.round((weeks * 3) / 12));
  const foundation = Math.max(1, Math.round((weeks * 4) / 12));
  const build = Math.max(1, weeks - sim - foundation);
  return [
    { name: 'Foundation', fromWeek: 1, toWeek: foundation },
    { name: 'Build', fromWeek: foundation + 1, toWeek: foundation + build },
    { name: 'Exam practice', fromWeek: foundation + build + 1, toWeek: foundation + build + sim },
  ];
}

export function calcPlan(scores: Scores, target: number, c: Constraints): PlanCalc {
  const gaps = {} as Scores;
  let practiceHours = 0;
  for (const p of PAPERS) {
    gaps[p.id] = Math.max(0, target + SAFETY_MARGIN - scores[p.id]);
    practiceHours += gaps[p.id] * HOURS_PER_POINT[p.id];
  }
  const phases = phasesFor(c.weeks);
  const simWeeks = phases[2].toWeek - phases[2].fromWeek + 1;
  const fullMocks = simWeeks;
  const miniMocks = Math.floor((c.weeks - simWeeks) / 2);
  const mockHours = fullMocks * FULL_MOCK_HOURS + miniMocks * MINI_MOCK_HOURS;
  const neededHours = practiceHours + mockHours;
  const availableHours = (c.weeks * c.daysPerWeek * c.minutesPerDay) / 60;
  return {
    gaps,
    practiceHours,
    mockHours,
    neededHours,
    availableHours,
    fits: availableHours >= neededHours,
    shares: sharesFor(gaps),
    phases,
    fullMocks,
    miniMocks,
  };
}

/** Share of practice time per paper: proportional to weighted gap, with a floor for every paper. */
export function sharesFor(gaps: Scores): Scores {
  const weight = {} as Scores;
  let total = 0;
  for (const p of PAPERS) {
    weight[p.id] = gaps[p.id] * HOURS_PER_POINT[p.id];
    total += weight[p.id];
  }
  const shares = {} as Scores;
  if (total === 0) {
    for (const p of PAPERS) shares[p.id] = 1 / PAPERS.length;
    return shares;
  }
  const free = 1 - MIN_SHARE * PAPERS.length;
  for (const p of PAPERS) shares[p.id] = MIN_SHARE + free * (weight[p.id] / total);
  return shares;
}

export interface PaceOption {
  label: string;
  detail: string;
  constraints: Constraints;
  target: number;
  fits: boolean;
  kind: 'as-is' | 'more-minutes' | 'seven-days' | 'later-date' | 'lower-target';
}

const roundUp5 = (n: number) => Math.ceil(n / 5) * 5;

/** Options to show when the user's time doesn't cover what's needed (and the as-is option either way). */
export function paceOptions(scores: Scores, exam: ExamId, target: number, c: Constraints): PaceOption[] {
  const base = calcPlan(scores, target, c);
  const opts: PaceOption[] = [
    {
      kind: 'as-is',
      label: `${c.daysPerWeek} days × ${c.minutesPerDay} min`,
      detail: base.fits ? 'Covers what you need' : `About ${Math.round(base.neededHours - base.availableHours)} h short`,
      constraints: c,
      target,
      fits: base.fits,
    },
  ];
  if (base.fits) return opts;

  const mins = roundUp5((base.neededHours * 60) / (c.weeks * c.daysPerWeek));
  opts.push({
    kind: 'more-minutes',
    label: `${c.daysPerWeek} days × ${mins} min`,
    detail: `Same exam date, ${mins - c.minutesPerDay} more minutes a day`,
    constraints: { ...c, minutesPerDay: mins },
    target,
    fits: true,
  });
  if (c.daysPerWeek < 7) {
    const m7 = roundUp5((base.neededHours * 60) / (c.weeks * 7));
    opts.push({
      kind: 'seven-days',
      label: `7 days × ${m7} min`,
      detail: 'Study every day, in shorter sessions',
      constraints: { ...c, daysPerWeek: 7, minutesPerDay: m7 },
      target,
      fits: true,
    });
  }
  // Later date: more weeks also adds mock time, so search.
  for (let w = c.weeks + 1; w <= 26; w++) {
    const p = calcPlan(scores, target, { ...c, weeks: w });
    if (p.fits) {
      opts.push({
        kind: 'later-date',
        label: `${w} weeks`,
        detail: `Keep ${c.minutesPerDay} min a day, sit the exam ${w - c.weeks} weeks later`,
        constraints: { ...c, weeks: w },
        target,
        fits: true,
      });
      break;
    }
  }
  const lower = EXAMS[exam].pass;
  if (target > lower) {
    const p = calcPlan(scores, lower, c);
    opts.push({
      kind: 'lower-target',
      label: `Aim for ${lower}`,
      detail: p.fits ? 'Pass rather than grade A, with your current time' : 'Pass rather than grade A (still needs more time)',
      constraints: c,
      target: lower,
      fits: p.fits,
    });
  }
  return opts;
}

/** Recommend which exam to book from placement scores. */
export function recommendExam(scores: Scores): { exam: ExamId; reason: string } {
  const vals = PAPERS.map((p) => scores[p.id]);
  const overall = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  const min = Math.min(...vals);
  if (overall >= 205 && min >= 195) {
    return { exam: 'C2', reason: `Your overall estimate is ${overall} and every paper is at 195 or above, so C2 Proficiency is realistic within 12 weeks.` };
  }
  const weak = PAPERS.filter((p) => scores[p.id] < 195).map((p) => `${p.name} (${scores[p.id]})`);
  return {
    exam: 'C1',
    reason:
      overall >= 205
        ? `Your overall estimate is ${overall}, but C2 needs every paper at 195 or above first. Not there yet: ${weak.join(', ')}.`
        : `Your overall estimate is ${overall}. C2 would need around 205 overall with every paper at 195+, so C1 Advanced is the right target now.`,
  };
}

export function weekOf(startISO: string, today = new Date()): number {
  const start = new Date(startISO + 'T00:00:00');
  const days = Math.floor((today.getTime() - start.getTime()) / 86400000);
  return Math.max(1, Math.floor(days / 7) + 1);
}

export function phaseOf(phases: Phase[], week: number): Phase {
  return phases.find((p) => week >= p.fromWeek && week <= p.toWeek) ?? phases[phases.length - 1];
}

export interface SessionBlock {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  paper?: PaperId;
  kind: 'cards' | 'practice' | 'writing' | 'speaking' | 'listening' | 'reflect' | 'mock' | 'reading';
  focus?: boolean;
}

/** Build today's session from the plan. Deterministic for a given date so it doesn't reshuffle on reload. */
export function sessionFor(opts: {
  date: Date;
  startISO: string;
  phases: Phase[];
  shares: Scores;
  minutes: number;
  daysPerWeek: number;
  exam: ExamId;
}): { week: number; phase: Phase; blocks: SessionBlock[]; restDay: boolean } {
  const week = weekOf(opts.startISO, opts.date);
  const phase = phaseOf(opts.phases, week);
  const dow = (opts.date.getDay() + 6) % 7; // Monday = 0
  const restDay = dow >= opts.daysPerWeek;
  const blocks: SessionBlock[] = [];
  if (restDay) return { week, phase, blocks, restDay };

  // Mock days: Sunday of exam-practice weeks gets a full mock; every 2nd week before that, a mini-mock.
  const lastStudyDay = opts.daysPerWeek - 1;
  if (dow === lastStudyDay && phase.name === 'Exam practice') {
    blocks.push({ id: 'mock', title: 'Full mock exam', detail: 'All four papers under real timing, no pausing', minutes: 225, kind: 'mock' });
    return { week, phase, blocks, restDay };
  }
  if (dow === lastStudyDay && week % 2 === 0) {
    blocks.push({ id: 'mini', title: 'Mini-mock (check-in)', detail: 'One part of each paper, timed. Updates your scores and plan', minutes: 60, kind: 'mock' });
  }

  let left = opts.minutes - blocks.reduce((a, b) => a + b.minutes, 0);
  const cards = Math.min(15, Math.max(10, Math.round(opts.minutes * 0.12)));
  const reflect = 5;
  blocks.push({ id: 'cards', title: 'Card review', detail: 'Collocations, word families and your own mistakes', minutes: cards, kind: 'cards' });
  left -= cards + reflect;

  // Rank papers by share; rotate productive skills by day.
  const ranked = PAPERS.map((p) => p.id).sort((a, b) => opts.shares[b] - opts.shares[a]);
  const weakest = ranked[0];
  const productive: PaperId = dow % 2 === 0 ? 'writing' : 'speaking';
  const receptiveOrder = ranked.filter((p) => p !== 'writing' && p !== 'speaking');
  const receptive = receptiveOrder[dow % receptiveOrder.length];

  const label: Record<PaperId, { title: string; detail: string; kind: SessionBlock['kind'] }> = {
    use: { title: 'Use of English', detail: phase.name === 'Foundation' ? 'Technique and grammar patterns, untimed' : 'Timed parts, mixed with a related part', kind: 'practice' },
    reading: { title: 'Reading', detail: phase.name === 'Foundation' ? 'One long text, with how to find the evidence' : 'Timed text, then review each wrong answer', kind: 'reading' },
    listening: { title: 'Listening', detail: 'One exam part, then 2 minutes of shadowing', kind: 'listening' },
    writing: { title: 'Writing', detail: 'One task, then feedback and a rewrite of the weakest paragraph', kind: 'writing' },
    speaking: { title: 'Speaking', detail: 'Long turn and discussion, recorded, with feedback', kind: 'speaking' },
  };

  if (left > 0) {
    // Split the remaining time: weakest paper, one productive skill, one receptive skill (if different).
    const picks: PaperId[] = [];
    for (const p of [weakest, productive, receptive]) if (!picks.includes(p)) picks.push(p);
    const w = picks.map((p) => opts.shares[p] + (p === weakest ? 0.1 : 0));
    const sum = w.reduce((a, b) => a + b, 0);
    picks.forEach((p, i) => {
      const m = Math.max(10, Math.round(((left * w[i]) / sum) / 5) * 5);
      blocks.push({ id: p, title: label[p].title, detail: label[p].detail, minutes: m, paper: p, kind: label[p].kind, focus: p === weakest });
    });
  }
  blocks.push({ id: 'reflect', title: 'Reflect', detail: 'Two questions about today’s mistakes', minutes: reflect, kind: 'reflect' });
  return { week, phase, blocks, restDay };
}

/** The paper that gets the most time in the plan. */
export function focusPaper(shares: Scores): PaperId {
  return PAPERS.reduce((a, b) => (shares[b.id] > shares[a.id] ? b : a)).id;
}
