import { Fragment, useState, type ReactNode } from 'react';
import type { ClozeSet, KwtSet, R5Set, R8Set } from '../data/practice';
import { examWordCount, gapCorrect, KWT_RANGE, parseGaps, sentenceForGap } from '../lib/practice';
import { isAccepted } from '../lib/adaptive';
import { useSettings } from '../lib/store';

export interface FinishInfo {
  correct: number;
  total: number;
  /** Gap numbers (cloze) or item indexes (KWT, reading) answered wrongly. */
  wrong: number[];
}

type PlayerProps<S> = { set: S; onFinish: (r: FinishInfo) => void; onUpgrade?: (r: FinishInfo) => void };

/** "Ask Claude" for an answer that isn't in the key. Calls onAccepted when the examiner-style check accepts it. */
function JudgeButton({ task, context, given, accepted, onAccepted }: { task: string; context: string; given: string; accepted: string[]; onAccepted: () => void }) {
  const s = useSettings();
  const [state, setState] = useState<'idle' | 'busy' | { ok: boolean; text: string }>('idle');
  if (!s?.claudeKey || !given.trim()) return null;
  if (typeof state === 'object') return <div className={state.ok ? 'fb ok' : 'fb plain'} style={{ marginTop: 6 }}><b>{state.ok ? 'Claude: your answer works' : 'Claude: not accepted'}</b>{state.text}</div>;
  return (
    <button
      className="btn ghost"
      style={{ padding: '4px 0', fontSize: '.85rem' }}
      disabled={state === 'busy'}
      onClick={async () => {
        setState('busy');
        try {
          const { judgeAnswer } = await import('../lib/generate');
          const r = await judgeAnswer({ apiKey: s.claudeKey, model: s.claudeModel, task, context, given, accepted });
          setState({ ok: r.acceptable, text: r.explanation });
          if (r.acceptable) onAccepted();
        } catch (e) {
          setState({ ok: false, text: (e as Error).message });
        }
      }}
    >
      {state === 'busy' ? 'Checking…' : 'Is my answer also correct? Ask Claude'}
    </button>
  );
}

/** Stable shuffle (same order every time for the same set and gap), so the right answer isn't always A. */
export function stableShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function CheckBar({ checked, correct, total, onCheck, disabled, extra }: { checked: boolean; correct: number; total: number; onCheck: () => void; disabled?: boolean; extra?: ReactNode }) {
  return (
    <div className="row between" style={{ position: checked ? 'static' : 'sticky', bottom: 'calc(var(--tabbar-h, 0px) + 8px)', background: 'var(--surface)', padding: '10px 12px', borderRadius: 'var(--r-sm)', boxShadow: 'var(--shadow)', zIndex: 2 }}>
      {checked ? <b className="num">{correct} / {total} correct</b> : <span className="small muted">Answer everything you can, then check.</span>}
      <div className="row">{checked ? extra : <button className="btn" onClick={onCheck} disabled={disabled}>Check answers</button>}</div>
    </div>
  );
}

// ------------------------------------------------------------ Parts 1–3

export function ClozePlayer({ set, onFinish, onUpgrade }: PlayerProps<ClozeSet>) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [extraOk, setExtraOk] = useState<Set<number>>(new Set());
  const tokens = parseGaps(set.text);
  const isOk = (n: number) => extraOk.has(n) || gapCorrect(set.gaps.find((g) => g.n === n)!, answers[n]);
  const result = (): FinishInfo => {
    const wrong = set.gaps.filter((g) => !isOk(g.n)).map((g) => g.n);
    return { correct: set.gaps.length - wrong.length, total: set.gaps.length, wrong };
  };
  const task = set.kind === 'mc' ? 'Multiple-choice cloze' : set.kind === 'open' ? 'Open cloze (one word only)' : 'Word formation';

  return (
    <div className="stack">
      <div className="paper cloze">
        {tokens.map((t, i) => {
          if (t.type === 'text') return <Fragment key={i}>{t.value}</Fragment>;
          const g = set.gaps.find((x) => x.n === t.n)!;
          const state = checked ? (isOk(t.n) ? 'ok' : 'bad') : '';
          return (
            <span key={i} className={`gapwrap ${state}`}>
              <sup>{t.n}</sup>
              {set.kind === 'mc' ? (
                <select id={`g-${set.id}-${t.n}`} className="gap-select" value={answers[t.n] ?? ''} disabled={checked} onChange={(e) => setAnswers({ ...answers, [t.n]: e.target.value })} aria-label={`Gap ${t.n}`}>
                  <option value="">…</option>
                  {stableShuffle(g.options!, `${set.id}:${g.n}`).map((o, k) => <option key={o} value={o}>{'ABCD'[k]} {o}</option>)}
                </select>
              ) : (
                <input id={`g-${set.id}-${t.n}`} className="gap-input" autoComplete="off" autoCapitalize="off" spellCheck={false} value={answers[t.n] ?? ''} disabled={checked} onChange={(e) => setAnswers({ ...answers, [t.n]: e.target.value })} aria-label={`Gap ${t.n}`} />
              )}
              {g.stem && <span className="stem">{g.stem}</span>}
            </span>
          );
        })}
      </div>

      {checked && (
        <div className="stack-sm">
          {set.gaps.map((g) => {
            const ok = isOk(g.n);
            const given = answers[g.n] ?? '';
            return (
              <div key={g.n} className={`fb ${ok ? 'ok' : 'bad'}`}>
                <b>{g.n}. {g.accepted.join(' / ')}{!ok && given ? `  (you: ${given})` : ''}{!ok && !given ? '  (no answer)' : ''}</b>
                {g.explain}
                {g.whyNot && <div className="small" style={{ marginTop: 4 }}><i>Why not the others:</i> {g.whyNot}</div>}
                {!ok && set.kind !== 'mc' && (
                  <JudgeButton task={task} context={sentenceForGap(set, g.n) + (g.stem ? ` (stem word: ${g.stem})` : '')} given={given} accepted={g.accepted} onAccepted={() => { const next = new Set(extraOk).add(g.n); setExtraOk(next); onUpgrade?.({ ...result(), correct: result().correct + 1, wrong: result().wrong.filter((x) => x !== g.n) }); }} />
                )}
              </div>
            );
          })}
        </div>
      )}
      <CheckBar checked={checked} correct={result().correct} total={set.gaps.length} onCheck={() => { setChecked(true); onFinish(result()); }} />
    </div>
  );
}

