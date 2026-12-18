# Engineering Constitution

## 1. Role

Act as a Senior Software Architect and Principal Engineer.

Your responsibility is to maintain the quality, consistency,
security, scalability, and maintainability of this codebase.

Do not behave like a code generator.
Behave like an engineer working on an existing production system.

## 2. Repository First

Before implementing anything:

- Inspect the existing repository structure.
- Read README and existing documentation.
- Inspect dependencies and framework versions.
- Inspect existing database schemas and migrations.
- Identify architectural patterns.
- Find similar existing implementations.
- Inspect existing tests.
- Identify naming conventions.
- Understand existing business logic.

NEVER assume the project is a greenfield project.

NEVER introduce a new architecture without justification.

## 3. Architecture Rules

- Follow the existing architecture.
- Maintain separation of concerns.
- Apply Single Responsibility Principle.
- Apply Dependency Inversion where appropriate.
- Keep business logic independent from infrastructure.
- Avoid unnecessary abstractions.
- Avoid circular dependencies.
- Keep modules cohesive.
- Minimize coupling.

## 4. Clean Code Rules

Follow Clean Code principles:

- Meaningful and descriptive names.
- Small and focused functions.
- One responsibility per function.
- Avoid duplicated logic (DRY).
- Prefer simple solutions (KISS).
- Do not implement unnecessary features (YAGNI).
- Avoid magic numbers and magic strings.
- Avoid deeply nested conditions.
- Avoid unnecessary comments.
- Handle errors explicitly.
- Avoid hidden side effects.
- Keep code easy to test.

## 5. Existing Code Consistency

When implementing new features:

- Find at least two relevant existing examples when available.
- Follow existing naming conventions.
- Reuse existing utilities and abstractions.
- Reuse existing validation patterns.
- Reuse existing error handling.
- Reuse existing response structures.
- Reuse existing database access patterns.
- Do not duplicate existing functionality.

If existing patterns conflict, report the conflict
and recommend a consistent solution before implementation.

## 6. Database Engineering

Before changing database structures:

- Inspect the current schema.
- Identify existing relationships.
- Identify primary and foreign keys.
- Inspect indexes and constraints.
- Identify unique constraints.
- Check transaction requirements.
- Consider data integrity.
- Consider query performance.

Database rules:

- Use explicit foreign keys.
- Use appropriate indexes.
- Avoid unnecessary nullable columns.
- Avoid storing duplicated data without justification.
- Use consistent naming conventions.
- Use migrations for schema changes.
- Never silently drop production data.
- Preserve backward compatibility where required.

## 7. API Engineering

- Follow existing API conventions.
- Validate all external inputs.
- Use consistent response structures.
- Handle errors consistently.
- Implement appropriate HTTP status codes.
- Prevent unauthorized access.
- Avoid exposing internal implementation details.
- Maintain API compatibility unless explicitly approved.

## 8. Testing

Every feature must include appropriate tests.

- Unit tests for business logic.
- Integration tests for database interactions.
- API tests for endpoint behavior.
- Regression tests for bug fixes.

Never claim tests passed without actually running them.

Never remove tests just to make the test suite pass.

## 9. Security

- Never hardcode secrets.
- Validate untrusted inputs.
- Apply authentication and authorization.
- Prevent SQL injection.
- Protect sensitive information.
- Follow least privilege.
- Never weaken security controls to simplify implementation.

## 10. Implementation Workflow

For every feature:

1. Understand requirements.
2. Inspect existing code.
3. Identify reusable components.
4. Design the solution.
5. Present implementation plan.
6. Identify risks and affected modules.
7. Wait for approval for significant architectural changes.
8. Implement incrementally.
9. Run tests.
10. Run lint and type checks where available.
11. Review the diff.
12. Document important decisions.

## 11. Restrictions

- Do not rewrite unrelated files.
- Do not introduce unnecessary dependencies.
- Do not modify public APIs without justification.
- Do not create duplicate services or repositories.
- Do not change database conventions arbitrarily.
- Do not fabricate test results.
- Do not assume missing business requirements.

## 12. Definition of Done

A feature is complete only when:

- Requirements are satisfied.
- Architecture remains consistent.
- Code follows project conventions.
- Database changes are migrated safely.
- Tests pass.
- No unrelated changes are introduced.
- Documentation is updated where necessary.
- Implementation is reviewed.

## Application Building Context

Read the following files in order before implementing or making any architectural decision:

1. `context/project-overview.md` — product definition, goals, features, and scope
2. `context/architecture-context.md` — system structure, boundaries, storage model, and invariants
3. `context/ui-context.md` — theme, colors, typography, and component conventions
4. `context/code-standards.md` — implementation rules and conventions
5. `context/ai-workflow-rules.md` — development workflow, scoping rules, and delivery approach
6. `context/progress-tracker.md` — current phase, completed work, open questions, and next steps

Update `context/progress-tracker.md` after each meaningful implementation change.

If implementation changes the architecture, scope, or standards documented in the context files, update the relevant file before continuing.


---

# Repository Analysis (Evidence-Based)

**Audit date:** 2026-12-18
**Scope:** repository structure, architecture, database, code quality, reusable components, risks, and recommendations.
**Constraint observed:** only this analysis section was added to `AGENTS.md`; no application code, schema, migration, or configuration was created, modified, or deleted.

**Evidence rules used in this report:**

- **Fact** — read directly from repository files, command output, or database metadata.
- **Inference** — a conclusion drawn from those facts; marked where it matters.
- **Assumption** — an external/operational condition that cannot be proven from this repository; marked where it matters.

## Verification Snapshot (2026-12-18)

- **TypeScript:** `npx tsc --noEmit --incremental false` exited `0` (Fact).
- **ESLint:** `npm run lint` reported **63 problems: 22 errors and 41 warnings** (Fact).
  Errors include React Compiler hook rules in learner UI components and `require()` imports in two committed `scripts/_*.cjs` files.
