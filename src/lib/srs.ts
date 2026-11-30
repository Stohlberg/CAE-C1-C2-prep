import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';

export { Rating, State };
export type { Card, Grade };

export const NEW_PER_DAY = 15;
export const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9 }));

export function newCard(now = new Date()): Card {
  return createEmptyCard(now);
}

/** Human-readable interval until the next review for each rating. */
export function previewIntervals(card: Card, now = new Date()): Record<Grade, string> {
  const p = scheduler.repeat(card, now);
  const out = {} as Record<Grade, string>;
  for (const g of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as Grade[]) out[g] = fmtInterval(p[g].card.due.getTime() - now.getTime());
  return out;
}

export function review(card: Card, grade: Grade, now = new Date()): Card {
  return scheduler.next(card, now, grade).card;
}

export function fmtInterval(ms: number): string {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${Math.max(1, min)} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  if (d < 31) return `${d} day${d === 1 ? '' : 's'}`;
  const mo = Math.round(d / 30);
  return `${mo} mo`;
}
