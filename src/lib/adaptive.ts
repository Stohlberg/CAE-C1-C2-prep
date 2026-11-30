// A small item-response model for the placement test.
// Ability (theta) and item difficulty (b) both live on the Cambridge English Scale,
// so an estimate can be read directly as a scale score.

export interface Response {
  b: number;
  correct: boolean;
}

const SLOPE = 7; // scale points per logit: how sharply an item separates levels
const PRIOR_MEAN = 185;
const PRIOR_SD = 18;
const GRID_MIN = 140;
const GRID_MAX = 235;

export function pCorrect(theta: number, b: number): number {
  return 1 / (1 + Math.exp(-(theta - b) / SLOPE));
}

/** Posterior mean and SD of ability given responses (grid approximation, normal prior). */
export function estimate(responses: Response[], prior = { mean: PRIOR_MEAN, sd: PRIOR_SD }): { theta: number; sd: number } {
  let sumW = 0;
  let sumWT = 0;
  const pts: [number, number][] = [];
  for (let t = GRID_MIN; t <= GRID_MAX; t += 0.5) {
    let logL = -((t - prior.mean) ** 2) / (2 * prior.sd ** 2);
    for (const r of responses) {
      const p = pCorrect(t, r.b);
      logL += Math.log(r.correct ? p : 1 - p);
    }
    pts.push([t, logL]);
  }
  const maxL = Math.max(...pts.map((p) => p[1]));
  for (const [t, l] of pts) {
    const w = Math.exp(l - maxL);
    sumW += w;
    sumWT += w * t;
  }
  const mean = sumWT / sumW;
  let v = 0;
  for (const [t, l] of pts) v += Math.exp(l - maxL) * (t - mean) ** 2;
  return { theta: mean, sd: Math.sqrt(v / sumW) };
}

/** Pick the unused item whose difficulty is closest to the current estimate, rotating task types. */
export function nextItem<T extends { id: string; b: number; type: string }>(
  pool: T[],
  usedIds: Set<string>,
  theta: number,
  lastType?: string,
): T | undefined {
  const free = pool.filter((i) => !usedIds.has(i.id));
  if (free.length === 0) return undefined;
  const other = free.filter((i) => i.type !== lastType);
  const candidates = other.length > 0 ? other : free;
  return candidates.reduce((best, i) => (Math.abs(i.b - theta) < Math.abs(best.b - theta) ? i : best));
}

/** Normalise a typed answer for comparison: case, spacing, punctuation and apostrophes. */
export function normaliseAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"]/g, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAccepted(answer: string, accepted: string[]): boolean {
  const a = normaliseAnswer(answer);
  return accepted.some((x) => normaliseAnswer(x) === a);
}
