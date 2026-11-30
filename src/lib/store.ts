import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS, getKV, getSettings, setKV, type DayLog, type Plan, type PlacementResult, type Settings } from './db';

export function useSettings(): Settings | undefined {
  return useLiveQuery(getSettings, []);
}

export async function saveSettings(patch: Partial<Settings>) {
  const cur = await getKV<Partial<Settings>>('settings', {});
  await setKV('settings', { ...DEFAULT_SETTINGS, ...cur, ...patch });
}

/** `undefined` while loading, `null` when there is none. */
export function usePlacement(): PlacementResult | null | undefined {
  return useLiveQuery(() => getKV<PlacementResult | null>('placement', null), []);
}

export function usePlan(): Plan | null | undefined {
  return useLiveQuery(() => getKV<Plan | null>('plan', null), []);
}

export function useDays(): DayLog[] | undefined {
  return useLiveQuery(() => db.days.toArray(), []);
}