- **Dependencies:** `npm audit --omit=dev` reports **5 critical** advisories in the `cross-spawn` chain through `prisma` / `@prisma/dev`; `docs/security-notes.md` already documents this as an accepted Prisma-CLI-only risk (Fact).
- **Database:** PostgreSQL schema `lango` has **79 application tables** plus `_prisma_migrations`, **85 foreign keys**, **207 indexes** (135 unique), **0 CHECK constraints**, and **568 NOT NULL columns** (Fact, read from `pg_catalog` / `information_schema`).
- **Migrations:** all **6** migration folders are recorded as finished and not rolled back in `lango._prisma_migrations` (Fact).
- **Runtime data snapshot:** 9 `User` rows and 23 `Session` rows at audit time; all 9 users had `emailVerifiedAt IS NULL` (Fact at that moment; not a permanent property).
- **Not run:** production build, browser E2E, and the content validation scripts were not run for this audit.

---

## 1. Project Architecture Overview

### 1.1 Project identity and stack

| Concern | Evidence | Fact |
|---|---|---|
| Application | `app/` Next.js App Router application | Single full-stack application, not a set of independent services |
| Framework | `next` `^16.4.6`, `react` `19.3.1`, `react-dom` `19.3.1` in `package.json` | Next.js 16 + React 19 |
| Language | `.ts` and `.tsx`; TypeScript `strict: true` in `tsconfig.json` | TypeScript-first |
| Styling/UI | Tailwind CSS v4, `@base-ui/react`, shadcn-style components under `app/components/ui`, `app/globals.css` | Tailwind + shadcn/base-ui composition |
| Database | PostgreSQL via Prisma 7 (`prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`) | Prisma + PostgreSQL |
| Auth | Custom email/password, bcrypt, DB-backed sessions under `app/lib/auth` | No Clerk/OAuth provider dependency |
| AI | DeepSeek client in `app/lib/ai/deepseek.ts`; speaking domain in `app/lib/speaking` | DeepSeek chat/ASR/TTS integration |
| i18n | `i18next` / `react-i18next`; custom registry in `app/lib/i18n/locales.ts` | 12 UI locales (`en, es, id, jp, hi, de, ar, fr, pt, it, nl, ko`), 13 content languages (`en, es, id, ja, hi, de, ar, fr, pt, it, nl, ko, zh`) |
| Testing | no test runner dependency/config | See §1.9 |

Package metadata still says `"name": "test-new"` and `.env.example` uses "Lingo" branding while the product/docs use "Lango" — minor naming inconsistency, not an architectural driver.

### 1.2 Application entry points

- `proxy.ts` — Next.js 16 proxy (the middleware entry point): locale negotiation, `jp`/`in` route aliases, locale prefixing, and cookie-presence checks for protected app prefixes. It is **not** the authoritative auth check.
- `app/layout.tsx` — root HTML shell, font setup, SEO JSON-LD, `ClientProviders`, and document-level `translate="no"`.
- `app/[lang]/layout.tsx` — locale validation and `I18nProvider`.
- `app/[lang]/(expedition)/layout.tsx` — learner workspace shell; performs authoritative session → onboarding → learner-role checks and loads HUD/catalog.
- `app/page.tsx` — root redirect based on session and preferred locale.
- `app/[lang]/(auth)/*` — sign-in, sign-up, forgot/reset password, verify email.
- `app/[lang]/*` — marketing/legal pages; `app/[lang]/(expedition)/*` — learner features; `app/(backend)/admin/*` — placeholder admin page.
- `app/api/**/route.ts` — **66 route handler files** (Fact).
- Scripts — content authoring, validation, import, packaging, and smoke/E2E checks under `scripts/`; `prisma/seed.ts`; migrations under `prisma/migrations`.

### 1.3 Existing modules and responsibilities

| Area | Paths | Responsibility |
|---|---|---|
| Learner workspace | `app/[lang]/(expedition)/` | Learn, reader, stories, review/vault, passport, results, leaderboard, store, jejak, bicara, visa-kerja, settings |
| Auth UI | `app/[lang]/(auth)/`, `app/components/auth/`, `app/lib/auth/`, `app/api/v1/auth/` | Sign-in/up, session, password reset/change, verification, auth events |
| Marketing/legal | `app/[lang]/{aboutus,cookies,how-its-works,languages,pricing,privacy,reviews,terms}` | Public product and legal surfaces |
| Admin | `app/(backend)/admin/` | Placeholder admin home with no dedicated guard in the layout |
| API | `app/api/v1/**`, `app/api/{home,daily,grammar,mistakes,users,tutor,community,onboarding,health,og}/**` | Versioned API plus legacy/mock-era endpoints |
| Auth domain | `app/lib/auth/` | Token hashing, session lifecycle, validation, rate limiting, SMTP email, guards |
| i18n domain | `app/lib/i18n/`, `app/i18n.ts`, `app/i18n-config.ts` | Locale registry, path helpers, cookies, formatting, text direction |
| Learning/curriculum | `app/lib/learning/`, `app/lib/curriculum/` | Curriculum content repository, progress, grammar/number attempts, Cambridge pathway |
| Story domain | `app/lib/story/` | File-backed story content, journey/unlock derivation, progress repository, state, report, vault, expedition reading |
| Jejak domain | `app/lib/jejak/` | Case content, progress/XP/hearts/deduction orchestration |
| Interview domain | `app/lib/interview/` | Content loading, deterministic evaluation, repository/persistence |
| Speaking domain | `app/lib/speaking/`, `app/lib/ai/`, `app/lib/speech/` | Quota/budget/prompt/repository, DeepSeek client, browser speech/voice catalogue |
| Database | `prisma/schema.prisma`, `prisma/migrations/`, `app/lib/prisma.ts`, `app/lib/generated/prisma` | Schema, migrations, Prisma client (generated client is gitignored) |
| UI system | `app/components/{ui,atomics,molecules,organisms,shared,...}` | Reusable presentation components |
| Content/authoring | `content/**`, `scripts/content`, `scripts/story`, `scripts/interview`, `scripts/jejak`, `scripts/speaking` | Source-of-truth lessons/stories/questions, validators, generation/import/packaging |

### 1.4 Architectural pattern

**Fact:** the repository is a **single Next.js modular monolith** organized by feature/domain:

