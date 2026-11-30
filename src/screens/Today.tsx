import { db, todayISO, type DayLog, type Plan, type PlacementResult } from '../lib/db';
import { EXAMS, PAPERS, overallScore, type PaperId } from '../lib/exam';
import { calcPlan, focusPaper, sessionFor, type SessionBlock } from '../lib/planner';
import { useDays } from '../lib/store';
import { ScaleBars } from '../components/ScaleBars';

function streak(days: DayLog[]): number {
  const done = new Set(days.filter((d) => d.minutes > 0).map((d) => d.date));
  const d = new Date();
  if (!done.has(todayISO(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (done.has(todayISO(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

const START_LINK: Partial<Record<SessionBlock['kind'], string>> = { cards: '#cards', practice: '#practice', reading: '#practice' };

export default function Today({ plan, placement }: { plan: Plan; placement: PlacementResult }) {
  const days = useDays();
  const scores = Object.fromEntries(PAPERS.map((p) => [p.id, placement.scores[p.id].score])) as Record<PaperId, number>;
  const calc = calcPlan(scores, plan.target, { daysPerWeek: plan.daysPerWeek, minutesPerDay: plan.minutesPerDay, weeks: plan.weeks });
  const now = new Date();
  const session = sessionFor({ date: now, startISO: plan.startISO, phases: calc.phases, shares: calc.shares, minutes: plan.minutesPerDay, daysPerWeek: plan.daysPerWeek, exam: plan.exam });
  const iso = todayISO(now);
  const log = days?.find((d) => d.date === iso) ?? { date: iso, done: [], minutes: 0 };
  const totalHours = (days ?? []).reduce((a, d) => a + d.minutes, 0) / 60;
  const daysLeft = Math.max(0, Math.ceil((new Date(plan.examDateISO + 'T00:00:00').getTime() - now.getTime()) / 86400000));
  const overall = overallScore(scores);
  const sessionMinutes = session.blocks.reduce((a, b) => a + b.minutes, 0);
  const expectedByNow = ((session.week - 1) * plan.daysPerWeek * plan.minutesPerDay) / 60;
  const onPace = totalHours >= expectedByNow * 0.85;

  const toggle = async (b: SessionBlock) => {
    const done = log.done.includes(b.id) ? log.done.filter((x) => x !== b.id) : [...log.done, b.id];
    const minutes = session.blocks.filter((x) => done.includes(x.id)).reduce((a, x) => a + x.minutes, 0);
    await db.days.put({ date: iso, done, minutes });
  };

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <div className="stack-sm">
          <span className="label">Week {Math.min(session.week, plan.weeks)} of {plan.weeks} · {session.phase.name}</span>
          <h1>{daysLeft} days to {EXAMS[plan.exam].name}</h1>
          <span className="muted small">Exam around {new Date(plan.examDateISO + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="score-head">
          <div className="big num">{overall} <span className="muted" style={{ fontSize: '1rem', fontWeight: 600 }}>→ {plan.target}</span></div>
          <span className="muted small">current estimate → target</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="row between">
            <h2>{session.restDay ? 'Rest day' : `Today’s session · ${Math.floor(sessionMinutes / 60) ? `${Math.floor(sessionMinutes / 60)} h ` : ''}${sessionMinutes % 60} min`}</h2>
          </div>
          {session.restDay ? (
            <p className="muted">No session today. Rest helps memory consolidate, so take it. If you want something light, read an English article you enjoy.</p>
          ) : (
            <div className="tasks">
              {session.blocks.map((b) => {
                const done = log.done.includes(b.id);
                return (
                  <div key={b.id} className={`task ${done ? 'done' : ''}`}>
                    <button className="check" aria-pressed={done} aria-label={`Mark ${b.title} as done`} onClick={() => toggle(b)} />
                    <div>
                      <span className="title">{b.title}</span> {b.focus && <span className="pill focus">focus</span>}
                      <small>{b.detail}</small>
                    </div>
                    <div className="stack-sm" style={{ alignItems: 'flex-end', gap: 4 }}>
                      <span className="t">{b.minutes} min</span>
                      {START_LINK[b.kind] && !done && <a className="btn soft" style={{ padding: '4px 12px', fontSize: '.8rem' }} href={START_LINK[b.kind]}>Start</a>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {!session.restDay && session.blocks.some((b) => !START_LINK[b.kind] && b.kind !== 'reflect') && (
            <div className="notice small">
              Practice for {session.blocks.filter((b) => !START_LINK[b.kind] && b.kind !== 'reflect').map((b) => b.title).join(' and ')} arrives in the next update. Until then, use your
              own books for {session.blocks.filter((b) => !START_LINK[b.kind] && b.kind !== 'reflect').length > 1 ? 'those blocks' : 'that block'} and tick {session.blocks.filter((b) => !START_LINK[b.kind] && b.kind !== 'reflect').length > 1 ? 'them' : 'it'} off here. Card review, Use of English and Reading
              blocks tick themselves off when you finish them in the app.
            </div>
          )}
        </section>

        <section className="card">
          <div className="row between"><h2>Where you stand</h2><span className="pill teal">Target {plan.target}</span></div>
          <ScaleBars scores={scores} target={plan.target} focus={focusPaper(calc.shares)} />
          <div className="row">
            <span className={`pill ${onPace ? 'ok' : 'focus'}`}>{onPace ? 'On pace' : 'Behind pace'} · {totalHours.toFixed(1)} of {Math.round(calc.neededHours)} h</span>
            <span className="pill">{days ? streak(days) : 0}-day streak</span>
          </div>
          <div className="phases" style={{ gridTemplateColumns: calc.phases.map((p) => `${p.toWeek - p.fromWeek + 1}fr`).join(' ') }}>
            {calc.phases.map((p, i) => (
              <div key={p.name} className={`ph p${i} ${p.name === session.phase.name ? 'now' : ''}`}><b>{p.name}</b>Weeks {p.fromWeek}–{p.toWeek}</div>
            ))}
          </div>
          <p className="small muted">
            Time split: {PAPERS.map((p) => `${p.short} ${Math.round(calc.shares[p.id] * 100)}%`).join(' · ')}
          </p>
        </section>
      </div>
    </div>
  );
}
