import { useMemo, useState } from 'react';
import { setKV, todayISO, type Plan, type PlacementResult } from '../lib/db';
import { EXAMS, PAPERS, cefrFor, gradeFor, overallScore, type ExamId, type PaperId } from '../lib/exam';
import { calcPlan, focusPaper, paceOptions, recommendExam, targetFor } from '../lib/planner';
import { ScaleBars } from '../components/ScaleBars';
import { go } from '../lib/nav';

const SOURCE_NOTE: Record<string, string> = {
  self: 'self-marked',
  skipped: 'skipped, estimated from your other papers',
  claude: 'graded by Claude',
  adaptive: '',
};

export default function Results({ placement, plan }: { placement: PlacementResult; plan: Plan | null }) {
  const scores = Object.fromEntries(PAPERS.map((p) => [p.id, placement.scores[p.id].score])) as Record<PaperId, number>;
  const ranges = Object.fromEntries(PAPERS.map((p) => [p.id, placement.scores[p.id].range])) as Record<PaperId, number>;
  const overall = overallScore(scores);
  const rec = recommendExam(scores);
  const [exam, setExam] = useState<ExamId>(plan?.exam ?? rec.exam);
  const [ambition, setAmbition] = useState(placement.ambition);
  const target = targetFor(exam, ambition);
  const c = placement.constraints;
  const options = useMemo(() => paceOptions(scores, exam, target, { daysPerWeek: c.daysPerWeek, minutesPerDay: c.minutesPerDay, weeks: c.weeks }), [exam, target]); // eslint-disable-line react-hooks/exhaustive-deps
  const [choice, setChoice] = useState(0);
  const chosen = options[Math.min(choice, options.length - 1)];
  const calc = calcPlan(scores, chosen.target, chosen.constraints);
  const fixedDate = !!c.examDate;
  const notes = PAPERS.filter((p) => SOURCE_NOTE[placement.scores[p.id].source]).map((p) => `${p.name}: ${SOURCE_NOTE[placement.scores[p.id].source]}`);

  const start = async () => {
    const startISO = todayISO();
    const exDate = new Date();
    exDate.setDate(exDate.getDate() + chosen.constraints.weeks * 7);
    const p: Plan = {
      exam,
      target: chosen.target,
      startISO,
      examDateISO: fixedDate && chosen.kind !== 'later-date' ? c.examDate! : todayISO(exDate),
      weeks: chosen.constraints.weeks,
      daysPerWeek: chosen.constraints.daysPerWeek,
      minutesPerDay: chosen.constraints.minutesPerDay,
      createdAt: new Date().toISOString(),
    };
    await setKV('plan', p);
    go('today');
  };

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack-sm">
        <span className="label">Your placement result</span>
        <h1>You’re at {cefrFor(overall)} level: {overall} on the Cambridge scale</h1>
        <p className="muted">Taken on {new Date(placement.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}. Bars show your estimate per paper; the shaded band is how sure the estimate is.</p>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="row between"><h2>Scores per paper</h2><span className="pill teal">Target {target}</span></div>
          <ScaleBars scores={scores} ranges={ranges} target={target} focus={focusPaper(calc.shares)} />
          {notes.length > 0 && <p className="small muted">{notes.join(' · ')}.</p>}
          <p className="small muted">If you sat {EXAMS[exam].name} today: <b>{gradeFor(exam, overall)}</b>.</p>
        </section>

        <section className="card">
          <h2>Which exam?</h2>
          <div className={rec.exam === 'C2' ? 'fb ok' : 'fb plain'}>
            <b>We recommend {EXAMS[rec.exam].name}.</b>
            {rec.reason}
          </div>
          <div className="opt-row">
            <span>Plan for</span>
            <div className="seg" role="group" aria-label="Exam">
              {(['C1', 'C2'] as ExamId[]).map((e) => <button key={e} aria-pressed={exam === e} onClick={() => { setExam(e); setChoice(0); }}>{EXAMS[e].name}</button>)}
            </div>
          </div>
          <div className="opt-row">
            <span>Aim for</span>
            <div className="seg" role="group" aria-label="Target">
              <button aria-pressed={ambition === 'pass'} onClick={() => { setAmbition('pass'); setChoice(0); }}>Pass ({EXAMS[exam].pass})</button>
              <button aria-pressed={ambition === 'gradeA'} onClick={() => { setAmbition('gradeA'); setChoice(0); }}>Grade A ({EXAMS[exam].gradeA})</button>
            </div>
          </div>
          {exam === 'C2' && rec.exam === 'C1' && <div className="notice">C2 is a big step from your current scores. The plan below will show how much time it needs.</div>}
          {!fixedDate && <p className="small muted">Book a computer-based session at your local Cambridge centre for around the date your plan ends; they run most months.</p>}
        </section>
      </div>

      <section className="card">
        <h2>Your pace</h2>
        <div className="grid-2">
          <div className="calc">
            <span>Points to gain (target + 5 margin)</span><span className="r">{Math.round(Object.values(calc.gaps).reduce((a, b) => a + b, 0))}</span>
            <span>Practice hours for that</span><span className="r">≈ {Math.round(calc.practiceHours)} h</span>
            <span>{calc.fullMocks} full mocks + {calc.miniMocks} check-ins</span><span className="r">≈ {Math.round(calc.mockHours)} h</span>
            <span className="tot"><b>Needed</b></span><span className="r tot">≈ {Math.round(calc.neededHours)} h</span>
            <span>Your time with this option</span><span className="r" style={{ color: calc.fits ? 'var(--good)' : 'var(--rose)' }}>{Math.round(calc.availableHours)} h</span>
          </div>
          <div className="options" role="group" aria-label="Pace options">
            {options.map((o, i) => (
              <button key={o.kind} className="option" aria-pressed={i === choice} onClick={() => setChoice(i)}>
                <b>{o.label}{o.kind === 'as-is' ? ' (your choice)' : ''}</b>
                <span className="small muted">{o.detail}</span>
              </button>
            ))}
          </div>
        </div>
        {!options[0].fits && <p className="small muted">Your time doesn’t cover the estimate, so here are ways to close the gap. The estimate improves after each check-in.</p>}
        <div className="phases" style={{ gridTemplateColumns: calc.phases.map((p) => `${p.toWeek - p.fromWeek + 1}fr`).join(' ') }}>
          {calc.phases.map((p, i) => (
            <div key={p.name} className={`ph p${i}`}><b>{p.name}</b>Weeks {p.fromWeek}–{p.toWeek}</div>
          ))}
        </div>
        <div className="row">
          <button className="btn" onClick={start}>{plan ? 'Replace my plan with this one' : 'Start my plan'}</button>
          <span className="small muted">{chosen.constraints.daysPerWeek} days × {chosen.constraints.minutesPerDay} min for {chosen.constraints.weeks} weeks</span>
        </div>
      </section>

      {placement.writing?.feedback && (
        <details className="card">
          <summary><b>Your essay feedback</b></summary>
          <p>{placement.writing.feedback.summary}</p>
          {placement.writing.feedback.issues.map((x, i) => (
            <div key={i} className="fb tip"><b>“{x.quote}” → {x.fix}</b>{x.why} <span className="pill">{x.category}</span></div>
          ))}
          <div className="fb plain"><b>Rewrite first</b>{placement.writing.feedback.rewriteTarget}</div>
        </details>
      )}
      {placement.speaking?.feedback && (
        <details className="card">
          <summary><b>Your speaking feedback</b></summary>
          <p>{placement.speaking.feedback.summary}</p>
          {placement.speaking.feedback.issues.map((x, i) => (
            <div key={i} className="fb tip"><b>“{x.quote}” → {x.fix}</b>{x.why}</div>
          ))}
        </details>
      )}
      <div className="row"><a className="btn ghost" href="#placement" onClick={async () => { await setKV('placementDraft', { step: 'intro' }); }}>Retake the placement test</a></div>
    </div>
  );
}