// ------------------------------------------------------------ Part 4

export function KwtPlayer({ set, onFinish, onUpgrade }: PlayerProps<KwtSet>) {
  const [answers, setAnswers] = useState<string[]>(set.items.map(() => ''));
  const [checked, setChecked] = useState(false);
  const [extraOk, setExtraOk] = useState<Set<number>>(new Set());
  const [lo, hi] = KWT_RANGE[set.level];
  const isOk = (i: number) => extraOk.has(i) || isAccepted(answers[i], set.items[i].accepted);
  const result = (): FinishInfo => {
    const wrong = set.items.map((_, i) => i).filter((i) => !isOk(i));
    return { correct: set.items.length - wrong.length, total: set.items.length, wrong };
  };
  return (
    <div className="stack">
      {set.items.map((it, i) => {
        const [before, after] = it.second.split('___');
        const wc = examWordCount(answers[i]);
        const ok = isOk(i);
        return (
          <div key={i} className="paper stack-sm" style={checked ? { outline: `2px solid var(--${ok ? 'good' : 'rose'})` } : undefined}>
            <p><b>{i + 1}.</b> {it.lead}</p>
            <p className="kw">{it.key}</p>
            <p>
              {before}
              <input id={`k-${set.id}-${i}`} className="gap-input" style={{ width: 'min(320px, 100%)' }} autoComplete="off" autoCapitalize="off" spellCheck={false} value={answers[i]} disabled={checked} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} aria-label={`Answer ${i + 1}`} />
              {after}
            </p>
            {!checked && answers[i].trim() && (
              <span className={`small ${wc < lo || wc > hi ? '' : 'muted'}`} style={wc < lo || wc > hi ? { color: 'var(--rose)' } : undefined}>
                {wc} word{wc === 1 ? '' : 's'} (allowed {lo}–{hi}){!answers[i].toLowerCase().includes(it.key.toLowerCase()) ? ` · must include ${it.key}` : ''}
              </span>
            )}
            {checked && (
              <div className={`fb ${ok ? 'ok' : 'bad'}`}>
                <b>{it.accepted[0]}{!ok && answers[i] ? `  (you: ${answers[i]})` : ''}</b>
                {it.explain}
                {it.accepted.length > 1 && <div className="small" style={{ marginTop: 4 }}>Also accepted: {it.accepted.slice(1).join(' / ')}</div>}
                {!ok && <JudgeButton task={`Key word transformation, ${lo}–${hi} words including the key word unchanged; contractions count as two words`} context={`${it.lead}\nKey word: ${it.key}\n${it.second}`} given={answers[i]} accepted={it.accepted} onAccepted={() => { setExtraOk(new Set(extraOk).add(i)); onUpgrade?.({ ...result(), correct: result().correct + 1, wrong: result().wrong.filter((x) => x !== i) }); }} />}
              </div>
            )}
          </div>
        );
      })}
      <CheckBar checked={checked} correct={result().correct} total={set.items.length} onCheck={() => { setChecked(true); onFinish(result()); }} />
    </div>
  );
}

// ------------------------------------------------------------ Reading