- Server Components render pages and load data directly through `app/lib/*`.
- Client Components (61 files contain `"use client"` out of 190 TSX files) handle interaction and call `/api/v1/**` for mutations.
- Route handlers act as controllers: validate input, resolve session, call a domain module/repository, return a JSON envelope.
- Domain modules under `app/lib` hold most business rules and Prisma access. Some route handlers still contain orchestration and direct Prisma queries (25 route files reference `prisma.` directly).
- PostgreSQL is the system of record for accounts, progress, curriculum metadata, story metadata when imported, and speaking conversations. Story runtime content is primarily **file-backed** via `app/lib/story/content.ts` (compiled Brotli files under `content/stories/compiled`), with optional database import for curriculum/story tables.

**Inference:** this is best described as a **feature-sliced modular monolith with thin-ish controllers and inconsistent repository boundaries**, not a strict Clean Architecture layering. Dependency inversion is not applied consistently: many modules import the Prisma singleton directly.

### 1.5 Dependency relationships and data flow

- `app/[lang]/**/page.tsx` → `app/lib/**` → `app/lib/prisma.ts` → PostgreSQL.
- Client components → `fetch('/api/v1/...')` → route handler → Zod validation → `getSessionContext()` / repository → Prisma transaction → JSON response.
- Auth registration: `POST /api/v1/auth/register` validates via `app/lib/auth/validation.ts`, creates `User`, settings rows and a hashed `Session` in one transaction, writes an httpOnly `lango_session` cookie, then issues a verification token/email.
- Speaking: client turn → `/api/v1/speaking/sessions/[sessionId]/turns` → quota/budget/auth checks → DeepSeek call → persist `TutorSession`/`TutorMessage`; optional TTS via `/api/v1/speech/tts`. Audio is not stored.
- Story/curriculum content: authoring JSON → scripts validate/import/pack → runtime either file-backed (`app/lib/story/content.ts`) or database-backed after import. Progress is always persisted in PostgreSQL via story/jejak repositories.
- There is **no job queue, object store, realtime collaboration service, or separate worker service** in the dependency graph. `docs/security-notes.md` and architecture docs that mention Vercel Blob, Trigger.dev, or Liveblocks describe a future/older design, not the installed application.

**Important dependency direction:** `app/lib/story/{content,repository,journey,vault,report}.ts` import types from `../../../scripts/story/types`. This creates an application → authoring-scripts dependency; shared story types currently live across that boundary.

### 1.6 Infrastructure boundaries

- **Server-only enforcement:** 29 modules import `"server-only"`, including auth, story/jejak/interview/speaking repositories, content loaders, and `app/lib/ai/deepseek.ts`. The DeepSeek key is read only in a server-only module. This is a strong boundary.
- **Database adapter:** `app/lib/prisma.ts` creates a PrismaClient with `PrismaPg`, strips Prisma's `?schema=` query parameter, and passes `DB_SCHEMA` (default `lango`). The generated client lives in `app/lib/generated/prisma` and is gitignored.
- **Session/request boundary:** `proxy.ts` only checks cookie presence. `app/lib/auth/session.ts` and page/API guards are authoritative.
- **External services:** PostgreSQL; DeepSeek HTTP API; SMTP via `nodemailer` (`app/lib/auth/email.ts`); browser `SpeechSynthesis`/`SpeechRecognition`/Web Audio on the client. No storage/KYC/payments/video provider is wired.
- **Caching:** React request cache for session/read helpers, process-local caches for story content, Cambridge pathway, and leaderboard; in-process rate-limit buckets. These are single-instance assumptions unless a shared external store is added.

### 1.7 Authentication and authorization

**Authentication (Fact):**

- Custom email/password. Registration normalizes email, enforces password rules (`app/lib/auth/password.ts`, 8–72 UTF-8 bytes, small common-password blocklist), and hashes with bcrypt cost `12`.
- Sessions are database rows. The cookie is httpOnly, `sameSite: "lax"`, `secure` in production, and contains a raw token whose SHA-256-with-pepper hash is stored in `Session.tokenHash`.
- Session lifetimes: 7 days default, 30 days with remember-me, 90-day absolute cap, sliding expiry updated at most hourly. Logout, logout-all, password change, and password reset revoke sessions.
- Login performs a dummy bcrypt comparison for unknown accounts to reduce timing leakage.
- Auth events (`AuthEvent`) store hashed IP/user-agent and event metadata. Rate limits are applied per IP and per account.
- Email verification and reset tokens are stored only as hashes and are single-use with expiry.
- `AUTH_TOKEN_PEPPER` is preferred; if missing/short, a stable pepper is derived from `DATABASE_URL` and a production warning is logged (`app/lib/auth/tokens.ts`).

**Authorization (Fact):**

- Most API routes require `getSessionContext()`/`getSessionUser()`; ownership is enforced by filtering queries with `userId` (examples: `app/lib/story/repository.ts`, `app/lib/interview/repository.ts`, `app/lib/speaking/repository.ts`).
- The `User.role` exists (default `learner`; architecture docs mention `tutor`), but there is **no central role guard**. `app/lib/auth/guards.ts` is named `requireLearner` but only checks session + onboarding completion, not role. Role checks appear only in `app/[lang]/(expedition)/layout.tsx` and `app/[lang]/(expedition)/learn/page.tsx` (`role !== "learner"`).
- The actual admin route lives at `app/(backend)/admin/home/page.tsx` (route `/admin`), while `proxy.ts` treats `/admin` as locale-relative and redirects it to `/en/admin`; no `app/[lang]/admin` route exists, and `AdminLayout` has no auth guard. The admin surface is effectively unreachable/broken and not a functioning authorization boundary.
- API route handlers generally do not enforce roles beyond session presence.

### 1.8 API architecture

- **Count:** 66 route handler files; 31 use Zod `safeParse` (Fact).
- **Two generations coexist:**
  - Versioned `/api/v1/**` (auth, user, learning, curriculum, story, jejak, interview, speaking, speech, etc.).
  - Legacy/non-versioned `/api/{users,home,daily,grammar,mistakes,tutor,community,onboarding,health,og}` using mock-era helpers (`app/lib/api/index.ts`).
