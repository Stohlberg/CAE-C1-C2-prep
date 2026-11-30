import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, todayISO, type StudyCard } from '../lib/db';
import { addOwnCard, creditToday, ensureSeedCards, reviewQueue } from '../lib/progress';
import { previewIntervals, Rating, review, State, type Grade } from '../lib/srs';
import { isAccepted } from '../lib/adaptive';

const RATINGS: { g: Grade; label: string; key: string }[] = [
  { g: Rating.Again as Grade, label: 'Again', key: '1' },
  { g: Rating.Hard as Grade, label: 'Hard', key: '2' },
  { g: Rating.Good as Grade, label: 'Good', key: '3' },
  { g: Rating.Easy as Grade, label: 'Easy', key: '4' },
];

export default function Cards() {
  const [ready, setReady] = useState(false);
  const [queue, setQueue] = useState<StudyCard[] | null>(null);
  const [info, setInfo] = useState({ dueCount: 0, newLeft: 0, reviewedToday: 0 });
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const q = await reviewQueue();
    setQueue(q.queue);
    setInfo({ dueCount: q.dueCount, newLeft: q.newLeft, reviewedToday: q.reviewedToday });
    if (q.queue.length === 0 && q.reviewedToday > 0) await creditToday('cards');
  }, []);

  useEffect(() => {
    ensureSeedCards().then(() => setReady(true)).then(load);
  }, [load]);

  const counts = useLiveQuery(async () => {
    const all = await db.cards.toArray();
    return {
      total: all.length,
      learning: all.filter((c) => c.fsrs.state !== State.New).length,
      mistakes: all.filter((c) => c.source === 'mistake').length,
      own: all.filter((c) => c.source === 'own').length,
    };
  }, []);

  if (!ready || !queue) return null;
  const current = queue[0];

  const rate = async (card: StudyCard, g: Grade) => {
    const wasNew = card.fsrs.state === State.New;
    const next = review(card.fsrs, g);
    const today = todayISO();
    await db.cards.put({ ...card, fsrs: next, due: next.due.getTime(), introduced: card.introduced ?? today });
    await db.reviews.add({ cardId: card.id, at: new Date().toISOString(), date: today, rating: g, wasNew });
    // "Again" brings the card back later in this session.
    const rest = queue.slice(1);
    if (g === Rating.Again) rest.splice(Math.min(rest.length, 3), 0, { ...card, fsrs: next, due: next.due.getTime(), introduced: card.introduced ?? today });
    setQueue(rest);
    setInfo((i) => ({ ...i, reviewedToday: i.reviewedToday + 1 }));
    if (rest.length === 0) await creditToday('cards');
  };

  return (
    <div className="stack" style={{ maxWidth: 720, margin: '0 auto', gap: 22 }}>
      <div className="stack-sm">
        <span className="label">Review cards</span>
        <h1>{current ? `${queue.length} card${queue.length === 1 ? '' : 's'} to review` : 'All done for today'}</h1>
        <p className="muted small">
          Type the missing word before you look. Each card comes back just before you’re likely to forget it. Up to 15 new cards a day; your own mistakes come first.
        </p>
      </div>

      {current ? (
        <ReviewCard key={`${current.id}:${queue.length}`} card={current} onRate={(g) => rate(current, g)} />
      ) : (
        <div className="card tint">
          <p>
            You’ve reviewed {info.reviewedToday} card{info.reviewedToday === 1 ? '' : 's'} today.
            {info.newLeft === 0 ? ' You’ve also reached today’s limit for new cards, which keeps tomorrow’s reviews manageable.' : ''}
          </p>
          <div className="row"><a className="btn" href="#practice">Practise Use of English</a><a className="btn soft" href="#today">Back to today</a></div>
        </div>
      )}

      <div className="row">
        {counts && <span className="pill">{counts.total} cards · {counts.learning} in rotation</span>}
        {counts && counts.mistakes > 0 && <span className="pill focus">{counts.mistakes} from your mistakes</span>}
        {counts && counts.own > 0 && <span className="pill teal">{counts.own} of your own</span>}
      </div>

      {adding ? <AddCard onDone={() => { setAdding(false); load(); }} /> : <div className="row"><button className="btn soft" onClick={() => setAdding(true)}>Add your own card</button></div>}
    </div>
  );
}

