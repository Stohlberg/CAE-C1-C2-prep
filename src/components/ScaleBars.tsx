import { PAPERS, SCALE_MAX, SCALE_MIN, type PaperId } from '../lib/exam';

const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100))}%`;

/** `focus` marks the paper the plan prioritises (largest weighted gap); defaults to the lowest score. */
export function ScaleBars({ scores, ranges, target, focus }: { scores: Record<PaperId, number>; ranges?: Partial<Record<PaperId, number>>; target: number; focus?: PaperId }) {
  const lowest = focus ?? PAPERS.reduce((a, b) => (scores[b.id] < scores[a.id] ? b : a)).id;
  return (
    <div className="scale" role="img" aria-label={`Scores per paper on the Cambridge English Scale, target ${target}: ${PAPERS.map((p) => `${p.name} ${scores[p.id]}`).join(', ')}`}>
      {PAPERS.map((p) => {
        const v = scores[p.id];
        const r = ranges?.[p.id];
        const cls = v >= target ? 'ok' : p.id === lowest ? 'focus' : '';
        return (
          <div className="sc" key={p.id}>
            <span>{p.short}</span>
            <div className="track">
              <div className={`fill ${cls}`} style={{ width: pos(v) }} />
              {r ? <div className="band" style={{ left: pos(v - r), width: `calc(${pos(v + r)} - ${pos(v - r)})` }} /> : null}
              <div className="target" style={{ left: pos(target) }} />
            </div>
            <span className="v">
              {v}
              {r ? <small> ±{r}</small> : null}
            </span>
          </div>
        );
      })}
      <div className="axis" aria-hidden="true">
        <span />
        <div>
          {[160, 180, 200, 220].map((t) => (
            <span key={t} style={{ left: pos(t) }}>{t}</span>
          ))}
        </div>
        <span />
      </div>
    </div>
  );
}
