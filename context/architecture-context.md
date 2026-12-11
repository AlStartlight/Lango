# Architecture Context

## Stack

| Layer              | Technology              | Role                                                                     |
| ------------------ | ----------------------- | ------------------------------------------------------------------------ |
| Framework          | Next.js 16 + TypeScript | Full-stack app with server/client boundaries                             |
| UI                 | Tailwind + shadcn/ui    | Component composition and styling                                        |
| Auth               | Custom email/password  | bcrypt + DB-backed sessions; route guards and role differentiation (learner/tutor) |
| Database           | Prisma + PostgreSQL      | Relational metadata: profiles, multilingual curriculum, progress, lesson plans, bookings |
| Real-time          | Liveblocks              | Live session shared text pad, presence, and co-pilot sidebar state       |
| Background tasks   | Trigger.dev             | Durable AI lesson generation, exercise evaluation, and progress reports  |
| Artifact storage   | Vercel Blob             | Generated lesson plan Markdown and progress report Markdown              |
| Media sessions     | Daily.co (or equivalent)| Video/audio for live tutor sessions (embedded iframe; not self-hosted)   |
| Search / filtering | Prisma full-text search | Tutor browse with language, rating, and availability filters             |

## System Boundaries

- `app/api` — Authenticated request handlers: input validation, ownership checks, task triggering, booking management, and persistence.
- `trigger` — Long-running background jobs: AI lesson plan generation, free-text exercise evaluation, and progress report generation.
- `lib` — Shared infrastructure: Prisma client, session/auth helpers, locale registry, content repository, access control utilities, and type-safe wrappers.
- `content` — Authoring source of truth for curriculum units (validated Zod JSON). Imported idempotently into PostgreSQL; never imported into the client bundle.
- `components` — UI composition: lesson plan editor, exercise widgets, tutor cards, session room, and progress dashboard.
- `prisma` — Database schema and generated client output.
- `data` — Legacy local directory. Not used for new artifacts.

## Storage Model

- **Database (PostgreSQL via Prisma)**: all metadata — learner profiles, tutor profiles, multilingual curriculum (curricula → levels → units → lessons → passages → questions), exercise records, booking records, session metadata, and progress snapshots.
- **Vercel Blob**: generated artifacts — lesson plan Markdown at `lessons/{learnerId}/{planId}.md` and progress reports at `reports/{learnerId}/{reportId}.md`.
- The blob URL is stored in the database (`filePath`) as the canonical reference to the generated artifact.
- Exercise history and scores are stored as structured rows in PostgreSQL, not as blobs.
- The leaderboard reads `User` ordered by `role`, `xpPoints DESC`, `createdAt ASC`; the `User_role_xpPoints_createdAt_idx` index backs that scan, and `getLearnerLeague` caches the global top-10 for 60 seconds per server instance. The viewer's own row is always resolved exactly.

## Auth and Role Model

- Every user has a Lango account (`User`) with a bcrypt password hash and a role: `learner` or `tutor`.
- Sessions are server-side rows referenced by an httpOnly `lango_session` cookie; `getSessionUser` is the authoritative guard.
- Session, email-verification, and password-reset tokens are stored only as SHA-256 hashes. `AUTH_TOKEN_PEPPER` is the preferred pepper; when it is missing or too short in a deployment, a stable fallback is derived from the secret `DATABASE_URL` and a server warning is logged. Registration persists the user, profile rows, and session in one transaction, and login returns a typed 503 if a session cannot be created.
- Learners own lesson plans, exercise history, bookings, and reports.
- Tutors own availability slots and session records.
- Only the owning learner can mutate their own plan or trigger AI generation.
- Tutor profiles are publicly readable; personal data is protected.
- Liveblocks room tokens for session rooms are issued only after verifying booking membership.

## Starter Lesson Templates

