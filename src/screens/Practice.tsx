import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { usePlan, useSettings } from '../lib/store';
import { KIND_INFO, type Level, type PracticeSet, type SetKind } from '../data/practice';
import { allSets, cardsFromMistakes, nextSet, saveAttempt } from '../lib/progress';
import { marksPerItem } from '../lib/practice';
import { ClozePlayer, KwtPlayer, R5Player, R8Player, type FinishInfo } from '../components/Players';

const USE_KINDS: SetKind[] = ['mc', 'open', 'wf', 'kwt'];
const READ_KINDS: SetKind[] = ['r5', 'r8'];

export default function Practice() {
  const plan = usePlan();
  const settings = useSettings();
  const [level, setLevel] = useState<Level>('C1');
  const [active, setActive] = useState<PracticeSet | null>(null);
  const [busyKind, setBusyKind] = useState<SetKind | null>(null);
  const [error, setError] = useState('');
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (plan) setLevel(plan.exam);
  }, [plan?.exam]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useLiveQuery(async () => {
    const attempts = await db.attempts.where('level').equals(level).toArray();
    const out: Record<string, { sets: number; tries: number; pct: number | null; last: number | null }> = {};
    for (const k of [...USE_KINDS, ...READ_KINDS]) {
      const a = attempts.filter((x) => x.kind === k).sort((x, y) => (x.at < y.at ? -1 : 1));
      const recent = a.slice(-5);
      const sum = recent.reduce((s, x) => s + x.correct, 0);
      const tot = recent.reduce((s, x) => s + x.total, 0);
      out[k] = {
        sets: (await allSets(k, level)).length,
        tries: a.length,
        pct: tot ? Math.round((sum / tot) * 100) : null,
        last: a.length ? Math.round((a[a.length - 1].correct / a[a.length - 1].total) * 100) : null,
      };
    }
    return out;
  }, [level, active]);

  const start = async (kind: SetKind) => {
    setError('');
    const s = await nextSet(kind, level);
    if (s) {
      setActive(s);
      setRun((r) => r + 1);
      window.scrollTo(0, 0);
    } else setError(`No ${KIND_INFO[kind].name} sets at ${level} yet${settings?.claudeKey ? '. Generate one with Claude.' : '. Add a Claude key in Settings to generate them.'}`);
  };

  const generate = async (kind: SetKind) => {
    if (!settings) return;
    setError('');
    setBusyKind(kind);
    try {
      const { generateSet } = await import('../lib/generate');
      const avoid = (await allSets(kind, level)).map((s) => ('title' in s ? s.title : '')).filter(Boolean);
      const s = await generateSet({ apiKey: settings.claudeKey, model: settings.claudeModel, kind, level, avoid });
      await db.sets.put(s);
      setActive(s);
      setRun((r) => r + 1);
      window.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyKind(null);
    }
  };

  if (active) return <Session key={`${active.id}:${run}`} set={active} onExit={() => setActive(null)} onNext={() => start(active.kind)} />;

  const tile = (k: SetKind) => {
    const info = KIND_INFO[k];
    const st = stats?.[k];
    return (
      <div key={k} className="card" style={{ gap: 10 }}>
        <div className="row between">
          <span className="label">{info.part}</span>
          {st?.pct != null && <span className={`pill ${st.pct >= 75 ? 'ok' : st.pct >= 60 ? 'teal' : 'focus'}`}>{st.pct}% recent</span>}
        </div>
        <h3>{info.name}</h3>
        <p className="small muted">{st ? `${st.sets} set${st.sets === 1 ? '' : 's'} at ${level} · ${st.tries ? `${st.tries} done` : 'not tried yet'}` : ' '}</p>
        <div className="row">
          <button className="btn" onClick={() => start(k)} disabled={!st?.sets}>Practise</button>
          {settings?.claudeKey && (
            <button className="btn soft" onClick={() => generate(k)} disabled={busyKind !== null}>{busyKind === k ? 'Writing a new set…' : 'New set'}</button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <div className="stack-sm">
          <span className="label">Practice</span>
          <h1>Reading and Use of English</h1>
          <p className="muted">Exam-format tasks with an explanation for every answer. Your mistakes become review cards.</p>
        </div>
        <div className="seg" role="group" aria-label="Level">
          {(['C1', 'C2'] as Level[]).map((l) => <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l === 'C1' ? 'C1 Advanced' : 'C2 Proficiency'}</button>)}
        </div>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {busyKind && <div className="notice">Claude is writing a new {KIND_INFO[busyKind].name.toLowerCase()} set and checking it against the exam format. This takes up to a minute.</div>}

      <section className="stack-sm">
        <h2>Use of English</h2>
        <div className="grid-4">{USE_KINDS.map(tile)}</div>
      </section>
      <section className="stack-sm">
        <h2>Reading</h2>
        <div className="grid-4">{READ_KINDS.map(tile)}</div>
      </section>
      {!settings?.claudeKey && (
        <p className="small muted">The app comes with a starter set for each part. Add a Claude key in <a href="#settings">Settings</a> for unlimited new sets on varied topics and for checking answers that aren’t in the key.</p>
      )}
    </div>
  );
}

function Session({ set, onExit, onNext }: { set: PracticeSet; onExit: () => void; onNext: () => void }) {
  const info = KIND_INFO[set.kind];
  const [done, setDone] = useState<{ info: FinishInfo; attemptId: number; newCards: number } | null>(null);

  const finish = async (r: FinishInfo) => {
    await saveAttempt(set, r.correct, r.total);
    const last = await db.attempts.orderBy('id').last();
    const newCards = await cardsFromMistakes(set, r.wrong);
    setDone({ info: r, attemptId: last?.id ?? 0, newCards });
  };

  const upgrade = async (r: FinishInfo) => {
    if (!done) return;
    await db.attempts.update(done.attemptId, { correct: r.correct });
    const keep = new Set(r.wrong);
    const removed = done.info.wrong.filter((w) => !keep.has(w));
    await db.cards.bulkDelete(removed.map((w) => `m-${set.id}-${w}`));
    setDone({ ...done, info: r, newCards: Math.max(0, done.newCards - removed.length) });
  };

  const marks = done ? done.info.correct * marksPerItem(set.kind) : 0;
  const maxMarks = done ? done.info.total * marksPerItem(set.kind) : 0;

  return (
    <div className="stack" style={{ maxWidth: set.kind === 'r5' || set.kind === 'r8' ? 1080 : 820, margin: '0 auto' }}>
      <div className="row between">
        <button className="btn ghost" style={{ paddingLeft: 0 }} onClick={onExit}>← All parts</button>
        <span className="pill">{set.level} · about {info.minutes} min{set.source === 'ai' ? ' · new set' : ''}</span>
      </div>
      <div className="stack-sm">
        <span className="label">{info.part} · {info.name}</span>
        <h1 style={{ fontSize: '1.6rem' }}>{set.title}</h1>
        <p className="small muted">{info.help}</p>
      </div>
      {set.kind === 'kwt' ? <KwtPlayer set={set} onFinish={finish} onUpgrade={upgrade} />
        : set.kind === 'r5' ? <R5Player set={set} onFinish={finish} />
        : set.kind === 'r8' ? <R8Player set={set} onFinish={finish} />
        : <ClozePlayer set={set} onFinish={finish} onUpgrade={upgrade} />}
      {done && (
        <div className="card tint">
          <h2>{done.info.correct} of {done.info.total} · {marks}/{maxMarks} exam marks</h2>
          <p className="small">
            {done.newCards > 0 ? `${done.newCards} mistake${done.newCards === 1 ? '' : 's'} added to your review cards. ` : ''}
            {done.info.correct / done.info.total >= 0.75 ? 'Strong result for this part.' : done.info.correct / done.info.total >= 0.6 ? 'Around the pass mark for this part.' : 'Below the pass mark for this part: read the explanations, then try another set.'}
          </p>
          <div className="row">
            <button className="btn" onClick={() => { setDone(null); onNext(); }}>Next set</button>
            <a className="btn soft" href="#cards">Review cards</a>
            <button className="btn ghost" onClick={onExit}>All parts</button>
          </div>
        </div>
      )}
    </div>
  );
}