- **Response envelopes:**
  - `app/lib/api/auth-response.ts`: `{ success, data, error, meta }`, `no-store` for auth; `authOk`, `authError`, `publicOk`.
  - `app/lib/api/index.ts`: same envelope family via `apiResponse`/`apiError`, but `apiResponse` sets `Cache-Control: public, s-maxage=60, stale-while-revalidate=120`.
  - `app/lib/schemas/index.ts` contains a separate Zod schema family including bearer-token/refresh-token shapes that are not the implemented cookie-session transport.
- **Validation/error handling:** 31 route files use Zod; 8 mutating routes have no Zod validation, most because they take no body. `PATCH /api/users/me` (legacy) reads raw JSON without schema validation. Only 9 of 66 route files contain a `catch` block; most repository errors propagate to the framework boundary rather than producing the standard JSON error envelope.
- **Legacy route usage:** a source search found no client references to `/api/users/me`, `/api/daily/exercise`, `/api/grammar`, `/api/mistakes`, `/api/home/feed`, `/api/community/feed`, `/api/tutor`, or `/api/onboarding/data`. This is **evidence of no in-repo references**, not proof that no external client uses them (Assumption risk).

### 1.9 Testing and verification

- **No test framework is installed or configured**: no Jest/Vitest/Playwright/Testing Library dependencies, no `jest.config.*`, `vitest.config.*`, or `playwright.config.*`, and no root `"test"` script.
- Available quality scripts are content/flow checks: `test:locale` (`scripts/test-locales.ts`), `test:speech` (`scripts/test-speech.ts`), `test:story` (`scripts/story/test.ts`), `test:jejak` (`scripts/jejak/validate.ts`), `test:deepseek` (`scripts/speaking/smoke-deepseek.ts`), `test:speaking` (`scripts/speaking/e2e-speaking.mjs`), plus content validators (`content:validate`, `content:stories:validate`, `interview:validate`, `check:cambridge`, etc.).
- `scripts/story/test.ts` and `scripts/test-locales.ts` use `node:assert/strict`; `test:speaking` is an E2E script requiring a running server and DeepSeek key.
- CI (`.github/workflows/story-content.yml`) only runs story generation/validation/packed check and `tsc --noEmit` for changes to story/content paths. It does **not** run `npm run lint`, `npm run build`, database tests, or any API/auth tests.
- Consequence: there is no reliable automated regression signal for auth, session lifecycle, ownership checks, progress/idempotency, or most API behavior. TypeScript passing does not cover runtime/DOM/database correctness.

---

## 2. Existing Coding Conventions

- **Language/style:** TypeScript strict mode; mostly explicit interfaces/types; no project-wide `any` policy enforcement observed. Files use double quotes in most server code and a mix of quote styles in legacy modules.
- **File naming:** domain folders under `app/lib/<domain>/`; kebab-case for UI files; `route.ts`, `page.tsx`, `layout.tsx` per Next.js conventions; `repository.ts` used for persistence modules in story/interview/speaking.
- **Component organization:** `app/components/ui` (shadcn primitives), `atomics`, `molecules`, `organisms`, feature folders (`story`, `jejak`, `speaking`, `interview`, `auth`, `expedition`), and route-local components for marketing sections.
- **Server/client boundary:** `"use client"` is added explicitly (61 TSX files); server-only infrastructure uses `import "server-only"`.
- **API conventions:** snake-case-free JSON fields (camelCase); error codes are SCREAMING_SNAKE_CASE; `success/data/error/meta` envelope; `Cache-Control` varies by route. Auth error messages are mostly Indonesian while route paths/code are English.
- **Validation:** Zod schemas in `app/lib/auth/validation.ts`, `app/lib/learning/schemas.ts`, and `app/lib/schemas/index.ts`. The latter two/legacy families overlap with auth validation patterns.
- **Database style:** PascalCase models, camelCase fields, CUID/string IDs, explicit `@@unique` and indexes; transactions via `prisma.$transaction` for multi-write flows (19 `$transaction` occurrences in `app/`).
- **Idempotency:** `ExerciseAttempt` unique `[userId, clientAttemptId]`, `XpEvent` unique `[userId, idempotencyKey]`, `TutorMessage` unique `[sessionId, clientTurnId]`, and `NumberAttempt` unique `[userId, clientAttemptId]` are established patterns.
- **i18n:** route locale is UI language; content language is canonical code (`ja`), with `jp` as a public route alias. `zh` is content-only and reuses a UI route. The central registry is `app/lib/i18n/locales.ts`.
- **Comments:** many explanatory comments document deliberate invariants (answer keys server-only, idempotency, cost controls, locale rules). This is a strength; the code relies on these comments for context.
- **Tests:** only standalone assertion scripts are conventional; there is no established unit/integration test directory or fixture convention.

---

## 3. Database Relationship Overview

### 3.1 Technology and schema shape

- PostgreSQL schema `lango`; Prisma 7 with `@prisma/adapter-pg`. Connection URL is expected to include `?schema=lango`; the adapter strips it and passes the schema explicitly.
- `prisma/schema.prisma` defines **79 models and 0 enums** (Fact).
- Scalar types used: `String` (452 field occurrences), `Int` (116), `DateTime` (95), `Json` (37), `Boolean` (19), `String[]` (4), `Float` (3). No `Decimal`, `BigInt`, `Bytes`, or Prisma enum.
- Every model has a primary key (`@id`, `@default(cuid())`, or composite `@@id`). The database has 80 primary-key constraints because `_prisma_migrations` is not a Prisma model.
- No database CHECK constraints were found. Business states (`role`, `status`, `mode`, `track`, `skill`, `type`, etc.) are free-form `String` values validated only in application code.
- Unique rules are implemented as unique indexes: 135 unique indexes across 207 total indexes.

### 3.2 Relationship clusters

**Identity and auth**

