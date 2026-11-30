# Proficio

A 12-week coach for fluent, non-native speakers preparing for **C1 Advanced** or **C2 Proficiency**.

It starts with a placement test, recommends which exam to sit, works out the study hours you need,
and turns them into a daily session built on spaced retrieval, deliberate practice and graded feedback.

## What's in this version (stage 1)

- **Placement test (≈70 min)**: adaptive Use of English (Parts 1–4), Reading (Part 5 style),
  Listening (multiple choice and sentence completion, heard twice), one essay and a recorded long turn.
  Answers are saved as you go, so the test can be split across days.
- **Scoring on the Cambridge English Scale** per paper, with an uncertainty range.
- **C1 or C2 recommendation**, target choice (pass or grade A) and a **pace calculator**. If your time
  doesn't cover the hours needed, it offers more minutes, seven days, a later date or a lower target.
- **Today screen**: countdown, scores against target, phase (Foundation → Build → Exam practice), and
  a daily session weighted towards your largest gap. Blocks can be ticked off to track hours.
- **Grading with Claude** (your own API key): essays on the four Cambridge writing subscales, spoken
  answers on grammar, vocabulary and discourse. The grading instructions are calibrated against
  official examiner-marked C1 scripts. Without a key you mark yourself against the same criteria.
- **Listening voices**: natural voices (OpenAI, your key, cached on the device) or free device voices
  (Samsung TTS, Google TTS, system voices), with a voice picker per speaker.
- Installable as an app (PWA), works offline after the first visit, data stays in your browser.

Coming next: in-app practice for Use of English, Reading and spaced-repetition cards; Writing practice
with rewrites; Listening and Speaking practice; full mock exams; importing your own books and audio.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for scoring, adaptive estimate and planner
npm run build    # production build in dist/
```

## Publish on GitHub Pages

The workflow in `.github/workflows/deploy.yml` tests and builds every push, and deploys `main` to
GitHub Pages. One-time setup: in the repository go to **Settings → Pages → Build and deployment →
Source** and choose **GitHub Actions**. The app is then at
`https://<your-user>.github.io/<repo-name>/`.

## Privacy and content

- API keys are stored only in your browser and sent only to Anthropic (grading) and OpenAI (voices,
  transcription).
- All placement and seed content in `src/data` is original, written in the official task formats.
- Copyrighted books are never committed: `.gitignore` excludes PDFs and the `books/` folder. Book
  material is for personal use and is imported on your own device.

The app's name is set in one place: `src/config.ts`.