- Prebuilt lesson templates are static structured JSON snapshots stored in the codebase under `data/templates/`.
- Templates are loaded into the active lesson plan when a user imports one.
- Import can occur on plan creation or from within the lesson editor at any time.
- Template data follows the same unit/exercise schema as user-created and AI-generated plans.
- Templates do not require a separate database record; they are resolved by template ID at import time.

## AI Generation Model

### Lesson Plan Generation

- Input: user goal prompt, target language, current proficiency level, and weekly availability.
- Execution: durable background task via Trigger.dev.
- Output: structured multi-week plan (milestones, vocabulary targets, grammar topics, daily exercises) saved to Vercel Blob as Markdown and referenced in the database.

### Exercise Evaluation

- Input: exercise definition, learner's free-text answer, and language context.
- Execution: durable background task via Trigger.dev (queued per submission).
- Output: score (0–100), correct answer, and natural language explanation stored in the exercise result row.

### Progress Report Generation

- Input: learner's exercise history, session summaries, and streak data.
- Execution: durable background task via Trigger.dev.
- Output: Markdown narrative progress report saved to Vercel Blob and linked in the database.

### AI Tutor (Conversational)

- Input: conversation history, learner profile context, and active lesson unit.
- Execution: streaming server-sent events from the API route (short, interactive turns — not a background task).
- Output: streamed text displayed in the chat UI.

## Language Axes and Curriculum Platform

Lango separates two independent language preferences:

1. **UI locale** (`uiLocale`) — language of menus, buttons, and messages. It is the `[lang]` route segment (`en`, `id`, `jp`, …) and the request authority. It never implies what the learner studies.
2. **Content language** (`targetLanguage` / `activeLanguageCode`) — canonical language code (`en`, `id`, `ja`, …) of the curriculum. It is stored on the account and never changes the URL by itself.

Rules:

- Route `jp` is an alias for content code `ja`; `ja` must never appear as a public route segment, and `jp` must never appear in API/DB content fields.
- 13 canonical content languages: `en, es, id, ja, zh, hi, de, ar, fr, pt, it, nl, ko`. Twelve have UI locales; `zh` is content-first (Mandarin/HSK) and reuses the active UI locale until its UI translation ships. One registry (`app/lib/i18n/locales.ts`) drives UI, content, TTS, and API metadata.
- Browser TTS never picks a voice from another language. `app/lib/speech/voice-catalog.ts` resolves the installed `SpeechSynthesisVoice` by the content language first, then by the learner's female/male preference (persisted per language in `lango:speech:gender:<lang>`); a missing target-language voice returns `no-voice` instead of reading with the default English voice.
- UI fallback is allowed (`en`); content fallback across languages is forbidden. A language without published curriculum renders an honest empty state.
- Curriculum content is stored in PostgreSQL and addressed by stable IDs (`ja-jlpt-n5-u01-l03-q0042`) with immutable `contentVersion`; JSON files under `content/curricula/**` are the authoring/import source.
- Question `answerKey` is server-only and must never appear in learner DTOs before submission.
- `LessonProgress` / `ExerciseAttempt` carry denormalized `languageCode` so per-language dashboards are index-friendly.


## Story-First Curriculum (PRD v1.0 execution)

The story layer is an additive extension of FS-09, not a second content platform.

