import { APP_NAME, APP_TAGLINE } from '../config';
import { useSettings } from '../lib/store';

export default function Welcome() {
  const settings = useSettings();
  const hasClaude = !!settings?.claudeKey;
  return (
    <div className="stack" style={{ gap: 28 }}>
      <section className="stack" style={{ maxWidth: 720 }}>
        <span className="label">{APP_TAGLINE}</span>
        <h1>Find your level, then follow a plan that gets you there in 12 weeks.</h1>
        <p className="muted" style={{ fontSize: '1.08rem' }}>
          {APP_NAME} starts with a 70-minute placement test across all five papers. From your results it recommends C1 Advanced or C2
          Proficiency, works out how much study you need, and turns that into a daily session.
        </p>
      </section>

      <section className="grid-3">
        <div className="card">
          <h3>1 · Placement test</h3>
          <p className="small muted">Use of English that adapts to your answers, then short Reading and Listening sections, one essay and a recorded talk. You can stop and come back later.</p>
        </div>
        <div className="card">
          <h3>2 · Your pace</h3>
          <p className="small muted">The gap between your scores and your target becomes study hours. If they don’t fit your week, you choose: more time a day, a later exam or a different target.</p>
        </div>
        <div className="card">
          <h3>3 · Daily sessions</h3>
          <p className="small muted">Every day starts with spaced review, spends most time on your weakest paper, and alternates Writing and Speaking with feedback.</p>
        </div>
      </section>

      {!hasClaude && (
        <div className="notice">
          <b>Before you start:</b> add your Claude API key in <a href="#settings">Settings</a> so your essay and spoken answer can be graded. Without it you’ll mark
          them yourself against the official criteria, and your Writing and Speaking estimates will be less precise.
        </div>
      )}

      <div className="row">
        <a className="btn" href="#placement">Start the placement test</a>
        <a className="btn soft" href="#settings">Settings</a>
      </div>
    </div>
  );
}
