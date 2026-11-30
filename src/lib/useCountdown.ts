import { useEffect, useState } from 'react';

/** Seconds left until `deadline` (ms timestamp). Calls onExpire once when it reaches zero. */
export function useCountdown(deadline: number | undefined, onExpire?: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [deadline]);
  const left = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
  useEffect(() => {
    if (deadline && left === 0) onExpire?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline, left === 0]);
  return left;
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