- **Authoring source:** `content/stories/{lang}/world.json` (story bible, characters, lexicon, culture notes, 10 arc seeds) and `kit.json` (80 sentence frames, lexicon, grammar, question phrases). `scripts/story/master-frames.ts` defines the shared 80-frame contract; every language kit covers every frame.
- **Generated library:** `content/stories/{lang}/library/{worldId}-{tier}.json`, five files per language. Each level is 2 arcs × 20 episodes × 10 scenes = 400 scenes; each scene has 6–12 lines, 3–6 exercises, one cliffhanger and exactly four supporting materials (vocabulary, grammar, culture, review). One episode/story therefore contains 10 scenes × (1 + 4) = **50 learning objects**, inside the 20–100 target.
- **Counts:** 13 languages × 5 levels × 400 scenes = **26,000 scenes**; 26,000 × 4 = **104,000 supporting materials**; **130,000 learning objects**; 2,600 episodes/stories.
- **Future tiers:** Japanese `ja` maps N5–N1 to T1–T5; Mandarin `zh` maps HSK 1–2, 3, 4, 5, 6 to T1–T5; the other 11 languages map CEFR A1–C1.
- **Runtime content:** the reader serves the immutable generated library files through `app/lib/story/content.ts` (server-only, lazy per-language cache). This keeps scene payloads small and avoids loading 130k DB rows on the request path. The same scenes can be bulk-imported into the FS-09 tables with `content:stories:import` for DB-backed deployments.
- **Deployment packaging:** the raw libraries are ~649 MB and stay gitignored. `npm run content:stories:pack` produces committed Brotli files under `content/stories/compiled/` (~14 MB total for all 13 languages); regenerate them with `content:stories:generate` + `content:stories:pack` whenever the authoring source changes. `next.config.ts` traces those files only into the routes that can render story content. `app/lib/story/content.ts` prefers the packed files and falls back to raw JSON for local development.
- **Persisted state:** `StorySceneProgress` (resume, completion, minutes), `StoryProgress` (current scene, choices, affinity), `StoryPassportStamp`, `StoryFlag`, `StoryReview`, `StoryRevision`, plus the existing `LessonProgress`, `ExerciseAttempt`, `XpEvent`, `DailyActivity`, `UserLanguageStats`, and `LanguageDailyActivity`. Attempts are idempotent by `clientEventId`; scene completion awards XP once per scene.
- **APIs:** `GET /api/v1/stories`, `/stories/:worldId`, `/stories/:worldId/arcs/:arcId`, `/episodes/:episodeId`, `/scenes/:sceneId`, `/materials/:materialId`, `/passport`, `/characters`, `/stories/:worldId/recap`; `POST /api/v1/story-progress`, `/story-choices`, `/story-attempts`, `/scenes/:sceneId/flag`, `/review`, `/review/rate`, `/review/complete`.
- **Level & language rails:** `?tier=T1..T5` and `?language=<code>` are read-only selectors for story screens. They never persist to `User` and never change the `[lang]` UI locale.
- **Derived reports:** chapter reports (`/results`, `/results/:episodeId`) are computed on read from `StorySceneProgress`, `ExerciseAttempt`, and `XpEvent`; no report table is added.
- **Episode journey:** episode unlocks are derived on read from `StorySceneProgress` by `app/lib/story/journey.ts` (first episode per level open; next episode opens at 80% of the previous episode's scenes). No unlock table or column is added; the reader redirects locked episodes to `/[lang]/reader?locked=<episodeId>` and the completion response (`POST /api/v1/story-progress`) carries the episode snapshot (`complete`, `remaining`, `nextEpisodeUnlocked`). Attempts are attributed to an episode only when their `exerciseId` is one of that episode's scene exercises (story episode IDs share the curriculum lesson ID namespace).
- **Word Vault SRS:** vocabulary cards reuse `SpacedReviewItem` (`moduleId='story'`, `sourceType='story_word'`, `conceptKey='story:word:<lang>:<sceneId>:<term>'`). `POST /api/v1/review/rate` applies SM-2 updates; `POST /api/v1/review/complete` awards the daily vault bonus. No new tables.
- **Answer-key boundary:** the scene/material DTOs never include `answerKey` or `explanation`; grading happens in `POST /api/v1/story-attempts` (file-backed, works for all languages) or the existing `/api/v1/attempts` for imported curriculum rows.
- **Romanization:** 100% of `ja`/`zh` lines carry romaji/pinyin in the generated library; `ja` lines carry kana readings. The reader defaults romanization on for `ja`/`zh`, supports furigana for `ja`, and persists toggles locally.
- **Quality gate:** the generated library is schema-validated by `content:stories:validate` (0 errors, 0 warnings). Human native/culture/pedagogy review remains the publication gate; `StoryReview` rows are seeded as `pending` and the UI/report expose that backlog.

## Cambridge Pathway for Story Practice

`/practice` exposes a Cambridge-aligned pathway on top of the existing story library. It adds a framework and selector layer, not a second content platform.

- **Content source:** `content/curricula/cambridge/pathway.json` defines five stages — Cambridge Primary (T1/A1), Lower Secondary (T2/A2), Upper Secondary/IGCSE Core (T3/B1), IGCSE Extended (T4/B2), and AS & A Level (T5/C1) — with per-stage reading/vocabulary/grammar/culture objectives, an assessment descriptor, a disclaimer, and a per-language pack (syllabus label, official flag, optional script note, and one focus sentence per tier). `npm run check:cambridge` validates the schema, 13-language coverage, tier coverage, required strands, and placeholder-free text.
- **Honesty:** ten languages map to real Cambridge International syllabi (`en, es, fr, de, it, pt, ar, zh, ja, hi`); `nl`, `ko`, and `id` are labelled **CEFR-aligned** because Cambridge publishes no syllabus for them. The pack's disclaimer states the pathway is a pedagogical alignment, not an official Cambridge qualification.
- **Runtime:** `app/lib/curriculum/cambridge.ts` is server-only and caches the pack on the global object (same pattern as the story library). Story content stays file-backed; no database rows or migrations are added.
- **Selectors:** `/practice?language=<code>&stage=<stage-id>` are read-only. They never persist to `User`/`UserLanguageProfile` and never change the `[lang]` UI locale (invariants 8–9). The default stage is derived from the learner's `curriculumLevel` by tier index (A1/N5/HSK1-2 → T1 … C1/N1/HSK6 → T5).
- **Question selection:** `getPracticeSet` filters the story library to the selected tier and takes at most one multiple-choice exercise per scene, so a practice set spans eight scenes instead of repeating one. Grading still goes through `POST /api/v1/story-attempts`, which is language-agnostic and keeps `answerKey` server-only.
- **Deployment:** `next.config.ts` traces `content/curricula/cambridge/pathway.json` into `/*/practice` only, next to the packed story libraries.
- **UI:** `CambridgePathwayPanel` (server component) renders the language rail, the five stage pills, the stage summary, the per-language focus, the syllabus line, the four objectives, the checkpoint, and the disclaimer. The quiz HUD shows the active stage (`B1 · Cambridge Upper Secondary`) as its difficulty label.

## Visa Kerja Interview Practice (PRD execution)

`/[lang]/visa-kerja` adds interview rehearsal on top of the expedition shell. It is feature-flagged by content availability, not by a second platform.

- **Content source:** `content/interview/questions.{en,id,ja}.json` (20 questions per language, canonical ids shared across languages) and `content/interview/tracks.json`; `manifest.json` records version, review state and per-language counts. Structural checks run in `npm run interview:validate` (unique ids, 6 tracks, 3 keywords, 2 follow-ups, 3 rubric points, 3 red flags, key phrases, cultural note, romanization for `ja`, placeholder scan).
- **Question contract:** prompt, translation, romanization, competencies, expected length, time limit, follow-ups, skeleton, model answer, key phrases, rubric points, red flags, cultural note, evaluator keywords. The public DTO strips the guideline; only the hub/report/guide server components read the full question.
- **Selection:** `drill` = 3 questions, `simulation` = 8 questions. The selected order is snapshotted into `InterviewSession.questionIds`; answers are only accepted in order. Rate limits are 20 drills and 5 simulations per user per 24h.
- **Evaluation v1:** `app/lib/interview/evaluate.ts` is deterministic and server-only. Five dimensions (content, structure, evidence, language/register, delivery) are scored 1–5 from keyword overlap, answer-structure markers per track, numeric evidence (including kanji numerals), register detection (です/ます, slang, first person), filler ratio and spoken-length proximity. Readiness = weighted mean ×20, clamped 20–100. The LLM evaluator in the PRD is not wired (no API key in this deployment); the JSON shape and the "pre-checks before LLM" boundary are already in place.
- **Persistence:** `InterviewSession` (language, track, mode, locale, questionIds snapshot, readiness, band, xpAwarded) and `InterviewTurn` (ordered transcript, duration, scores, readiness, feedback codes/metrics). Feedback is stored as codes so the UI localizes it; no free text is persisted.
- **XP and activity:** completion awards 20 XP (drill) or 80 XP (simulation) once per session via `XpEvent` idempotency (`visa-kerja:<sessionId>`), updates `DailyActivity`, `LanguageDailyActivity` and `UserLanguageStats` with the estimated spoken minutes, and calls `touchStreak`.
- **APIs:** `POST /api/v1/interview/sessions`, `POST /api/v1/interview/sessions/:id/answers`, `POST /api/v1/interview/sessions/:id/complete`. Session reads happen in server components through `app/lib/interview/repository.ts` and are scoped by `userId`.
- **Surfaces:** hub (`/visa-kerja`), guided model answers (`/visa-kerja/panduan`), session runner (`/visa-kerja/sesi/:id`), report (`/visa-kerja/laporan/:id`). The sidebar entry sits above Passport and is derived from the pathname in `ExpeditionShell`.
- **Voice:** question audio uses the shared `useSpeech` voice catalogue; dictation uses the browser `SpeechRecognition` API when available and falls back to typing. No audio is uploaded or stored in v1.
- **Honesty:** the report and hub label readiness as a practice signal, never a hiring prediction; content is labelled beta until native review.

## Jejak Kota Pilot (PRD execution)

`/[lang]/jejak` is the first **Jejak Kota** vertical slice: an original urban-legend case (`ja`, N5) built on the existing expedition shell. It deliberately adds **no tables or columns**; it reuses the generic progress surface so the pilot can ship before a content-platform migration.

- **Content source:** `content/jejak/types.ts` defines the case → chapter → scene → line/exercise/evidence contract; `content/jejak/ja.ts` contains the pilot case (`jejak-ja-komorebi-sanji`, "Tamu Jam Tiga") with 9 scenes / 27 exercises / 5 evidence cards. `content/jejak/index.ts` is the server-safe registry. Answer keys, ordering keys, key evidence and deduction answers stay server-only and are stripped from public DTOs.
- **Case-as-lesson persistence:** a case is stored as one `LessonProgress` row with `lessonId = case.id`, `languageCode`, `status`, `bestAccuracy`, `completedAt`, and `resumeState = { currentSceneId?, deduction?: { optionId, evidenceIds, timeline, correct, stars, submittedAt } }`. Scene completion stays in `StorySceneProgress` with `worldId = 'jejak:<language>'` and the real scene id. No `StoryProgress` row is created because that table has a foreign key to `StoryWorld`.
- **Attempts and XP:** answers are written to `ExerciseAttempt` with `lessonId = case.id` and `questionType` = the content exercise type. XP is awarded through `XpEvent` with idempotency keys `jejak-attempt:<clientAttemptId>`, `jejak-scene:<sceneId>`, `jejak-chapter:<chapterId>`, `jejak-case:<caseId>`, `jejak-deduction:<caseId>` and `jejak-quest:<date>:<key>`. Daily quest claims use the same `XpEvent` unique key, so a retry cannot double-claim.
- **Hearts and streak:** hearts reuse `UserStats.hearts` / `heartsUpdatedAt` (5 max, 1 per 30 minutes). Wrong answers consume a heart; at 0 hearts the case continues as **Calm Practice** without XP/league points. Scene completion still calls `touchStreak`; daily/language activity and `UserLanguageStats` are updated in the same transaction.
- **Unlocking:** chapter 1 is open; chapter N opens when every scene in chapter N-1 is complete. Inside a chapter, scene N opens when scene N-1 is complete. Both the page and the mutation endpoints enforce the lock, so the API cannot be used to skip ahead or farm later scenes.
- **Surfaces:** `/[lang]/jejak` (hub, daily quests, archive summary, availability), `/[lang]/jejak/[caseId]` (case map), `/[lang]/jejak/[caseId]/[sceneId]` (story/player), `/[lang]/jejak/[caseId]/bukti` (evidence board), `/[lang]/jejak/arsip` (seals/archive). The sidebar entry is derived from the pathname and sits after Adventure Map.
- **APIs:** `POST /api/v1/jejak/attempts`, `POST /api/v1/jejak/progress`, `POST /api/v1/jejak/deduction`, `POST /api/v1/jejak/quests/claim`. All are authenticated, Zod-validated, server-graded and transaction-scoped with a 15s timeout.
- **Rollout honesty:** only `ja` has a case; the hub lists the other 12 languages as `comingSoon`. The case is labelled **beta** and every surface carries the pending native/cultural/pedagogy review note. `npm run test:jejak` validates case structure, unique IDs, Japanese readings/romanization, answer keys, evidence references, and the deduction key.

## Ruang Bicara — DeepSeek Speaking Tutor (FS-10, cost-first)

`/[lang]/bicara` is a **text-first conversation surface with an optional voice layer**. The pipeline is deliberately three discrete, independently priced stages — there is no speech-to-speech call anywhere.

```text
learner transcript (browser STT / typed)  ──┐
                                             ├─→ DeepSeek chat (text in, text out) → SSE text
learner audio ─→ DeepSeek ASR (text out)  ──┘                                          │
                                                                                        ▼
                                                    browser `useSpeech` (text in → audio out, $0)
```

- **Cost policy (the point of this module):** TTS never sits inside an AI request. The server returns **text only**; the client converts text to voice with the existing `app/lib/use-speech.ts` + `app/lib/speech/voice-catalog.ts`. `SPEAKING_TTS_MODE=browser` is the default and costs nothing. `deepseek` enables the optional `/api/v1/speech/tts` proxy (6 languages, 1.500 chars/24h); `off` hides audio entirely. There is no `NEXT_PUBLIC_*` DeepSeek variable.
- **STT is optional too:** a turn accepts **either** `audio` (DeepSeek ASR) **or** `transcript` (browser SpeechRecognition or typed). Browser/typed text is free, so the cheapest session is text-in/text-out with zero ASR and zero TTS spend.
- **One chat call per turn:** `deepseek-flash`, `thinking: disabled`, a stable system prompt prefix (KV-cache friendly), and a capped history window (`SPEAKING_HISTORY_TURNS`, default 6 pairs). Coach runs in a separate compact JSON call and can be disabled with `SPEAKING_COACH_MODE=off`.
- **Modes are language-aware and culture-adaptive:** the catalogue is two layers — six shared modes (free chat, cafe, airport, homestay, shopping, work) available in every language, plus three local modes per language (Japanese konbini/izakaya/onsen, Indonesian warung/ojek/arisan, Arabic souq/majlis/qahwa, …) for **45 modes / 45 unique ids**. `content/speaking/culture.json` holds one profile per language (address form, service script, norms, safe small talk, topics to avoid) that the system prompt injects, so behaviour adapts to the culture instead of relying on 45 hand-written scripts. `GET /api/v1/speaking/scenarios?language=` returns shared + local for that language, `POST /sessions` rejects a mode that does not belong to the requested language, and `content/speaking/*.json` is validated by `npm run check:speaking`.
- **Session clock measures practice, not wall time:** `TutorSession.durationMs` accumulates active time on each completed turn (idle gap capped at 2 minutes), and both the 10-minute session limit and the recorded study minutes read that column. A session opened hours ago but never used still accepts its first turn; the first turn starts the clock. Wall-clock time since creation is never used for limits or `DailyActivity`.
- **DeepSeek request constraints (learned in production):** `safety_check` turns on a strict conversation validator that rejects an assistant message which does not follow a user message, so every request is normalized by `app/lib/ai/messages.ts` (`normalizeChatMessages`). `safety_check` and `response_format: json_object` cannot be combined (HTTP 400), so the coach/summary calls keep `safety_check` and rely on the prompt plus a lenient Zod schema that truncates instead of rejecting.
- **Boundaries:** `app/lib/ai/deepseek.ts` is the only module that knows DeepSeek URLs, headers, models, retries, and timeouts (server-only). `app/lib/speaking/**` holds domain logic (prompt, quota, cost estimate, WAV validation, repository). `app/api/v1/speaking/**` stays thin. `content/speaking/scenarios.json` is server-only authoring data.
- **Model data:** `TutorSession` / `TutorMessage` are reused and extended (mode, scenario, locale, level snapshot, status, turnCount, durationMs, summary, endedAt, deletedAt; clientTurnId idempotency, coach JSON, tokens, latency, status). **No audio table, no audio column, no blob.** Vocabulary reuses `SpacedReviewItem` with `sourceType='speaking_word'`.
- **Evaluation is text-only:** corrections come from the transcript. Pronunciation/accent/fluency scores are never produced or stored; every surface labels the product a practice signal.
- **Quota and budget:** rolling 24h (sessions, learner turns, TTS characters) enforced server-side, plus an in-process `SPEAKING_DAILY_BUDGET_USD` estimate that trips a circuit breaker. `SPEAKING_ENABLED=false` is the product kill switch.
- **Degradation:** missing key → `503 AI_NOT_CONFIGURED`; provider 429/503 → one retry then `AI_RATE_LIMITED`/`AI_UNAVAILABLE`; ASR empty → `422 TRANSCRIPT_EMPTY`; coach failure never fails the turn; TTS failure falls back to browser, then to text with a `no-voice` label.

## Invariants

1. Request handlers do not run long-lived AI work — that belongs in background tasks.
2. Metadata and generated artifacts are stored in separate layers (PostgreSQL vs. Vercel Blob).
3. Auth and ownership are enforced at every mutation boundary.
4. Client components are used only where browser interactivity, streaming, or real-time state requires them.
5. The lesson plan schema must remain consistent between user-created, AI-generated, and imported template content.
6. Exercise evaluation results are always persisted before being surfaced in the UI.
7. Video/audio infrastructure is delegated to the third-party session provider; Lango AI owns only the metadata and co-pilot layers.

8. UI locale changes never mutate `targetLanguage`; target-language changes never mutate the URL.
9. Locale preferences are persisted before navigation (DB + `lango_locale` cookie), and the URL wins for the current request.
10. Published curriculum content is immutable per `contentVersion`; retired questions are hidden from new learners but keep attempts/progress.
11. Interview scores and readiness are computed and stored server-side; model output (future LLM evaluator) is never trusted as the score.
12. Interview feedback is persisted as localized codes + numeric metrics, not as generated prose.
13. Jejak Kota case answer keys, ordering keys, key evidence and deduction answers never leave the server; scene/chapter locks are enforced on both reads and mutations.
14. Jejak Kota reuses `LessonProgress`, `StorySceneProgress`, `ExerciseAttempt`, `XpEvent` and `UserStats`; it adds no schema until the pilot is reviewed.
15. Speaking audio is never written to disk, blob, database, or logs; only transcripts and token/latency metadata are persisted.
16. Speaking TTS runs in the browser by default. No AI request in this module returns audio unless `SPEAKING_TTS_MODE=deepseek`, and pronunciation scoring is never produced.
17. Every speaking turn passes auth, ownership, and rolling-24h quota checks on the server before any provider call.
18. The DeepSeek API key never reaches the client; `user_id` is a stable SHA-256 hash, never an email or learner id.
