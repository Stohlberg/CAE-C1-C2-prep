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

### Stage 2

- **Practice** for Reading and Use of English in the exam formats: Part 1 multiple-choice cloze, Part 2
  open cloze, Part 3 word formation, Part 4 key word transformations, Part 5 long-text multiple choice and
  multiple matching, at C1 and C2. Every answer is explained; Part 1 also explains why the other options
  are wrong; reading answers highlight the evidence in the text.
- **New sets with Claude**: generated on varied topics and checked against the exam format (gap count,
  four options, KWT word limits and key word, quoted evidence) before you see them.
- **“Is my answer also correct?”**: Claude checks an answer that isn't in the key, examiner-style.
- **Review cards** with the FSRS spaced-repetition scheduler: a starter deck of C1/C2 collocations,
  prepositions, phrasal verbs, word formation and grammar patterns, plus a card for every mistake and
  your own cards. Up to 15 new cards a day.
- Finished practice and card reviews tick off the matching blocks on the Today screen.
- Bottom tab bar on phones.

Coming next: Writing practice with feedback and rewrites; Listening and Speaking practice; full mock
exams; importing your own books and audio.

## Android app

The same app is packaged for Android with [Capacitor](https://capacitorjs.com) (`android/`). In the app,
Listening's free voices use the phone's own text-to-speech engine (Samsung or Google TTS) and Speaking
uses the phone's speech recognition; the Android back button moves back through the screens.

The workflow in `.github/workflows/android.yml` builds an APK on every push and publishes it as a
GitHub release (see the repository's **Releases** page). Open the release on your phone, download the
APK and install it.

**Signing.** Releases are signed with a private key kept in GitHub Actions secrets, never in the
repository: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and
`ANDROID_KEY_PASSWORD` (Settings → Secrets and variables → Actions). Without them the workflow
publishes test builds signed with a temporary key, which don't install over each other.

Local build (needs the Android SDK and JDK 21): `npm run build:android`, then
`cd android && ./gradlew assembleDebug`.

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