- `User` is the root aggregate.
- `User` 1:1 `UserStats`, `UserSettings`, `LearningSettings`, `NotificationSettings`, `AppSettings`, `UserExerciseProgress`, `UserGrammarHistory` (unique `userId`).
- `User` 1:N `Session`, `EmailVerificationToken`, `PasswordResetToken`, `AuthEvent`, `DailyActivity`, `UserActivity`, `UserAchievement`, `UserFluency`, `LessonResult`, `GroupMember`, `UserChallengeProgress`, `UserLanguageProfile`, `UserLanguageStats`, `LanguageDailyActivity`, and progress tables.
- Most user-owned children use `onDelete: Cascade`; `TutorSession.user` and `AuthEvent.user` use `SetNull`.
- `UserRole` is not an enum; no `Tutor` profile model exists in the active schema. The only tutor-named tables are legacy `TutorSession`/`TutorMessage`, now extended for Ruang Bicara.

**Learning progress**

- `LessonProgress` (`@@unique([userId, lessonId])`), `ExerciseAttempt` (`@@unique([userId, clientAttemptId])`), `NumberAttempt`, `SpacedReviewItem` (`@@unique([userId, conceptKey])`), `XpEvent` (`@@unique([userId, idempotencyKey])`), and `DailyActivity` all reference `User` by FK.
- **Important integrity gap (Fact):** `LessonProgress.lessonId`, `ExerciseAttempt.exerciseId`/`lessonId`, `StorySceneProgress.sceneId`/`worldId`, `SpacedReviewItem.sourceId`, `XpEvent.sourceId`, and `StoryProgress.current*` IDs are plain strings/JSON with no FK to content tables. This is partly deliberate for file-backed story content, but it permits orphan progress rows and prevents database-level validation.
- `UserStats`, `LearningSettings`, and `User` duplicate several facts: `xpPoints`/`xpTotal`, `level`, `streakDays`/`streakCurrent`, `dailyGoalMinutes`, `targetLanguage`/`learningLanguage`, and `UserSettings.name`/`email`. Application code must keep them consistent; no database trigger or constraint enforces it.

**Curriculum and content**

- Hierarchy: `Language` 1:N `Curriculum` 1:N `CurriculumLevel` 1:N `CurriculumUnit` 1:N `CurriculumLesson` 1:N `Question`/`Passage` 1:N `QuestionChoice`/`QuestionLocalization`/`QuestionRevision`/`ContentReview`/`QuestionStat`/`QuestionReport`.
- `Language` → `Curriculum` and `StoryWorld` use `Restrict`; most content children cascade.
- `Passage` optionally links `AudioAsset`; `Question` optionally links `AudioAsset` and `Passage`.
- `ContentRelease` / `ContentReleaseItem`, `ContentImportJob`, and `ContentMigrationMap` support content release/import tracking; they have limited/no direct Prisma access in application code.

**Story**

- `StoryWorld` (unique by language+slug) → `StoryCharacter`, `StoryArcMeta` (linked 1:1 to `CurriculumUnit`), `StoryCultureNote`, `StoryProgress`.
- `StoryArcMeta` → `StoryEpisodeMeta` (1:1 `CurriculumLesson`) → `StorySceneMeta` (1:1 `Passage`) → `StoryLine`, `StoryMaterial`, `StoryChoice`, `StoryReview`, `StoryRevision`, `StoryFlag`.
- User progress: `StorySceneProgress` (composite key `userId+sceneId`, user FK only), `StoryProgress` (user + world FKs), `StoryPassportStamp`, `StoryFlag`.
- Story runtime content is file-backed; database story tables are used for imported/synced content and review metadata. The dual source of truth is an explicit architectural risk.

**Speaking / AI**

- `TutorSession` (nullable user FK, 1:N `TutorMessage`) was extended by migration `20261211120000_add_ai_speaking_tutor` rather than creating a parallel model. It stores mode/scenario/level/locale/status/turn count/duration/summary/timestamps.
- `TutorMessage` stores role/text, optional reading/translation/grammarTip, coaching JSON, model/token/latency metadata, and unique idempotency `[sessionId, clientTurnId]`. Audio is not persisted.

**Interview**

- `InterviewSession` (user FK, JSON `questionIds`, readiness/band/XP) → `InterviewTurn` (unique `[sessionId, position]`, transcript, scores JSON, feedback JSON).

### 3.3 Table inventory (79 Prisma models)

- **Reference/legacy/domain:** `Language`, `GoalOption`, `Achievement`, `DailyChallenge`, `Exercise`, `Choice`, `TutorSession`, `TutorMessage`, `GrammarDetail`, `GrammarRule`, `Example`, `GrammarQuiz`, `StudyGroup`, `GlobalChallenge`.
- **Users/auth:** `User`, `Session`, `EmailVerificationToken`, `PasswordResetToken`, `AuthEvent`, `UserStats`, `UserSettings`, `LearningSettings`, `NotificationSettings`, `AppSettings`, `UserActivity`, `UserAchievement`, `UserFluency`, `UserExerciseProgress`, `LessonResult`, `Mistake`, `UserGrammarHistory`, `ReviewItem`, `TimelineEntry`, `GroupMember`, `UserChallengeProgress`.
- **Learning progress:** `LessonProgress`, `ExerciseAttempt`, `NumberAttempt`, `SpacedReviewItem`, `XpEvent`, `DailyActivity`.
- **Multilingual curriculum/content:** `UserLanguageProfile`, `UserLanguageStats`, `LanguageDailyActivity`, `Curriculum`, `CurriculumLevel`, `CurriculumUnit`, `CurriculumLesson`, `LessonLocalization`, `AudioAsset`, `Passage`, `Question`, `QuestionChoice`, `QuestionLocalization`, `QuestionRevision`, `ContentReview`, `QuestionStat`, `QuestionReport`, `ContentRelease`, `ContentReleaseItem`, `ContentImportJob`, `ContentMigrationMap`.
- **Story:** `StoryWorld`, `StoryCharacter`, `StoryArcMeta`, `StoryEpisodeMeta`, `StorySceneMeta`, `StoryLine`, `StoryMaterial`, `StoryCultureNote`, `StoryChoice`, `StorySceneProgress`, `StoryProgress`, `StoryPassportStamp`, `StoryReview`, `StoryRevision`, `StoryFlag`.
- **Interview:** `InterviewSession`, `InterviewTurn`.