function ReviewCard({ card, onRate }: { card: StudyCard; onRate: (g: Grade) => void }) {
  const [answer, setAnswer] = useState('');
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const correct = shown && isAccepted(answer, card.answers);
  const intervals = previewIntervals(card.fsrs);
  const [before, after] = card.front.split('___');
  const lines = before.split('\n');

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      const r = RATINGS.find((x) => x.key === e.key);
      if (r) onRate(r.g);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [shown, onRate]);

  return (
    <div className="card stack" style={{ alignItems: 'stretch' }}>
      <div className="row between">
        <span className="pill teal">{card.tag}</span>
        {card.fsrs.state === State.New ? <span className="pill">new</span> : <span className="pill">review</span>}
      </div>
      <div className="paper" style={{ fontSize: '1.15rem' }}>
        {lines.slice(0, -1).map((l, i) => <p key={i} className={i === 1 ? 'kw' : ''}>{l}</p>)}
        <p>
          {lines[lines.length - 1]}
          <input
            ref={input}
            id="card-answer"
            className="gap-input"
            style={{ width: 'min(240px, 100%)' }}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={answer}
            disabled={shown}
            aria-label="Your answer"
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setShown(true)}
          />
          {after}
        </p>
      </div>
      {!shown ? (
        <div className="row"><button className="btn" onClick={() => setShown(true)}>{answer.trim() ? 'Check' : 'Show answer'}</button></div>
      ) : (
        <>
          <div className={`fb ${correct ? 'ok' : answer.trim() ? 'bad' : 'plain'}`}>
            <b>{card.answers.join(' / ')}{!correct && answer.trim() ? `  (you: ${answer})` : ''}</b>
            {card.note}
          </div>
          <div className="rate-row" role="group" aria-label="How well did you know it?">
            {RATINGS.map((r) => (
              <button key={r.g} className={`btn ${(!correct && r.g === Rating.Again) || (correct && r.g === Rating.Good) ? '' : 'soft'}`} onClick={() => onRate(r.g)}>
                {r.label}<small>{intervals[r.g]}</small>
              </button>
            ))}
          </div>
          <p className="small muted">Keys 1–4 also work. {correct ? 'Got it? Choose Good, or Easy if it was effortless.' : 'Missed it? Choose Again so it comes back soon.'}</p>
        </>
      )}
    </div>
  );
}

function AddCard({ onDone }: { onDone: () => void }) {
  const [front, setFront] = useState('');
  const [answers, setAnswers] = useState('');
  const [note, setNote] = useState('');
  const valid = front.split('___').length === 2 && answers.trim();
  return (
    <div className="card stack">
      <h2>Add your own card</h2>
      <p className="small muted">Save a phrase you met in your reading. Write the sentence with ___ where the word to remember goes.</p>
      <label className="field"><span>Sentence</span><input id="own-front" className="input" placeholder="The proposal met with ___ opposition." value={front} onChange={(e) => setFront(e.target.value)} /></label>
      <label className="field"><span>Answer (separate alternatives with commas)</span><input id="own-answers" className="input" placeholder="fierce, stiff" value={answers} onChange={(e) => setAnswers(e.target.value)} /></label>
      <label className="field"><span>Note (optional)</span><input id="own-note" className="input" placeholder="strong collocation with opposition" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {front && front.split('___').length !== 2 && <p className="small" style={{ color: 'var(--rose)' }}>Use ___ exactly once.</p>}
      <div className="row">
        <button className="btn" disabled={!valid} onClick={async () => { await addOwnCard(front.trim(), answers.split(',').map((a) => a.trim()).filter(Boolean), note.trim()); onDone(); }}>Save card</button>
        <button className="btn ghost" onClick={onDone}>Cancel</button>
      </div>
    </div>
  );
}
