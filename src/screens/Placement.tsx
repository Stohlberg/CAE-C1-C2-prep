import { useEffect, useMemo, useRef, useState } from 'react';
import { getKV, setKV, db, type PaperEstimate, type PlacementResult } from '../lib/db';
import { saveSettings, useSettings } from '../lib/store';
import { estimate, isAccepted, nextItem, type Response } from '../lib/adaptive';
import { speakingToScale, writingToScale, type PaperId } from '../lib/exam';
import type { SpeakingFeedback, WritingFeedback } from '../lib/claude';
import { playScript, type Line } from '../lib/tts';
import { startRecording, transcribeOpenAI, type Recording } from '../lib/recorder';
import { fmtTime, useCountdown } from '../lib/useCountdown';
import { LISTENING, READING, SPEAKING, USE_ITEMS, USE_TYPE_HELP, USE_TYPE_LABEL, WRITING, type UseItem } from '../data/placement';
import { go } from '../lib/nav';

type Step = 'intro' | 'use' | 'reading' | 'listening' | 'writing' | 'speaking' | 'time';
const STEPS: { id: Step; label: string; minutes: number }[] = [
  { id: 'use', label: 'Use of English', minutes: 20 },
  { id: 'reading', label: 'Reading', minutes: 15 },
  { id: 'listening', label: 'Listening', minutes: 10 },
  { id: 'writing', label: 'Writing', minutes: 30 },
  { id: 'speaking', label: 'Speaking', minutes: 5 },
  { id: 'time', label: 'Your time', minutes: 2 },
];
const USE_MAX_ITEMS = 30;

interface UseResp extends Response { id: string; answer: string }
interface Draft {
  step: Step;
  use?: { deadline: number; responses: UseResp[] };
  reading?: { deadline: number; answers: Record<string, number> };
  listening?: { plays1: number; plays2: number; answers: Record<string, number>; gaps: Record<string, string> };
  writing?: { deadline: number; text: string; submitted?: boolean; feedback?: WritingFeedback; selfScores?: number[] };
  speaking?: { transcript: string; seconds: number; skipped?: boolean; feedback?: SpeakingFeedback; selfScores?: number[] };
}

const DRAFT_KEY = 'placementDraft';
const wordCount = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

export default function Placement() {
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => {
    getKV<Draft>(DRAFT_KEY, { step: 'intro' }).then(setDraft);
  }, []);
  const update = (patch: Partial<Draft>) =>
    setDraft((d) => {
      const next = { ...(d as Draft), ...patch };
      setKV(DRAFT_KEY, next);
      return next;
    });
  if (!draft) return null;

  const idx = STEPS.findIndex((s) => s.id === draft.step);
  return (
    <div className="stack" style={{ maxWidth: 820, margin: '0 auto' }}>
      {draft.step !== 'intro' && (
        <div className="stack-sm">
          <div className="row between">
            <span className="label">Placement test · {STEPS[idx].label}</span>
            <span className="small muted">Step {idx + 1} of {STEPS.length}</span>
          </div>
          <div className="progress"><span style={{ width: `${(idx / STEPS.length) * 100}%` }} /></div>
        </div>
      )}
      {draft.step === 'intro' && <Intro onStart={() => update({ step: 'use', use: { deadline: Date.now() + 20 * 60000, responses: [] } })} />}
      {draft.step === 'use' && <UseSection draft={draft} update={update} />}
      {draft.step === 'reading' && <ReadingSection draft={draft} update={update} />}
      {draft.step === 'listening' && <ListeningSection draft={draft} update={update} />}
      {draft.step === 'writing' && <WritingSection draft={draft} update={update} />}
      {draft.step === 'speaking' && <SpeakingSection draft={draft} update={update} />}
      {draft.step === 'time' && <TimeSection draft={draft} />}
    </div>
  );
}