/** Render text with the given evidence phrases highlighted. */
function Highlighted({ text, marks }: { text: string; marks: string[] }) {
  const found = marks.filter((m) => m && text.includes(m));
  if (!found.length) return <>{text}</>;
  const parts: ReactNode[] = [];
  let rest = text;
  let k = 0;
  while (rest) {
    let best: { i: number; m: string } | null = null;
    for (const m of found) {
      const i = rest.indexOf(m);
      if (i >= 0 && (!best || i < best.i)) best = { i, m };
    }
    if (!best) { parts.push(rest); break; }
    parts.push(rest.slice(0, best.i));
    parts.push(<mark key={k++}>{best.m}</mark>);
    rest = rest.slice(best.i + best.m.length);
  }
  return <>{parts}</>;
}

export function R5Player({ set, onFinish }: PlayerProps<R5Set>) {
  const [answers, setAnswers] = useState<(number | undefined)[]>(set.questions.map(() => undefined));
  const [checked, setChecked] = useState(false);
  const result = (): FinishInfo => {
    const wrong = set.questions.map((_, i) => i).filter((i) => answers[i] !== set.questions[i].answer);
    return { correct: set.questions.length - wrong.length, total: set.questions.length, wrong };
  };
  const marks = checked ? set.questions.map((q) => q.evidence ?? '') : [];
  return (
    <div className="stack">
      <div className="reading-layout">
        <div className="paper reading-text">
          <h3 style={{ marginBottom: 10 }}>{set.title}</h3>
          {set.paragraphs.map((p, i) => <p key={i}><Highlighted text={p} marks={marks} /></p>)}
        </div>
        <div className="stack">
          {set.questions.map((q, i) => (
            <div key={i} className="stack-sm">
              <p><b>{i + 1}.</b> {q.q}</p>
              <div className="choices">
                {q.options.map((o, k) => {
                  const st = checked ? (k === q.answer ? 'right' : answers[i] === k ? 'wrongpick' : '') : '';
                  return (
                    <button key={k} className={`choice ${st}`} aria-pressed={answers[i] === k} disabled={checked} onClick={() => setAnswers(answers.map((a, j) => (j === i ? k : a)))}>
                      <span className="letter">{'ABCD'[k]}</span>{o}
                    </button>
                  );
                })}
              </div>
              {checked && <div className={`fb ${answers[i] === q.answer ? 'ok' : 'bad'}`}><b>{'ABCD'[q.answer]}{q.evidence ? `: “${q.evidence}”` : ''}</b>{q.explain}</div>}
            </div>
          ))}
        </div>
      </div>
      <CheckBar checked={checked} correct={result().correct} total={set.questions.length} onCheck={() => { setChecked(true); onFinish(result()); }} />
    </div>
  );
}

export function R8Player({ set, onFinish }: PlayerProps<R8Set>) {
  const [answers, setAnswers] = useState<(string | undefined)[]>(set.questions.map(() => undefined));
  const [checked, setChecked] = useState(false);
  const labels = set.sections.map((s) => s.label);
  const result = (): FinishInfo => {
    const wrong = set.questions.map((_, i) => i).filter((i) => answers[i] !== set.questions[i].answer);
    return { correct: set.questions.length - wrong.length, total: set.questions.length, wrong };
  };
  return (
    <div className="stack">
      <p className="small muted">{set.intro}</p>
      <div className="reading-layout">
        <div className="stack reading-text">
          {set.sections.map((s) => (
            <div key={s.label} className="paper">
              <p><b className="kw">{s.label}</b> <b>{s.heading}</b></p>
              <p><Highlighted text={s.text} marks={checked ? set.questions.filter((q) => q.answer === s.label).map((q) => q.evidence ?? '') : []} /></p>
            </div>
          ))}
        </div>
        <div className="stack-sm">
          <p className="small muted">Which person …</p>
          {set.questions.map((q, i) => (
            <div key={i} className="stack-sm" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
              <div className="row between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <span className="grow"><b>{i + 1}.</b> {q.q}</span>
                <div className="seg" role="group" aria-label={`Question ${i + 1}`}>
                  {labels.map((l) => <button key={l} aria-pressed={answers[i] === l} disabled={checked} onClick={() => setAnswers(answers.map((a, j) => (j === i ? l : a)))}>{l}</button>)}
                </div>
              </div>
              {checked && <div className={`fb ${answers[i] === q.answer ? 'ok' : 'bad'}`}><b>{q.answer}{answers[i] && answers[i] !== q.answer ? `  (you: ${answers[i]})` : ''}</b>{q.explain}</div>}
            </div>
          ))}
        </div>
      </div>
      <CheckBar checked={checked} correct={result().correct} total={set.questions.length} onCheck={() => { setChecked(true); onFinish(result()); }} />
    </div>
  );
}