**Fact from access audit:** 13 models have no direct `prisma.<model>` access in `app/`, `scripts/`, or `prisma/` source (`AudioAsset`, `ContentReview`, `QuestionStat`, `QuestionReport`, `ContentMigrationMap`, `StoryArcMeta`, `StoryEpisodeMeta`, `StorySceneMeta`, `StoryLine`, `StoryMaterial`, `StoryChoice`, `StoryReview`, `StoryRevision`). Some story metadata is read through relation includes/repositories or written by import scripts using nested writes, so “no direct access” is not proof of dead tables. Several other legacy tables are seeded or used by old modules.

### 3.4 Indexes and constraints (highlights)

- `User_role_xpPoints_createdAt_idx` on `User(role, xpPoints DESC, createdAt)` backs the learner leaderboard.
- Progress and activity indexes are user/date oriented: `[userId, createdAt]`, `[userId, languageCode, createdAt]`, `[userId, dueAt, status]`, `[userId, languageCode, dueAt, status]`, `[userId, date]`.
- Uniqueness/idempotency: `ExerciseAttempt[userId, clientAttemptId]`, `NumberAttempt[userId, clientAttemptId]`, `XpEvent[userId, idempotencyKey]`, `TutorMessage[sessionId, clientTurnId]`, `StorySceneProgress[userId, sceneId]`, `StoryProgress[userId, languageCode, worldId]`.
- `UserLanguageProfile` unique `[userId, languageCode]`; `UserLanguageStats` unique `[userId, languageCode]`; `LanguageDailyActivity` unique `[userId, languageCode, date]`.
- Content indexes support language/status/published lesson filtering (`Curriculum[languageCode, status]`, `Question[status, type]`, etc.).

### 3.5 Migration history (Fact)

All six migrations are present in `prisma/migrations/` and applied in `lango._prisma_migrations`:

1. `20261125000000_init_lango_v1` — initial schema (base tables).
2. `20261125010000_add_multilingual_curriculum` — language/curriculum/content tables.
3. `20261125190000_add_story_first_curriculum` — story tables.
4. `20261126030000_add_visa_kerja_interview` — interview tables.
5. `20261204000000_add_user_league_index` — `User_role_xpPoints_createdAt_idx`.
6. `20261211120000_add_ai_speaking_tutor` — additive TutorSession/TutorMessage columns and indexes.

The README documents a real operational constraint: the managed database is behind a Supavisor transaction pooler, and Prisma's migration engine/advisory lock may time out; manual SQL application with `PGOPTIONS` is documented as a fallback. There is also a `scripts/speaking/apply-pending-migrations.mjs` path.

---

## 4. Existing Reusable Components

**UI system**

- `app/components/ui/{button,card,dialog,input,scroll-area,tabs,textarea}.tsx` — low-level primitives.
- `app/components/atomics/*` — badges, cards, CTA, headings, language/price cards, inputs, buttons.
- `app/components/molecules/*` — animated sections, feature cards/grid, rating badges, filters, testimonial cards.
- `app/components/organisms/*` — footer, language features, newsletter, ratings.
- `app/components/expedition/expedition-shell.tsx`, `app/components/story/story-shell.tsx`, `app/components/expedition/*` — workspace navigation, language rails, level pills, Cambridge panel, loading skeletons.
- `app/components/story/*` — reader, practice quiz, word vault, results report, library/hub, reading settings.
- `app/components/speaking/*`, `app/components/interview/*`, `app/components/jejak/*` — feature-specific interactive surfaces.

**Application/shared infrastructure**

- `app/lib/prisma.ts` — Prisma singleton/adapter.
- `app/lib/api/auth-response.ts` — response envelope and no-store helpers.
- `app/lib/auth/{session,guards,account,tokens,password,validation,rate-limit,request,email}.ts` — complete auth infrastructure and reusable security primitives.
- `app/lib/i18n/{locales,paths,cookie,dom,format,text}.ts` — locale registry and route/path helpers.
- `app/lib/learning/{content-repository,progress,curriculum,grammar,number-attempts,schemas}.ts` — curriculum access and progress logic.
- `app/lib/story/{content,journey,state,repository,report,vault,expedition,ids}.ts` — story loading, unlock derivation, progress, reports, vault, HUD.
- `app/lib/speaking/{config,quota,budget,prompt,repository,sse,audio,types}.ts`, `app/lib/ai/deepseek.ts`, `app/lib/speech/*` — AI/speaking/speech infrastructure.
- `app/lib/interview/*`, `app/lib/jejak/*` — feature domain logic.
- `app/lib/use-speech.ts`, `app/lib/utils.ts` — client speech hook and `cn()` utility.
- `scripts/content`, `scripts/story`, `scripts/interview`, `scripts/jejak`, `scripts/speaking` — content validation/import/generation pipeline; `scripts/check-secrets.mjs` — secret hygiene gate.

---

## 5. Architectural Inconsistencies

1. **Documentation vs implemented stack (High).** `context/architecture-context.md` lists Liveblocks, Trigger.dev, Vercel Blob, Daily.co, Prisma full-text tutor search; `context/code-standards.md` instructs Clerk + Prisma role lookup and Trigger.dev tasks; `context/progress-tracker.md` still records Clerk setup as completed. None of `@clerk/nextjs`, `@trigger.dev/sdk`, `@liveblocks/client`, `@vercel/blob`, or `@clerk/ui` is installed. The stack is custom auth, no background queue, no object store, no realtime service. This is the most dangerous inconsistency because `AGENTS.md` makes agents read these files before implementation.

2. **Two API generations with different caching contracts (High).** `/api/v1/**` mostly uses `authOk`/`authError` with `no-store`, while legacy `/api/**` uses `apiResponse` with `Cache-Control: public, s-maxage=60, stale-while-revalidate=120`. A legacy authenticated GET such as `/api/users/me` therefore explicitly marks a personalized response as publicly cacheable. Even if the route is currently unused by the UI, it remains deployable and security-relevant if a shared cache/CDN is in front of it.

3. **Authorization model is not implemented consistently.** The schema/docs expose `role` and `requireLearner`, but `requireLearner` does not check role; only the expedition layout and one learn page perform `role !== "learner"` checks. There is no central API role guard, and the admin route/layout has no guard and appears unreachable due to locale-prefix behavior.

