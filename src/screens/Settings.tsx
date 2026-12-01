import { useEffect, useRef, useState } from 'react';
import { saveSettings, useSettings } from '../lib/store';
import { exportData, importData, resetAll, type ClaudeModel } from '../lib/db';
import { loadDeviceVoices, playScript, type DeviceVoice } from '../lib/tts';
import { isNative } from '../lib/platform';
import { browserSttAvailable } from '../lib/recorder';
import { APP_NAME } from '../config';

const MODELS: { id: ClaudeModel; label: string; note: string }[] = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5', note: 'Most accurate grading' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'About half the cost' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'Cheapest, least precise' },
];

const SAMPLE = [
  { voice: 'female' as const, text: 'Have you decided which course you’re going to take?' },
  { voice: 'male' as const, text: 'Not yet. I’m torn between the evening class and the online one.' },
];

export default function SettingsScreen() {
  const s = useSettings();
  const [claudeKey, setClaudeKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [voices, setVoices] = useState<DeviceVoice[]>([]);
  const [playing, setPlaying] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (s) {
      setClaudeKey(s.claudeKey);
      setOpenaiKey(s.openaiKey);
    }
  }, [s?.claudeKey, s?.openaiKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    loadDeviceVoices().then(setVoices).catch(() => setVoices([]));
  }, []);

  if (!s) return null;

  const test = async () => {
    setStatus(null);
    await saveSettings({ claudeKey: claudeKey.trim() });
    try {
      setStatus({ kind: 'ok', text: await (await import('../lib/claude')).testClaudeKey(claudeKey.trim(), s.claudeModel) });
    } catch (e) {
      setStatus({ kind: 'err', text: (e as Error).message });
    }
  };

  const sample = async () => {
    if (playing) {
      abort.current?.abort();
      return;
    }
    abort.current = new AbortController();
    setPlaying(true);
    setStatus(null);
    try {
      await playScript(SAMPLE, { engine: s.voiceEngine, openaiKey: s.openaiKey, device: { female: s.deviceVoiceFemale, male: s.deviceVoiceMale }, signal: abort.current.signal });
    } catch (e) {
      setStatus({ kind: 'err', text: (e as Error).message });
    } finally {
      setPlaying(false);
    }
  };

  const doExport = async () => {
    const blob = new Blob([await exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${APP_NAME.toLowerCase()}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      await importData(await f.text());
      setStatus({ kind: 'ok', text: 'Backup restored.' });
    } catch (e) {
      setStatus({ kind: 'err', text: (e as Error).message });
    }
  };

  const neural = s.voiceEngine === 'neural';

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <h1>Settings</h1>
      <p className="muted">Everything here is saved only in this browser. Your keys go straight from this device to Claude and OpenAI.</p>
      {status && <div className={status.kind === 'ok' ? 'fb ok' : 'error'} role="status">{status.text}</div>}

      <section className="card">
        <h2>Grading (Claude)</h2>
        <label className="field">
          <span>Claude API key</span>
          <input id="claude-key" className="input" type="password" autoComplete="off" placeholder="sk-ant-…" value={claudeKey} onChange={(e) => setClaudeKey(e.target.value)} onBlur={() => saveSettings({ claudeKey: claudeKey.trim() })} />
          <small className="muted">Create one at console.anthropic.com → API keys. Grading an essay costs a few cents.</small>
        </label>
        <div className="opt-row">
          <span>Model</span>
          <div className="seg" role="group" aria-label="Grading model">
            {MODELS.map((m) => (
              <button key={m.id} aria-pressed={s.claudeModel === m.id} onClick={() => saveSettings({ claudeModel: m.id })} title={m.note}>{m.label}</button>
            ))}
          </div>
        </div>
        <p className="small muted">{MODELS.find((m) => m.id === s.claudeModel)?.note}.</p>
        <div className="row"><button className="btn soft" onClick={test} disabled={!claudeKey.trim()}>Test key</button></div>
      </section>

      <section className="card">
        <h2>Listening voices</h2>
        <div className="opt-row">
          <span>Voices</span>
          <div className="seg" role="group" aria-label="Voice engine">
            <button aria-pressed={neural} onClick={() => saveSettings({ voiceEngine: 'neural' })}>Natural (OpenAI)</button>
            <button aria-pressed={!neural} onClick={() => saveSettings({ voiceEngine: 'browser' })}>Device voices (free)</button>
          </div>
        </div>
        {neural ? (
          <label className="field">
            <span>OpenAI API key</span>
            <input id="openai-key" className="input" type="password" autoComplete="off" placeholder="sk-…" value={openaiKey} onChange={(e) => setOpenaiKey(e.target.value)} onBlur={() => saveSettings({ openaiKey: openaiKey.trim() })} />
            <small className="muted">Each recording is generated once and then stored on this device. Without a key, the app uses device voices.</small>
          </label>
        ) : (
          <div className="stack-sm">
            <p className="small muted">
              Uses your device’s own voice engine. On a Samsung phone that’s Samsung TTS or Google TTS, whichever is set under Settings → General management → Text-to-speech.
              Phones often offer only one or two English voices; if both speakers get the same one, the app separates them by pitch.
            </p>
            {voices.length === 0 ? (
              <div className="notice">No English voices found on this device yet. Install an English voice pack in your phone’s text-to-speech settings.</div>
            ) : (
              <div className="grid-2">
                {(['Female', 'Male'] as const).map((k) => {
                  const key = k === 'Female' ? 'deviceVoiceFemale' : 'deviceVoiceMale';
                  return (
                    <label className="field" key={k}>
                      <span>{k} speaker</span>
                      <select id={`voice-${k}`} className="input" value={s[key]} onChange={(e) => saveSettings({ [key]: e.target.value })}>
                        <option value="">Automatic</option>
                        {voices.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.lang})</option>)}
                      </select>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <div className="row"><button className="btn soft" onClick={sample}>{playing ? 'Stop' : 'Play a sample dialogue'}</button></div>
      </section>

      <section className="card">
        <h2>Speech to text (Speaking)</h2>
        <div className="opt-row">
          <span>Transcription</span>
          <div className="seg" role="group" aria-label="Transcription engine">
            <button aria-pressed={s.sttEngine === 'browser'} onClick={() => saveSettings({ sttEngine: 'browser' })}>{isNative ? 'Phone (free)' : 'Browser (free)'}</button>
            <button aria-pressed={s.sttEngine === 'openai'} onClick={() => saveSettings({ sttEngine: 'openai' })}>OpenAI</button>
          </div>
        </div>
        <p className="small muted">
          {s.sttEngine === 'browser'
            ? isNative
              ? 'Uses your phone’s own speech recognition (Google or Samsung). It needs the microphone permission the first time.'
              : browserSttAvailable()
              ? 'Live transcription by your browser. Works best in Chrome, Edge and Samsung Internet.'
              : 'This browser can’t transcribe speech. Use Chrome or Samsung Internet, or switch to OpenAI.'
            : s.openaiKey
              ? 'More accurate with accents and fast speech. Uses your OpenAI key.'
              : 'Add an OpenAI key above (choose Natural voices to see the field) to use this.'}
        </p>
      </section>

      <section className="card">
        <h2>Your data</h2>
        <p className="small muted">Your progress lives in this browser. Export a backup to move it to another device; keys are not included.</p>
        <div className="row">
          <button className="btn soft" onClick={doExport}>Export backup</button>
          <label className="btn soft" style={{ cursor: 'pointer' }}>
            Import backup
            <input id="import-file" type="file" accept="application/json,.json" hidden onChange={(e) => doImport(e.target.files?.[0])} />
          </label>
        </div>
        {!confirmReset ? (
          <div className="row"><button className="btn ghost" onClick={() => setConfirmReset(true)}>Reset all progress…</button></div>
        ) : (
          <div className="fb bad">
            <b>Delete your placement results, plan and history?</b>
            Your keys and settings stay. This can’t be undone unless you have a backup.
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn danger" onClick={async () => { await resetAll(); setConfirmReset(false); location.hash = 'welcome'; }}>Delete everything</button>
              <button className="btn ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
