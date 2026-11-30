import { db, getKV, todayISO, type PlacementResult, type Plan, type StudyCard } from './db';
import { PAPERS, type PaperId } from './exam';
import { calcPlan, sessionFor } from './planner';
import { newCard, NEW_PER_DAY, State } from './srs';
import { SEED_CARDS, SEED_SETS, type ClozeSet, type KwtSet, type Level, type PracticeSet, type SetKind } from '../data/practice';
import { sentenceForGap } from './practice';

/** Tick off a block in today's session (by id: 'cards', 'use', 'reading', …) if it's on today's plan. */
export async function creditToday(blockId: string): Promise<boolean> {
  const plan = await getKV<Plan | null>('plan', null);
  const placement = await getKV<PlacementResult | null>('placement', null);
  if (!plan || !placement) return false;
  const scores = Object.fromEntries(PAPERS.map((p) => [p.id, placement.scores[p.id].score])) as Record<PaperId, number>;
  const calc = calcPlan(scores, plan.target, { daysPerWeek: plan.daysPerWeek, minutesPerDay: plan.minutesPerDay, weeks: plan.weeks });
  const session = sessionFor({ date: new Date(), startISO: plan.startISO, phases: calc.phases, shares: calc.shares, minutes: plan.minutesPerDay, daysPerWeek: plan.daysPerWeek, exam: plan.exam });
  if (!session.blocks.some((b) => b.id === blockId)) return false;
  const iso = todayISO();
  const log = (await db.days.get(iso)) ?? { date: iso, done: [], minutes: 0 };
  if (log.done.includes(blockId)) return true;
  const done = [...log.done, blockId];
  const minutes = session.blocks.filter((b) => done.includes(b.id)).reduce((a, b) => a + b.minutes, 0);
  await db.days.put({ date: iso, done, minutes });
  return true;
}

export async function allSets(kind: SetKind, level: Level): Promise<PracticeSet[]> {
  const ai = await db.sets.where('kind').equals(kind).filter((s) => s.level === level).toArray();
  return [...SEED_SETS.filter((s) => s.kind === kind && s.level === level), ...ai];
}

/** The set to practise next: one never attempted, else the one attempted longest ago. */
export async function nextSet(kind: SetKind, level: Level): Promise<PracticeSet | undefined> {
  const sets = await allSets(kind, level);
  if (!sets.length) return undefined;
  const attempts = await db.attempts.where('kind').equals(kind).toArray();
  const lastAt = new Map<string, string>();
  for (const a of attempts) if (!lastAt.has(a.setId) || a.at > lastAt.get(a.setId)!) lastAt.set(a.setId, a.at);
  const fresh = sets.find((s) => !lastAt.has(s.id));
  if (fresh) return fresh;
  return [...sets].sort((a, b) => (lastAt.get(a.id)! < lastAt.get(b.id)! ? -1 : 1))[0];
}

export async function saveAttempt(set: PracticeSet, correct: number, total: number) {
  await db.attempts.add({ setId: set.id, kind: set.kind, level: set.level, at: new Date().toISOString(), correct, total });
  await creditToday(set.kind === 'r5' || set.kind === 'r8' ? 'reading' : 'use');
}

const TAG: Record<string, string> = { mc: 'collocation', open: 'grammar', wf: 'word formation', kwt: 'transformation' };

function makeCard(id: string, front: string, answers: string[], note: string, tag: string, source: StudyCard['source']): StudyCard {
  const f = newCard();
  return { id, front, answers, note, tag, source, createdAt: new Date().toISOString(), due: f.due.getTime(), fsrs: f };
}

/** Turn wrong answers into review cards. Returns how many new cards were created. */
export async function cardsFromMistakes(set: PracticeSet, wrong: number[]): Promise<number> {
  const cards: StudyCard[] = [];
  if (set.kind === 'mc' || set.kind === 'open' || set.kind === 'wf') {
    for (const n of wrong) {
      const g = (set as ClozeSet).gaps.find((x) => x.n === n);
      if (!g) continue;
      const front = sentenceForGap(set as ClozeSet, n) + (g.stem ? ` (${g.stem})` : '');
      cards.push(makeCard(`m-${set.id}-${n}`, front, g.accepted, g.explain, TAG[set.kind], 'mistake'));
    }
  } else if (set.kind === 'kwt') {
    for (const i of wrong) {
      const it = (set as KwtSet).items[i];
      if (!it) continue;
      cards.push(makeCard(`m-${set.id}-${i}`, `${it.lead}\n${it.key} → ${it.second}`, it.accepted, it.explain, TAG.kwt, 'mistake'));
    }
  }
  const existing = new Set((await db.cards.bulkGet(cards.map((c) => c.id))).filter(Boolean).map((c) => c!.id));
  const fresh = cards.filter((c) => !existing.has(c.id));
  // Mistake cards are due straight away so they come up in the next review.
  await db.cards.bulkPut(fresh);
  return fresh.length;
}

export async function addOwnCard(front: string, answers: string[], note: string) {
  const card = makeCard(`own-${Date.now().toString(36)}`, front, answers, note, 'my card', 'own');
  await db.cards.put(card);
}

export async function ensureSeedCards() {
  if (await getKV('cardsSeeded', false)) return;
  const now = Date.now();
  const cards = SEED_CARDS.map((c, i) => {
    const card = makeCard(`seed-${i}`, c.front, c.answers, c.note, c.tag, 'seed');
    // Keep seed order stable when new cards are introduced.
    return { ...card, due: now + i };
  });
  await db.cards.bulkPut(cards);
  await db.kv.put({ key: 'cardsSeeded', value: true });
}

/** Cards to review now: due reviews first, then new cards up to today's allowance (mistakes before seed cards). */
export async function reviewQueue(now = new Date()): Promise<{ queue: StudyCard[]; dueCount: number; newLeft: number; reviewedToday: number }> {
  const all = await db.cards.toArray();
  const today = todayISO(now);
  const introducedToday = all.filter((c) => c.introduced === today).length;
  const newLeft = Math.max(0, NEW_PER_DAY - introducedToday);
  const due = all.filter((c) => c.fsrs.state !== State.New && c.due <= now.getTime()).sort((a, b) => a.due - b.due);
  const rank = (c: StudyCard) => (c.source === 'mistake' ? 0 : c.source === 'own' ? 1 : 2);
  const fresh = all.filter((c) => c.fsrs.state === State.New).sort((a, b) => rank(a) - rank(b) || a.due - b.due).slice(0, newLeft);
  const reviewedToday = await db.reviews.where('date').equals(today).count();
  return { queue: [...due, ...fresh], dueCount: due.length, newLeft, reviewedToday };
}