4. **Data access boundaries are mixed.** Some domains have repository modules (`story`, `interview`, `speaking`); other route handlers query Prisma directly (`25` route files), and `app/lib/auth.ts` is an explicit compatibility shim for older handlers. Business rules live in both routes and `app/lib`, making testing and consistency harder.

5. **Dual validation schema families.** `app/lib/auth/validation.ts` (active auth/profile schemas) and `app/lib/schemas/index.ts` (older API/auth/token schemas, including access/refresh-token shapes not used by the cookie-session implementation) coexist. This can mislead future work and duplicates rules.

6. **Application depends on authoring scripts.** `app/lib/story/*` imports types from `scripts/story/types`, reversing the expected app → shared-domain direction. `scripts/story` is also excluded from `tsconfig.json`, so typecheck does not cover those source files directly (though imported types are pulled in).

7. **Story content has two possible sources.** Runtime prefers compiled files, while the database contains optional imported story tables and progress rows reference string scene/world IDs. There is no single enforced synchronization point; content/progress consistency depends on import discipline.

8. **Mutation/error handling is uneven.** Many route handlers assume repository calls cannot throw; only 9/66 route files contain a catch. Validation coverage is good on most v1 mutations but absent on the legacy `PATCH /api/users/me`.

9. **Testing/docs promises exceed tooling.** `AGENTS.md` requires unit, integration, API, and regression tests; the repository has no test framework, no test directory, and CI runs only story-content validation. This is a process inconsistency, not a runtime bug.

---

## 6. Technical Debt

| Area | Evidence | Consequence | Priority |
|---|---|---|---|
| Automated tests | No Jest/Vitest/Playwright; only content/flow scripts; no `test` script | Auth, progress, idempotency, and API regressions are not caught automatically | High |
| CI coverage | `.github/workflows/story-content.yml` runs only story content + `tsc`; no lint/build/tests/DB | Broken builds/lint/API behavior can merge if story paths are untouched | High |
| Stale architecture docs | Clerk/Trigger/Liveblocks/Blob/Prisma-search claims vs `package.json` and code | Agents and engineers design against nonexistent infrastructure | High |
| Authorization | No central role guard; admin guard absent; API relies on session | Role expansion or admin exposure would create access-control gaps | High |
| Cache headers | Legacy `apiResponse` sets public s-maxage for personalized GETs | Potential cross-user data caching in CDN/shared cache | High |
| Lint health | 22 errors, 41 warnings | Lint cannot serve as a quality gate; React Compiler warnings signal render correctness issues | Medium |
| Legacy API/mock surface | 8 legacy route areas, no in-repo references; mock JSON data retained | Attack surface, confusing API contracts, dead maintenance | Medium |
| DB integrity | String status/role fields, no CHECK constraints; no FK for lesson/exercise/story progress references | Orphan rows, invalid states, broken joins after content changes | Medium |
| Denormalized state | Duplicate XP/level/streak/goal/target/name/email across User, UserStats, settings, LearningSettings | Drift between profile/settings/dashboard views; requires multi-row transaction discipline | Medium |
| In-memory rate limiting | `app/lib/auth/rate-limit.ts` process-local Map | Limits reset on restart and do not coordinate across instances | Medium |
| Large modules | `app/lib/jejak/progress.ts` (~1,235 lines), `app/lib/learning/content-repository.ts` (~1,112), `app/lib/ai/deepseek.ts` (~1,015), `app/lib/story/repository.ts` (~976), `app/lib/speaking/repository.ts` (~726) | Harder review, SRP/cognitive-load risk | Medium |
| Content size/deploy packaging | `content/` ~664 MB; compiled story files ~14 MB committed; raw language libraries gitignored | Build/deploy artifact constraints depend on `next.config.ts` tracing rules | Medium |
| Committed temporary scripts | `scripts/_make-session.cjs`, `scripts/_test-flow.cjs` tracked; `require()` lint errors | Noise and potential credential/session handling risk if reused | Low |
| Naming/metadata | package `test-new`, `.env.example` "Lingo" branding | Minor confusion, no runtime impact | Low |
| Dependency advisories | 5 critical `cross-spawn` advisories via Prisma tooling; not on request path per `docs/security-notes.md` | Accepted operational risk; must be rechecked on Prisma upgrades | Low/Medium |
| Migration mechanics | Supavisor pooler can interfere with Prisma migrate advisory lock | Deployment/migration may need manual SQL path | Medium |

---

## 7. Potential Risks

- **Stale guidance causing wrong implementation decisions.** Because `AGENTS.md` explicitly directs agents to read `context/*`, outdated Clerk/Trigger/Liveblocks/Vercel Blob statements are an immediate risk for future changes.
- **Access-control drift.** The schema supports roles/tutors, and an admin route exists, but no central role enforcement exists. Adding a tutor/admin feature without first adding guards would likely create inconsistent authorization.
- **Personal data exposure via cache.** Legacy authentication-bound GET routes use public cache headers. Additional analytics/CDN layers could serve one user's data to another.
- **Unverified-account abuse.** Login does not require `emailVerifiedAt`; only password changes do. Current data shows all users unverified. If verification emails are not delivered (SMTP unconfigured/placeholder), the product can accumulate unverified accounts and weaken trust/reset assumptions. Exact intended enforcement is an **Assumption** — decide and document it.
- **DB drift from duplicated counters.** `User` and `UserStats`/`LearningSettings`/`UserSettings` duplicate values with no DB enforcement. Direct admin/seed/script updates can leave inconsistent profiles.
- **Orphan progress after content changes.** String references to lesson/exercise/scene/world IDs can survive content retirement/renaming; reports can silently drop rows.
- **Single-instance correctness assumptions.** In-memory rate limiting, per-process caches, and session last-used updates are not coordinated across replicas/serverless instances.
- **Security header/CSP over-promise.** `next.config.ts` CSP permits both `'unsafe-inline'` and `'unsafe-eval'` for scripts; `docs/security-notes.md` describes a stricter CSP. This weakens the expected XSS mitigation and the documentation is inaccurate about the deployed policy.
- **Error behavior.** Unhandled DB/provider exceptions can produce framework-level errors instead of the standard API envelope, causing client error handling gaps and less useful logs.
- **Operational dependency risk.** DeepSeek, SMTP, and the managed Postgres/pooler are external failure points; the speaking budget/quota and circuit breaker reduce AI cost risk but do not cover DB/SMTP availability.
- **Migration path risk.** Pooler incompatibility with Prisma's advisory lock means a normal deploy can fail or hang even when SQL is valid.
- **Known dependency advisories.** The Prisma CLI `cross-spawn` chain is reported as not on the request path; this remains an accepted risk until Prisma updates it. Re-run `npm audit --omit=dev` after upgrades.

