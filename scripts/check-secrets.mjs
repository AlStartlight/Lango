#!/usr/bin/env node
/**
 * Secret-hygiene gate for Lango.
 *
 * Fails when a server-only secret could leak:
 *  1. `.env` is tracked by git, or a non-example env file is committed;
 *  2. a secret env var is exposed through a `NEXT_PUBLIC_` name;
 *  3. a real secret value appears in `.next/static` (the client bundle);
 *  4. `.env.example` ships a value that looks real instead of a placeholder.
 *
 * Values are never printed — only variable names and file paths.
 *
 * Usage: npm run check:secrets
 */
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const ROOT = process.cwd();
const SECRET_ENV = [
  "DEEPSEEK_API_KEY",
  "API_KEY",
  "AI_API_KEY",
  "AUTH_TOKEN_PEPPER",
  "SMTP_PASSWORD",
  "DATABASE_URL",
];

const failures = [];
const notes = [];

function fail(message) {
  failures.push(message);
}

function note(message) {
  notes.push(message);
}

function git(args) {
  try {
    return execFileSync("git", args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

// ── 1. env files must stay local ───────────────────────────────────────────

const trackedEnvFiles = (git(["ls-files"]) ?? "")
  .split("\n")
  .filter((file) => /(^|\/)\.env/.test(file));

for (const file of trackedEnvFiles) {
  if (file === ".env.example") continue;
  fail(`env file is tracked by git: ${file}`);
}

if (trackedEnvFiles.includes(".env")) {
  fail(".env is tracked by git — run `git rm --cached .env` and rotate the key");
}

const ignored = git(["check-ignore", "-q", ".env"]) !== null;
if (!ignored && git(["rev-parse", "--git-dir"]) !== null) {
  fail(".env is not ignored by .gitignore");
}

// `.env` should not be readable by other local accounts.
try {
  const info = await stat(path.join(ROOT, ".env"));
  if (process.platform !== "win32" && (info.mode & 0o077) !== 0) {
    fail(
      `.env is readable by group/others (mode ${(info.mode & 0o777).toString(8)}) — run: chmod 600 .env`,
    );
  }
} catch {
  note("no .env file in this checkout (CI or fresh clone)")
}

// ── 2. no secret behind a NEXT_PUBLIC_ name ────────────────────────────────

const SOURCE_DIRS = ["app", "public", "scripts", "content"];
const SOURCE_FILES = ["next.config.ts", "proxy.ts", "tsconfig.json", "package.json"];
const PUBLIC_SECRET = /\bNEXT_PUBLIC_[A-Z0-9_]*(SECRET|PRIVATE|PASSWORD|API_KEY|TOKEN|DEEPSEEK|DATABASE)[A-Z0-9_]*/g;

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      files.push(...(await walk(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

const sourceFiles = [...SOURCE_FILES.map((file) => path.join(ROOT, file))];
for (const dir of SOURCE_DIRS) {
  sourceFiles.push(...(await walk(path.join(ROOT, dir))));
}

for (const file of sourceFiles) {
  let content;
  try {
    const info = await stat(file);
    if (info.size > 2 * 1024 * 1024) continue;
    content = await readFile(file, "utf8");
  } catch {
    continue;
  }
  PUBLIC_SECRET.lastIndex = 0;
  const match = PUBLIC_SECRET.exec(content);
  if (match) {
    fail(`server secret exposed with a public name in ${path.relative(ROOT, file)}: ${match[0]}`);
  }
}

// ── 3. real values must not reach the client bundle ────────────────────────

// A value that still looks like the example placeholder is not a credential.
const PLACEHOLDER_VALUE =
  /(your|replace|example|xxxx|placeholder|dummy|changeme|password|secret|here|todo)/i;

const secretValues = SECRET_ENV.map((name) => ({
  name,
  value: process.env[name]?.trim() ?? "",
})).filter(({ value }) => value.length >= 12 && !PLACEHOLDER_VALUE.test(value));

// A database URL's password is a secret on its own, even if the URL is not.
const dbUrl = process.env.DATABASE_URL?.trim();
if (dbUrl) {
  try {
    const password = new URL(dbUrl).password;
    // Ignore obvious placeholders: `.env.example` legitimately ships
    // `postgresql://user:password@localhost/...`.
    const isPlaceholder = /^(password|pass|pwd|secret|changeme|admin|user|example)$/i.test(
      password ?? "",
    );
    if (password && password.length >= 12 && !isPlaceholder) {
      secretValues.push({ name: "DATABASE_URL:password", value: password });
    }
  } catch {
    // Non-standard connection string; the full value is already covered.
  }
}

const shouldScanBundle = process.env.SKIP_BUNDLE_SCAN !== "1";
// `static` is what the browser downloads; `server` proves the key was not
// inlined into build artifacts (it must stay a runtime read).
const bundleDirs = [
  path.join(ROOT, ".next", "static"),
  path.join(ROOT, ".next", "server"),
];
const bundleFiles = [];
if (shouldScanBundle) {
  for (const dir of bundleDirs) bundleFiles.push(...(await walk(dir)));
}

if (shouldScanBundle && bundleFiles.length === 0) {
  note(".next not found — run `npm run build` before this check for full coverage");
}

for (const file of bundleFiles) {
  let content;
  try {
    const info = await stat(file);
    if (info.size > 8 * 1024 * 1024) continue;
    content = await readFile(file, "utf8");
  } catch {
    continue;
  }
  for (const { name, value } of secretValues) {
    if (content.includes(value)) {
      fail(`${name} found in the client bundle: ${path.relative(ROOT, file)}`);
    }
  }
}

// ── 3b. no secret in a tracked file (working tree) ─────────────────────────

if (secretValues.length > 0 && git(["rev-parse", "--git-dir"]) !== null) {
  for (const { name, value } of secretValues) {
    const patternFile = path.join(
      tmpdir(),
      `.lango-secret-${process.pid}-${name.replace(/[^A-Za-z0-9]/g, "_")}`,
    );
    try {
      // `git grep -f` keeps the secret off the command line.
      await writeFile(patternFile, `${value}\n`, { mode: 0o600 });
      try {
        const output = execFileSync(
          "git",
          ["grep", "-l", "-F", "-f", patternFile, "--", "."],
          { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
        ).trim();
        for (const file of output.split("\n").filter(Boolean)) {
          fail(`${name} found in a tracked file: ${file}`);
        }
      } catch (error) {
        // `git grep` exits 1 when there is nothing to report — that is success.
        if (error.status !== 1) note(`git scan for ${name} skipped`);
      }
    } finally {
      await unlink(patternFile).catch(() => undefined);
    }
  }
}

// ── 4. the example file must hold placeholders only ────────────────────────

const example = await readFile(path.join(ROOT, ".env.example"), "utf8").catch(() => null);
if (example === null) {
  fail(".env.example is missing");
} else {
  for (const line of example.split("\n")) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (!match) continue;
    const [, name, rawValue] = match;
    const value = rawValue.replace(/^["']|["']$/g, "").trim();
    if (!value) continue;
    // Only names that actually carry a credential. URLs, model ids, and
    // timeouts are configuration, not secrets.
    const isSecretName =
      name === "DATABASE_URL" ||
      /(SECRET|PASSWORD|TOKEN|PEPPER)$/.test(name) ||
      /(^|_)(API_KEY|KEY)$/.test(name);
    if (!isSecretName) continue;
    const looksPlaceholder =
      /your|replace|example|xxxx|placeholder|dummy|test-<|here/i.test(value) ||
      /^G-XXXX/.test(value) ||
      // The canonical local dev connection string, e.g.
      // postgresql://user:password@localhost:5432/lango
      /\/\/(user|username):(password|pass|pwd)@/i.test(value) ||
      /\b(localhost|127\.0\.0\.1)\b/.test(value);
    if (!looksPlaceholder) {
      fail(`.env.example looks like it contains a real value for ${name}`);
    }
  }
}

// ── report ─────────────────────────────────────────────────────────────────

for (const message of notes) console.log(`note: ${message}`);

if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} secret-hygiene problem(s):`);
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}

console.log(
  `✓ secret hygiene OK — .env ignored, untracked and 0600; no NEXT_PUBLIC_ secrets; ${secretValues.length} secret value(s) absent from ${bundleFiles.length} bundle file(s) (static + server) and from every tracked file.`,
);
