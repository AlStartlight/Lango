# Security Notes

Operational security posture for Lango: secret handling, what the app guarantees, and the known dependency advisories that cannot be fixed from this repository yet.

Run the two gates before shipping:

```bash
npm run check:secrets   # env hygiene + client-bundle leak scan
npm audit --omit=dev    # production dependency advisories
```

## 1. Secret handling

| Rule | Where it is enforced |
|---|---|
| `.env*` is gitignored; only `.env.example` is committed | `.gitignore` line `env files` + `npm run check:secrets` |
| No secret may use a `NEXT_PUBLIC_` name | `npm run check:secrets` (pattern scan over `app/`, `public/`, `scripts/`, `content/`, `next.config.ts`, `proxy.ts`) |
| A real secret value must never appear in `.next/static` | `npm run check:secrets` (scans the built client bundle) |
| `.env.example` holds placeholders, never credentials | `npm run check:secrets` |
| Provider keys stay server-side | `app/lib/ai/deepseek.ts` is the only reader of `DEEPSEEK_API_KEY` and starts with `import "server-only"` |
| Provider errors cannot echo a credential | `redact()` in `app/lib/ai/deepseek.ts` strips `sk-…`/`Bearer …` before any log line |
| `.env` is not group/world readable | `npm run check:secrets` fails if the mode is not `600` |

`check:secrets` prints variable names and file paths only — never values. It scans:

1. `.env` is ignored, untracked, and `chmod 600`;
2. no `NEXT_PUBLIC_` name carries a secret;
3. the literal secret values are absent from **`.next/static` (client)** and **`.next/server` (build artifacts)** — 2.219 files on the last run;
4. the literal values are absent from every **git-tracked file** (`git grep -F -f <tempfile>`, so the secret never lands on a command line);
5. `.env.example` contains placeholders only.

Run it after `npm run build` for full coverage; without a build it scans source only and says so.

Secret values covered by the bundle scan: `DEEPSEEK_API_KEY`, `API_KEY`, `AI_API_KEY`, `AUTH_TOKEN_PEPPER`, `SMTP_PASSWORD`, `DATABASE_URL` (and its password component).

## 2. Application guarantees

- The DeepSeek API key never leaves the server. There is no `NEXT_PUBLIC_DEEPSEEK_*` variable; the client calls `/api/v1/speaking/**` only.
- Provider error bodies are logged server-side and **not** echoed to the learner (`app/lib/ai/deepseek.ts` → `statusToError`). A 400/401 from the provider returns a fixed, human-readable message.
- DeepSeek `user_id` is `lango_` + SHA-256(userId)\u200b.slice(0,32): stable, non-reversible, no email or database id.
- Speaking audio is never persisted; only transcripts and token/latency metadata are stored.
- Every speaking mutation passes auth, ownership, and rolling-24h quota checks before any provider call, and `TTS` is text-quota guarded.
- Security headers in `next.config.ts`: `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, a CSP without `unsafe-inline` for scripts except Next's inline bootstrap, and `Permissions-Policy: camera=(), microphone=(self), geolocation=()`.
  - `microphone=(self)` is deliberate: a blanket `microphone=()` disables the speaking room and dictation even after the learner grants the browser permission.

## 3. Known dependency advisories (accepted risk)

`npm audit --omit=dev` currently reports **5 critical** advisories, all from one chain:

```
@prisma/client → prisma → @prisma/dev → foreground-child → cross-spawn
```

| Advisory | Package | Fix |
|---|---|---|
| GHSA-ghv9-86vm-4v8m | cross-spawn 7.0.6 | none published |
| GHSA-m6qr-m48x-3xhh | cross-spawn 7.0.6 | none published |
| GHSA-w3gc-668g-rf8f | cross-spawn 7.0.6 | none published |

Why this is accepted for now:

1. **Not on the request path.** `cross-spawn` is used by `@prisma/dev` (the Prisma CLI's development tooling). The Next.js server imports `@prisma/client` only; no child process is spawned at runtime, and no learner input ever reaches a shell.
2. **Windows-only.** All three advisories are argument/command injection when spawning `.bat`/`.cmd` shims on Windows.
3. **No upgrade to take.** `cross-spawn` is already at the newest release; `npm audit` reports `fixAvailable: false`, and `prisma` is a peer dependency of `@prisma/client`, so moving the CLI to `devDependencies` does not remove it from the production audit (verified).

Re-check whenever Prisma ships: `npm audit --omit=dev` should drop to 0 once `@prisma/dev` updates `foreground-child`/`cross-spawn`. Do not add a `cross-spawn` override that pins a version the Prisma CLI did not test against.

## 4. Reporting

If a secret is ever committed: rotate it immediately (DeepSeek console, SMTP, `AUTH_TOKEN_PEPPER`), remove it from the working tree with `git rm --cached`, and purge it from history before pushing.

## 5. API-key leak audit — evidence (2026-12-11)

Question: does the DeepSeek API key from `.env` end up in a build artifact?

| Check | Method | Result |
|---|---|---|
| Literal key in build artifacts | byte-scan `.next/` (static **and** server), `public/`, `app/` — 3.696 files / ~780 MB | **0 hits** |
| Key-like strings in the browser bundle | `grep -E "sk-[A-Za-z0-9]{20,}\|Bearer sk-\|DEEPSEEK_API_KEY"` over `.next/static` | **0 hits** |
| Key in tracked files | `git grep -F -f <tempfile>` over the working tree | **clean** |
| Key in git history | `git log -p --all` over `app prisma scripts content/speaking docs context next.config.ts package.json .env.example`, piped to `grep -F -f` | **0 occurrences** |
| `.env` ever committed | `git log --all -- .env` | **never** |
| Server logs | `/tmp/lango-*.log` | **clean** |
| `.env` copied into build | `find .next -name "*.env*"` | **none** |
| `.env` in `public/` | directory listing | **none** |

Why it stays out of the bundle:

- Only `NEXT_PUBLIC_*` variables are inlined by Next.js, and the app declares just three, all non-secret (`NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WEB_VITALS_ENDPOINT`).
- `next.config.ts` does not use the `env:` option, so nothing is force-inlined.
- `DEEPSEEK_API_KEY` is read through `process.env` inside a `server-only` module on the Node.js runtime, i.e. at request time, not build time.
- The client only calls `/api/v1/speaking/**`; no provider URL, header, or key is constructed in the browser.

Operational rules that keep this true:

1. On a hosting platform, set `DEEPSEEK_API_KEY` as a secret environment variable; never commit or upload `.env`.
2. Re-run `npm run check:secrets` after `npm run build` before shipping.
3. If the key is ever pasted into a file, rotate it — history is permanent.