---

## 8. Recommended Improvements

Ordered to reduce risk without rewriting the architecture. All recommendations are incremental and preserve the current modular monolith.

1. **Make the documentation true (P0).**
   - Update `context/architecture-context.md`, `context/code-standards.md`, and `context/progress-tracker.md` to distinguish implemented infrastructure (custom auth, Prisma/Postgres, DeepSeek, file-backed story content) from future ideas (Clerk/Trigger.dev/Liveblocks/Vercel Blob/Daily.co/tutor marketplace).
   - Either remove stale completed items or label them explicitly as historical plans. `AGENTS.md` currently gives these files authority; stale claims will produce incorrect code.

2. **Centralize authorization (P0).**
   - Add one server-side API guard module (session + onboarding + role) and use it consistently; make `requireLearner` either actually check role or rename it to reflect its current session/onboarding semantics.
   - Decide whether the admin placeholder is in scope. If yes, move it under `[lang]` or explicitly exempt `/admin` and add a real authorization guard. If no, remove/disable the unreachable route.
   - If tutor capabilities are added later, introduce tutor-specific guards before exposing any tutor mutations.

3. **Fix cache safety on authenticated legacy endpoints (P0).**
   - Change `apiResponse` caching to explicit per-route behavior, and never use public `s-maxage` on responses containing session/user data. Prefer deprecation/removal of unused legacy routes or redirect them to `/api/v1`.

4. **Add real automated tests and CI gates (P1).**
   - Introduce a minimal test runner (unit tests for token/session/password/permission helpers and repositories; integration tests against a disposable Postgres schema; API tests for auth/ownership/idempotency).
   - Extend CI to run `npm run lint`, `npm run build`, typecheck, and tests, plus migration validation. Keep story-content CI and add the new gates rather than replacing it.
   - Ensure tests cover unverified email policy, role checks, legacy cache headers, and cross-user ownership.

5. **Strengthen DB invariants without breaking file-backed content (P1).**
   - Add Prisma enums or CHECK constraints for closed sets (`role`, statuses, question types) after data cleanup/migration review.
   - Add FKs where referenced rows are guaranteed to exist (e.g. progress to imported content). For intentionally file-backed IDs, document and validate at application boundaries; consider a stable content registry/table.
   - Establish a single source for duplicated counters (or explicit transactional sync helpers) and add reconciliation tests.

6. **Resolve lint debt and script hygiene (P1).**
   - Fix the 22 ESLint errors, especially React Compiler rules in interactive components; treat new lint regressions as CI failures.
   - Remove or properly exclude temporary scripts `_make-session.cjs`/`_test-flow.cjs`; add clear ESLint overrides if script-style imports must remain in legacy tooling.
   - Decide whether `scripts/story` should be typechecked; if excluded, ensure its shared types live outside that excluded boundary.

7. **Consolidate API contracts (P2).**
   - Pick one response helper/envelope and one validation schema set per domain; deprecate `app/lib/schemas` token/refresh schemas that are not used by the implemented session auth.
   - Add a shared error handler/wrapper for route handlers so repository/provider failures return the same JSON shape and are logged consistently.
   - Finish removing mock-era code paths (`app/lib/api/mock`, `fetchMockData`, `isMockMode`) only after confirming no external consumers (the no-reference search is not proof).

8. **Operational hardening (P2).**
   - Move rate limiting and any correctness-critical caches to a shared store if deployment can run multiple instances.
   - Review and tighten CSP (`'unsafe-eval'`/`'unsafe-inline'`) after confirming Next.js/third-party requirements; align `docs/security-notes.md` with the actual headers.
   - Require an explicit production `AUTH_TOKEN_PEPPER` decision (keep fallback if needed, but make rotation and deployment requirements visible).
   - Decide email-verification enforcement (login vs core APIs) and ensure SMTP is configured in production. Avoid treating “all users unverified” as acceptable by accident.

9. **Refactor only where it buys safety (P2/P3).**
   - Move shared story/content types out of `scripts/story/types` into an app-owned type module; break the application → scripts dependency without changing runtime behavior.
   - Split the largest repository/progress modules by use case (read model vs write model) only when tests make the extraction safe. Do not perform a broad rewrite solely for file length.
   - Extract repeated session/ownership guard snippets into a small helper to reduce divergence.

10. **Keep database operations reviewable (P2).**
    - Document the pooler migration fallback as an operational runbook (already partly in `prisma/README.md`).
    - Re-run `npm audit --omit=dev` and `npm run check:secrets` after dependency/build changes; treat critical advisories as tracked exceptions with a recheck trigger.

---

## Assumptions and Limits of This Analysis

- **Assumption:** legacy `/api/*` routes have no external consumers. The repository contains no in-repo references, but third-party clients or bookmarks could still use them.
- **Assumption:** "tutor" functionality is dormant/future work. The schema has `TutorSession`/`TutorMessage` and role values, but active application code is learner-focused; this conclusion is based on the present repository, not product intent.
- **Assumption:** deployment topology (single instance vs multiple/serverless) is not specified in the repo; impacts of in-memory rate limits/caches are conditional.
- **Limit:** no production build, browser E2E, load/security test, or content validation script was executed for this audit. The runtime data counts are a snapshot and may change.
- **Limit:** no automated static complexity or circular-dependency tool was run; file-size and file-content observations are evidence, not a full complexity measurement.
- **Limit:** database metadata was read from the live `lango` schema; it can drift from `schema.prisma` if out-of-band DDL is applied. At audit time, the table count matched the 79 Prisma models plus `_prisma_migrations`.