type SectionProps = { draft: Draft; update: (p: Partial<Draft>) => void };

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div className="card stack">
      <span className="label">Placement test</span>
      <h1>About 70 minutes, in six steps</h1>
      <div className="stack-sm">
        {STEPS.map((s, i) => (
          <div className="task" key={s.id} style={{ gridTemplateColumns: '28px 1fr auto' }}>
            <span className="kw">{i + 1}</span>
            <div>{s.label}</div>
            <span className="t">{s.minutes} min</span>
          </div>
        ))}
      </div>
      <p className="small muted">
        Each section is timed like the real exam. Your answers are saved as you go, so you can close the app between sections and carry on later; the clock
        of a section that has started keeps running. Use headphones for Listening and a quiet room for Speaking.
      </p>
      <div className="row"><button className="btn" onClick={onStart}>Start Use of English</button></div>
    </div>
  );
}

function Timer({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const left = useCountdown(deadline, onExpire);
  return <span className={`timer ${left < 60 ? 'low' : ''}`} aria-live={left < 60 ? 'polite' : 'off'}>{fmtTime(left)} left</span>;
}

// ------------------------------------------------------------ Use of English

function UseSection({ draft, update }: SectionProps) {
  const st = draft.use!;
  const used = useMemo(() => new Set(st.responses.map((r) => r.id)), [st.responses]);
  const est = useMemo(() => estimate(st.responses), [st.responses]);
  const last = st.responses.length ? USE_ITEMS.find((i) => i.id === st.responses[st.responses.length - 1].id)?.type : undefined;
  const item = st.responses.length < USE_MAX_ITEMS ? nextItem(USE_ITEMS, used, est.theta, last) : undefined;
  const [answer, setAnswer] = useState('');
  const finish = () => update({ step: 'reading', reading: { deadline: Date.now() + READING.minutes * 60000, answers: {} } });

  useEffect(() => {
    if (!item) finish();
  }, [item]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!item) return null;

  const submit = (given: string) => {
    const r: UseResp = { id: item.id, b: item.b, correct: given.trim() !== '' && isAccepted(given, item.accepted), answer: given };
    setAnswer('');
    update({ use: { ...st, responses: [...st.responses, r] } });
  };

  return (
    <div className="card stack">
      <div className="row between">
        <span className="small muted">Question {st.responses.length + 1} of about {USE_MAX_ITEMS}</span>
        <div className="row">
          {st.responses.length >= 5 && <span className="pill teal">Estimate so far: {Math.round(est.theta - est.sd)}–{Math.round(est.theta + est.sd)}</span>}
          <Timer deadline={st.deadline} onExpire={finish} />
        </div>
      </div>
      <UseQuestion key={item.id} item={item} answer={answer} setAnswer={setAnswer} onSubmit={submit} />
      <div className="row">
        <button className="btn" onClick={() => submit(answer)} disabled={!answer.trim()}>Next</button>
        <button className="btn ghost" onClick={() => submit('')}>Not sure, skip</button>
      </div>
    </div>
  );
}

function UseQuestion({ item, answer, setAnswer, onSubmit }: { item: UseItem; answer: string; setAnswer: (s: string) => void; onSubmit: (s: string) => void }) {
  const [before, after] = item.text.split('___');
  const input = (
    <input
      id={`ans-${item.id}`}
      className="gap-input"
      autoFocus
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label="Your answer"
      value={answer}
      onChange={(e) => setAnswer(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && answer.trim() && onSubmit(answer)}
    />
  );
  return (
    <div className="stack-sm">
      <h3>{USE_TYPE_LABEL[item.type]}</h3>
      <p className="small muted">{USE_TYPE_HELP[item.type]}</p>
      <div className="paper">
        {item.type === 'kwt' && (
          <>
            <p>{item.lead}</p>
            <p className="kw">{item.key}</p>
          </>
        )}
        <p>
          {before}
          {item.type === 'mc' ? <b className="kw"> ({answer || '…'}) </b> : input}
          {after} {item.type === 'wf' && <span className="kw">{item.key}</span>}
        </p>
      </div>
      {item.type === 'mc' && (
        <div className="choices">
          {item.options!.map((o, i) => (
            <button key={o} className="choice" aria-pressed={answer === o} onClick={() => setAnswer(o)}>
              <span className="letter">{'ABCD'[i]}</span>
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------ Reading

function ReadingSection({ draft, update }: SectionProps) {
  const st = draft.reading!;
  const finish = () => update({ step: 'listening', listening: { plays1: 0, plays2: 0, answers: {}, gaps: {} } });
  const answered = Object.keys(st.answers).length;
  return (
    <div className="card stack">
      <div className="row between">
        <h2>{READING.title}</h2>
        <Timer deadline={st.deadline} onExpire={finish} />
      </div>
      <p className="small muted">{READING.instructions}</p>
      <div className="paper">{READING.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
      {READING.questions.map((q, n) => (
        <McBlock key={q.id} n={n + 1} q={q.q} options={q.options} value={st.answers[q.id]} onChange={(v) => update({ reading: { ...st, answers: { ...st.answers, [q.id]: v } } })} />
      ))}
      <div className="row">
        <button className="btn" onClick={finish}>{answered < READING.questions.length ? `Submit (${READING.questions.length - answered} unanswered)` : 'Submit and go to Listening'}</button>
      </div>
    </div>
  );
}

function McBlock({ n, q, options, value, onChange }: { n: number; q: string; options: string[]; value?: number; onChange: (v: number) => void }) {
  return (
    <div className="stack-sm">
      <p><b>{n}.</b> {q}</p>
      <div className="choices">
        {options.map((o, i) => (
          <button key={i} className="choice" aria-pressed={value === i} onClick={() => onChange(i)}>
            <span className="letter">{'ABCD'[i]}</span>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------ Listening

function Player({ lines, plays, onPlayed }: { lines: Line[]; plays: number; onPlayed: () => void }) {
  const s = useSettings();
  const [state, setState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [err, setErr] = useState('');
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  if (!s) return null;
  const play = async () => {
    setErr('');
    abort.current = new AbortController();
    const neural = s.voiceEngine === 'neural' && !!s.openaiKey;
    setState(neural ? 'loading' : 'playing');
    try {
      await playScript(lines, {
        engine: s.voiceEngine,
        openaiKey: s.openaiKey,
        device: { female: s.deviceVoiceFemale, male: s.deviceVoiceMale },
        signal: abort.current.signal,
        onLine: () => setState('playing'),
      });
      if (!abort.current.signal.aborted) onPlayed();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setState('idle');
    }
  };
  const left = 2 - plays;
  return (
    <div className="stack-sm">
      <div className="row">
        <button className="btn" onClick={play} disabled={state !== 'idle' || left <= 0}>
          {state === 'loading' ? 'Preparing audio…' : state === 'playing' ? 'Playing…' : left === 2 ? '▶ Play recording' : left === 1 ? '▶ Play second time' : 'Played twice'}
        </button>
        <span className="small muted">You hear each recording twice, as in the exam.</span>
      </div>
      {s.voiceEngine === 'neural' && !s.openaiKey && <p className="small muted">No OpenAI key, so your device’s voices will be used.</p>}
      {err && (
        <div className="error">
          {err}{' '}
          {s.voiceEngine === 'neural' && (
            <button className="btn ghost" onClick={() => saveSettings({ voiceEngine: 'browser' })}>Use device voices instead</button>
          )}
        </div>
      )}
    </div>
  );
}

function ListeningSection({ draft, update }: SectionProps) {
  const st = draft.listening!;
  const set = (patch: Partial<NonNullable<Draft['listening']>>) => update({ listening: { ...st, ...patch } });
  const e1 = LISTENING.extract1;
  const e2 = LISTENING.extract2;
  const lines1: Line[] = e1.script.map((l) => ({ voice: e1.voices[l.speaker], text: l.text }));
  const lines2: Line[] = e2.script.map((l) => ({ voice: 'female', text: l.text }));
  return (
    <div className="stack">
      <div className="card stack">
        <h2>{e1.title}</h2>
        <p className="small muted">{e1.intro}</p>
        <Player lines={lines1} plays={st.plays1} onPlayed={() => set({ plays1: st.plays1 + 1 })} />
        {e1.questions.map((q, n) => (
          <McBlock key={q.id} n={n + 1} q={q.q} options={q.options} value={st.answers[q.id]} onChange={(v) => set({ answers: { ...st.answers, [q.id]: v } })} />
        ))}
      </div>
      <div className="card stack">
        <h2>{e2.title}</h2>
        <p className="small muted">{e2.intro}</p>
        <Player lines={lines2} plays={st.plays2} onPlayed={() => set({ plays2: st.plays2 + 1 })} />
        {e2.gaps.map((g, n) => (
          <p key={g.id} className="paper" style={{ padding: '10px 14px' }}>
            <b>{n + 3}.</b> {g.before}{' '}
            <input id={`gap-${g.id}`} className="gap-input" aria-label={`Answer ${n + 3}`} autoComplete="off" spellCheck={false} value={st.gaps[g.id] ?? ''} onChange={(e) => set({ gaps: { ...st.gaps, [g.id]: e.target.value } })} />{' '}
            {g.after}
          </p>
        ))}
      </div>
      <div className="row">
        <button className="btn" onClick={() => update({ step: 'writing', writing: { deadline: Date.now() + WRITING.minutes * 60000, text: '' } })}>Submit and go to Writing</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ Writing

const WRITING_CRITERIA = [
  { name: 'Content', hint: '5: every point covered and developed. 3: one point thin. 1: points missing.' },
  { name: 'Communicative achievement', hint: '4: engaging, consistent register. 3: holds attention, mostly right tone. 2: complex ideas unclear.' },
  { name: 'Organisation', hint: '4: flows smoothly. 3: coherent with varied linkers. 2: weak links between sentences or paragraphs.' },
  { name: 'Language', hint: '4: less common words and idioms used well. 3: good range, occasional errors. 2: mostly everyday words, noticeable errors.' },
];

function WritingSection({ draft, update }: SectionProps) {
  const s = useSettings();
  const st = draft.writing!;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [self, setSelf] = useState<number[]>(st.selfScores ?? [4, 3, 3, 3]);
  const set = (patch: Partial<NonNullable<Draft['writing']>>) => update({ writing: { ...st, ...patch } });
  const words = wordCount(st.text);

  const grade = async () => {
    if (!s) return;
    setBusy(true);
    setErr('');
    try {
      const { gradeWriting } = await import('../lib/claude');
      const feedback = await gradeWriting({ apiKey: s.claudeKey, model: s.claudeModel, task: WRITING.task, taskType: WRITING.taskType, text: st.text });
      set({ submitted: true, feedback });
    } catch (e) {
      setErr((e as Error).message);
      set({ submitted: true });
    } finally {
      setBusy(false);
    }
  };
  const goNext = () => update({ step: 'speaking', speaking: { transcript: '', seconds: 0 } });

  if (!st.submitted) {
    return (
      <div className="card stack">
        <div className="row between">
          <h2>Writing · Essay</h2>
          <Timer deadline={st.deadline} onExpire={() => !busy && grade()} />
        </div>
        <div className="paper" style={{ whiteSpace: 'pre-wrap' }}>{WRITING.task}</div>
        <label className="field">
          <span>Your essay</span>
          <textarea id="essay" className="input" value={st.text} onChange={(e) => set({ text: e.target.value })} spellCheck={false} placeholder="Write 220–260 words. Spellcheck is off, as in the exam." />
        </label>
        <div className="row between">
          <span className={`small ${words < 180 || words > 280 ? 'muted' : ''}`}>{words} words (aim for 220–260)</span>
          <button className="btn" onClick={grade} disabled={busy || words < 50}>{busy ? 'Grading…' : 'Submit essay'}</button>
        </div>
      </div>
    );
  }

  if (busy) return <div className="card"><p>Claude is marking your essay against the four Cambridge criteria. This takes up to a minute…</p></div>;

  if (st.feedback) {
    const f = st.feedback;
    const scores = [f.content, f.communicativeAchievement, f.organisation, f.language];
    return (
      <div className="card stack">
        <h2>Your essay feedback</h2>
        <div className="subs">
          {scores.map((c, i) => (
            <div className="sub" key={i}><span>{WRITING_CRITERIA[i].name}</span><b>{c.score}/5</b></div>
          ))}
        </div>
        <p>{f.summary}</p>
        {f.strengths.length > 0 && <div className="fb ok"><b>What works</b>{f.strengths.join(' ')}</div>}
        {f.issues.slice(0, 4).map((x, i) => (
          <div className="fb tip" key={i}><b>“{x.quote}” → {x.fix}</b>{x.why}</div>
        ))}
        <p className="small muted">Your full feedback is saved with your results. Rewriting comes in your daily Writing practice.</p>
        <div className="row"><button className="btn" onClick={goNext}>Continue to Speaking</button></div>
      </div>
    );
  }

  return (
    <div className="card stack">
      <h2>Mark your essay yourself</h2>
      {err ? <div className="error">{err}</div> : <p className="muted">There’s no Claude key, so use the examiner’s criteria below. Be strict: at C1, 3 is a solid pass and 4 is strong.</p>}
      {WRITING_CRITERIA.map((c, i) => (
        <div className="opt-row" key={c.name}>
          <div className="grow"><b>{c.name}</b><br /><span className="small muted">{c.hint}</span></div>
          <div className="seg" role="group" aria-label={c.name}>
            {[1, 2, 3, 4, 5].map((v) => (
              <button key={v} aria-pressed={self[i] === v} onClick={() => setSelf(self.map((x, j) => (j === i ? v : x)))}>{v}</button>
            ))}
          </div>
        </div>
      ))}
      <div className="row">
        {err && <button className="btn soft" onClick={grade}>Try grading again</button>}
        <button className="btn" onClick={() => { set({ selfScores: self }); goNext(); }}>Save and continue</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ Speaking

type SpeakPhase = 'ready' | 'prep' | 'long' | 'follow' | 'review' | 'grading' | 'done';

function SpeakingSection({ draft, update }: SectionProps) {
  const s = useSettings();
  const st = draft.speaking!;
  const [phase, setPhase] = useState<SpeakPhase>(st.feedback || st.selfScores ? 'done' : st.transcript ? 'review' : 'ready');
  const [deadline, setDeadline] = useState<number>();
  const [live, setLive] = useState('');
  const [err, setErr] = useState('');
  const [self, setSelf] = useState<number[]>([3, 3, 3]);
  const rec = useRef<Recording | null>(null);
  const moving = useRef(false);
  const parts = useRef<{ text: string; seconds: number }[]>([]);
  const blobs = useRef<Blob[]>([]);
  const set = (patch: Partial<NonNullable<Draft['speaking']>>) => update({ speaking: { ...st, ...patch } });
  const left = useCountdown(deadline, () => advance());

  async function begin(next: 'long' | 'follow') {
    if (!s) return;
    try {
      rec.current = await startRecording(s.sttEngine);
      rec.current.onTranscript(setLive);
      setLive('');
      setPhase(next);
      setDeadline(Date.now() + (next === 'long' ? SPEAKING.longTurnSeconds : SPEAKING.followUpSeconds) * 1000);
    } catch (e) {
      setErr(`Couldn’t start the microphone: ${(e as Error).message}`);
      setPhase('ready');
    }
  }

  async function stopCurrent() {
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    const out = await r.stop();
    blobs.current.push(out.blob);
    parts.current.push({ text: out.transcript, seconds: out.seconds });
  }

  async function advance() {
    // Guard against the timer and the "finished" button firing together.
    if (moving.current) return;
    moving.current = true;
    try {
      await advanceInner();
    } finally {
      moving.current = false;
    }
  }

  async function advanceInner() {
    if (phase === 'prep') return begin('long');
    if (phase === 'long') {
      await stopCurrent();
      return begin('follow');
    }
    if (phase === 'follow') {
      setDeadline(undefined);
      await stopCurrent();
      let transcript = parts.current.map((p) => p.text).join('\n\n');
      if (s?.sttEngine === 'openai' && s.openaiKey) {
        try {
          const texts = await Promise.all(blobs.current.map((b) => transcribeOpenAI(b, s.openaiKey)));
          transcript = texts.join('\n\n');
        } catch (e) {
          setErr((e as Error).message);
        }
      }
      set({ transcript, seconds: parts.current.reduce((a, p) => a + p.seconds, 0) });
      setPhase('review');
    }
  }

  const grade = async () => {
    if (!s) return;
    setPhase('grading');
    setErr('');
    try {
      const { gradeSpeaking } = await import('../lib/claude');
      const feedback = await gradeSpeaking({
        apiKey: s.claudeKey,
        model: s.claudeModel,
        prompts: `Long turn (1 minute): ${SPEAKING.longTurn.prompt} ${SPEAKING.longTurn.task}\nFollow-up (40 seconds): ${SPEAKING.followUp}`,
        transcript: st.transcript,
        seconds: st.seconds,
      });
      set({ feedback });
      setPhase('done');
    } catch (e) {
      setErr((e as Error).message);
      setPhase('review');
    }
  };

  const finish = () => update({ step: 'time' });

  if (phase === 'done') {
    const f = st.feedback;
    return (
      <div className="card stack">
        <h2>Speaking feedback</h2>
        {f ? (
          <>
            <div className="subs" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
              <div className="sub"><span>Grammar</span><b>{f.grammaticalResource.score}/5</b></div>
              <div className="sub"><span>Vocabulary</span><b>{f.lexicalResource.score}/5</b></div>
              <div className="sub"><span>Discourse</span><b>{f.discourseManagement.score}/5</b></div>
            </div>
            <p>{f.summary}</p>
            {f.usefulPhrases.length > 0 && <div className="fb tip"><b>Phrases that would have helped</b>{f.usefulPhrases.join(' · ')}</div>}
          </>
        ) : (
          <p className="muted">Saved your self-assessment.</p>
        )}
        <div className="row"><button className="btn" onClick={finish}>Last step: your study time</button></div>
      </div>
    );
  }

  if (phase === 'review' || phase === 'grading') {
    return (
      <div className="card stack">
        <h2>Your answer</h2>
        <p className="small muted">This is what was recognised. Fix only obvious recognition mistakes, not your own wording.</p>
        <textarea id="transcript" className="input" style={{ minHeight: 180 }} value={st.transcript} onChange={(e) => set({ transcript: e.target.value })} />
        {err && <div className="error">{err}</div>}
        {s?.claudeKey ? (
          <div className="row">
            <button className="btn" onClick={grade} disabled={phase === 'grading' || wordCount(st.transcript) < 15}>{phase === 'grading' ? 'Grading…' : 'Get feedback'}</button>
            <button className="btn ghost" onClick={() => { setPhase('ready'); parts.current = []; blobs.current = []; set({ transcript: '', seconds: 0 }); }}>Record again</button>
          </div>
        ) : (
          <div className="stack-sm">
            <p className="muted">No Claude key, so rate yourself (3 = solid C1, 4 = strong):</p>
            {['Grammar: range and control', 'Vocabulary: range, less common words', 'Discourse: long turns, linking, little hesitation'].map((label, i) => (
              <div className="opt-row" key={label}>
                <span className="grow">{label}</span>
                <div className="seg" role="group" aria-label={label}>
                  {[1, 2, 3, 4, 5].map((v) => <button key={v} aria-pressed={self[i] === v} onClick={() => setSelf(self.map((x, j) => (j === i ? v : x)))}>{v}</button>)}
                </div>
              </div>
            ))}
            <div className="row"><button className="btn" onClick={() => { set({ selfScores: self }); setPhase('done'); }}>Save and continue</button></div>
          </div>
        )}
      </div>
    );
  }

  const recording = phase === 'long' || phase === 'follow';
  const total = phase === 'prep' ? 15 : phase === 'long' ? SPEAKING.longTurnSeconds : SPEAKING.followUpSeconds;
  const pct = deadline ? ((total - left) / total) * 100 : 0;
  return (
    <div className="card stack">
      <h2>Speaking · Long turn</h2>
      <div className="paper">
        {phase === 'follow' ? (
          <p><b>Follow-up question:</b> {SPEAKING.followUp}</p>
        ) : (
          <>
            <p>{SPEAKING.longTurn.prompt}</p>
            <p><b>{SPEAKING.longTurn.task}</b></p>
          </>
        )}
      </div>
      {phase === 'ready' ? (
        <>
          <p className="small muted">You get 15 seconds to think, then 1 minute to talk, then a 40-second follow-up question. Recording starts automatically. Your microphone will be used; nothing leaves your device unless you get feedback.</p>
          {err && <div className="error">{err}</div>}
          <div className="row">
            <button className="btn" onClick={() => { setErr(''); setPhase('prep'); setDeadline(Date.now() + 15000); }}>I’m ready</button>
            <button className="btn ghost" onClick={() => { set({ skipped: true }); finish(); }}>Skip Speaking for now</button>
          </div>
        </>
      ) : (
        <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'center', gap: 18 }}>
          <div className="ring" style={{ background: `conic-gradient(var(--${recording ? 'honey' : 'primary'}) 0 ${pct}%, var(--line) ${pct}% 100%)` }}>
            <span>{fmtTime(left)}</span>
          </div>
          <div className="grow stack-sm">
            <b>{phase === 'prep' ? 'Think about what you’ll say…' : 'Recording, speak now'}</b>
            {recording && <div className="transcript small" aria-live="polite">{live || '…'}</div>}
            {recording && <div className="row"><button className="btn soft" onClick={advance}>I’ve finished</button></div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------ Time & finish

function TimeSection({ draft }: { draft: Draft }) {
  const [days, setDays] = useState(6);
  const [minutes, setMinutes] = useState(90);
  const [mode, setMode] = useState<'weeks' | 'date'>('weeks');
  const [weeks, setWeeks] = useState(12);
  const [date, setDate] = useState('');
  const [ambition, setAmbition] = useState<'pass' | 'gradeA'>('gradeA');

  const dateWeeks = date ? Math.max(2, Math.floor((new Date(date + 'T00:00:00').getTime() - Date.now()) / (7 * 86400000))) : 0;
  const finalWeeks = mode === 'date' ? dateWeeks : weeks;

  const finish = async () => {
    const result = computeResult(draft, { daysPerWeek: days, minutesPerDay: minutes, weeks: finalWeeks, examDate: mode === 'date' ? date : undefined }, ambition);
    await setKV('placement', result);
    await db.kv.delete(DRAFT_KEY);
    go('results');
  };

  return (
    <div className="card stack">
      <h2>How much time do you have?</h2>
      <div className="opt-row">
        <span>Study days per week</span>
        <div className="seg" role="group" aria-label="Days per week">
          {[3, 4, 5, 6, 7].map((d) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>{d}</button>)}
        </div>
      </div>
      <div className="opt-row">
        <span>Minutes per study day</span>
        <div className="seg" role="group" aria-label="Minutes per day">
          {[45, 60, 75, 90, 120, 150].map((m) => <button key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m}</button>)}
        </div>
      </div>
      <div className="opt-row">
        <span>Exam date</span>
        <div className="seg" role="group" aria-label="Exam date">
          <button aria-pressed={mode === 'weeks'} onClick={() => setMode('weeks')}>Not booked yet</button>
          <button aria-pressed={mode === 'date'} onClick={() => setMode('date')}>I have a date</button>
        </div>
      </div>
      {mode === 'weeks' ? (
        <div className="opt-row">
          <span>I’d like to sit it in about</span>
          <div className="seg" role="group" aria-label="Weeks until exam">
            {[8, 10, 12, 14].map((w) => <button key={w} aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w} weeks</button>)}
          </div>
        </div>
      ) : (
        <label className="field">
          <span>Exam date</span>
          <input id="exam-date" className="input" type="date" value={date} min={new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
        </label>
      )}
      <div className="opt-row">
        <span>I’m aiming for</span>
        <div className="seg" role="group" aria-label="Target result">
          <button aria-pressed={ambition === 'pass'} onClick={() => setAmbition('pass')}>A pass</button>
          <button aria-pressed={ambition === 'gradeA'} onClick={() => setAmbition('gradeA')}>Grade A</button>
        </div>
      </div>
      <p className="small muted">About {Math.round((days * minutes * finalWeeks) / 60)} hours of study in {finalWeeks || '…'} weeks.</p>
      <div className="row"><button className="btn" onClick={finish} disabled={mode === 'date' && !date}>See my results</button></div>
    </div>
  );
}

const clamp = (v: number) => Math.max(140, Math.min(230, Math.round(v)));

export function computeResult(draft: Draft, constraints: PlacementResult['constraints'], ambition: PlacementResult['ambition']): PlacementResult {
  const use = estimate(draft.use?.responses ?? []);
  const prior = { mean: use.theta, sd: 15 };

  const readingResp: Response[] = READING.questions.map((q) => ({ b: q.b, correct: draft.reading?.answers[q.id] === q.answer }));
  const reading = estimate(readingResp, prior);

  const l = draft.listening;
  const listeningResp: Response[] = [
    ...LISTENING.extract1.questions.map((q) => ({ b: q.b, correct: l?.answers[q.id] === q.answer })),
    ...LISTENING.extract2.gaps.map((g) => ({ b: g.b, correct: !!l?.gaps[g.id] && isAccepted(l.gaps[g.id], g.accepted) })),
  ];
  const listening = estimate(listeningResp, prior);

  const w = draft.writing;
  const wScores = w?.feedback
    ? [w.feedback.content.score, w.feedback.communicativeAchievement.score, w.feedback.organisation.score, w.feedback.language.score]
    : w?.selfScores;
  const writing: PaperEstimate = wScores
    ? { score: clamp(writingToScale(wScores.reduce((a, b) => a + b, 0))), range: w?.feedback ? 8 : 12, source: w?.feedback ? 'claude' : 'self' }
    : { score: clamp(use.theta - 5), range: 20, source: 'skipped' };

  const sp = draft.speaking;
  const sScores = sp?.feedback
    ? [sp.feedback.grammaticalResource.score, sp.feedback.lexicalResource.score, sp.feedback.discourseManagement.score]
    : sp?.selfScores;
  const others = [use.theta, reading.theta, listening.theta, writing.score];
  const speaking: PaperEstimate = sScores
    ? { score: clamp(speakingToScale(sScores.reduce((a, b) => a + b, 0) / sScores.length)), range: sp?.feedback ? 10 : 14, source: sp?.feedback ? 'claude' : 'self' }
    : { score: clamp(others.reduce((a, b) => a + b, 0) / others.length), range: 20, source: 'skipped' };

  const scores: Record<PaperId, PaperEstimate> = {
    use: { score: clamp(use.theta), range: Math.round(use.sd), source: 'adaptive' },
    reading: { score: clamp(reading.theta), range: Math.round(reading.sd), source: 'adaptive' },
    listening: { score: clamp(listening.theta), range: Math.round(listening.sd), source: 'adaptive' },
    writing,
    speaking,
  };
  return {
    completedAt: new Date().toISOString(),
    scores,
    writing: w ? { text: w.text, feedback: w.feedback, selfScores: w.selfScores } : undefined,
    speaking: sp && !sp.skipped ? { transcript: sp.transcript, feedback: sp.feedback, selfScores: sp.selfScores } : undefined,
    constraints,
    ambition,
  };
}
