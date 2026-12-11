/**
 * End-to-end check for Ruang Bicara against a running server.
 *
 * Creates a throwaway learner, onboards it, then exercises:
 *  A. a normal turn (opening → streamed reply → coach → done → end + summary);
 *  B. a session opened hours ago but never used — it must still accept a turn
 *     (the 10-minute budget is active practice time, not wall-clock time);
 *  C. a session that really used up its 10 minutes — it must still return
 *     SESSION_TIME_LIMIT.
 *
 * Requires DEEPSEEK_API_KEY on the server and a running build:
 *
 *   npm run build && npx next start -p 3020
 *   npm run test:speaking
 */
import "dotenv/config";
import pg from "pg";

const BASE = process.env.E2E_BASE_URL?.trim() || "http://127.0.0.1:3020";
const SCHEMA = process.env.DB_SCHEMA || "lango";
const email = `e2e-speaking-${Date.now()}@example.com`;
const password = "E2ePassword123!";

const cookies = new Map();

function cookieHeader() {
  return [...cookies.entries()].map(([n, v]) => `${n}=${v}`).join("; ");
}

function dbClient() {
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete("schema");
  return new pg.Client({ connectionString: url.toString() });
}

async function withDb(run) {
  const client = dbClient();
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

async function call(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(cookies.size > 0 ? { Cookie: cookieHeader() } : {}),
      ...(options.headers ?? {}),
    },
  });

  for (const raw of response.headers.getSetCookie?.() ?? []) {
    const pair = raw.split(";")[0];
    const index = pair.indexOf("=");
    if (index > 0) cookies.set(pair.slice(0, index), pair.slice(index + 1));
  }

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { status: response.status, json };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`✗ ${message}`);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log(`✓ ${message}`);
}

async function createSession(scenarioId = "free", language = "ja") {
  const created = await call("/api/v1/speaking/sessions", {
    method: "POST",
    body: JSON.stringify({ scenarioId, language, locale: "id" }),
  });
  assert(
    created.status === 201 && created.json?.data?.session?.id,
    `session created (${created.status})`,
  );
  return created.json.data;
}

/** Sends one turn and returns the parsed SSE events. */
async function streamTurn(sessionId, transcript) {
  const response = await fetch(
    `${BASE}/api/v1/speaking/sessions/${sessionId}/turns`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieHeader() },
      body: JSON.stringify({
        clientTurnId: `e2e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        transcript,
      }),
    },
  );

  if (response.status !== 200) {
    const json = await response.json().catch(() => null);
    return { status: response.status, error: json?.error ?? null };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const events = { reply: "", coach: null, done: null, error: null };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      let event = "message";
      let data = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }

      if (data) {
        const parsed = JSON.parse(data);
        if (event === "delta") events.reply += parsed.text ?? "";
        if (event === "coach") events.coach = parsed;
        if (event === "done") events.done = parsed;
        if (event === "error") events.error = parsed;
      }
      boundary = buffer.indexOf("\n\n");
    }
  }

  return { status: response.status, ...events };
}

async function phaseA() {
  console.log("\nA) normal turn on a culture-specific mode (ja / コンビニ)");
  const { session, opening } = await createSession("konbini", "ja");
  console.log(`  opening: ${JSON.stringify(opening?.text ?? null)}`);
  assert(Boolean(opening?.text), "AI opening line returned");

  const turn = await streamTurn(
    session.id,
    "コーヒーをください。あと、ケーキも。",
  );
  assert(turn.status === 200, `turn stream started (${turn.status})`);
  assert(turn.reply.trim().length > 0, `streamed reply: ${JSON.stringify(turn.reply.slice(0, 60))}`);
  assert(Boolean(turn.done?.messageId), "done event with messageId");
  assert(Boolean(turn.coach), "coach event received");

  const ended = await call(`/api/v1/speaking/sessions/${session.id}/end`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  assert(ended.status === 200, `session ended (${ended.status})`);
  const summary = ended.json?.data?.summary;
  assert(Boolean(summary?.headline), "summary headline present");
  assert(
    summary?.fallback !== true,
    `summary generated by the model: ${JSON.stringify(summary.headline)}`,
  );
  console.log(
    `  xp: ${ended.json?.data?.xp ?? 0}, turns: ${ended.json?.data?.session?.turnCount ?? 0}, minutes: ${ended.json?.data?.minutes ?? 0}`,
  );
}

async function phaseB() {
  console.log("\nB) stale session + real time limit (same session)");
  const { session } = await createSession();

  await withDb((client) =>
    client.query(
      `update "${SCHEMA}"."TutorSession"
         set "createdAt" = now() - interval '7 hours'
       where id = $1`,
      [session.id],
    ),
  );

  const turn = await streamTurn(session.id, "こんにちは。");
  assert(
    turn.status === 200 && !turn.error,
    `stale session still accepts a turn (${turn.status}${turn.error ? ` ${turn.error.code}` : ""})`,
  );
  assert(turn.reply.trim().length > 0, "reply received for the stale session");

  // Pretend this session genuinely spent its 10 minutes of practice.
  await withDb((client) =>
    client.query(
      `update "${SCHEMA}"."TutorSession"
         set "turnCount" = 1, "durationMs" = $2, "lastTurnAt" = now()
       where id = $1`,
      [session.id, 10 * 60_000],
    ),
  );

  const blocked = await streamTurn(session.id, "もう一度お願いします。");
  assert(
    blocked.status === 409 && blocked.error?.code === "SESSION_TIME_LIMIT",
    `time limit still enforced (${blocked.status} ${blocked.error?.code ?? ""})`,
  );

  const ended = await call(`/api/v1/speaking/sessions/${session.id}/end`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  assert(
    (ended.json?.data?.minutes ?? 99) <= 10,
    `recorded minutes stay honest (${ended.json?.data?.minutes})`,
  );
}

async function phaseD() {
  console.log("\nD) a mode from another culture must be rejected");
  const rejected = await call("/api/v1/speaking/sessions", {
    method: "POST",
    body: JSON.stringify({
      scenarioId: "konbini",
      language: "id",
      locale: "id",
    }),
  });
  assert(
    rejected.status === 400 && rejected.json?.error?.code === "INVALID_INPUT",
    `cross-language mode rejected (${rejected.status} ${rejected.json?.error?.code ?? ""})`,
  );

  const accepted = await call("/api/v1/speaking/sessions", {
    method: "POST",
    body: JSON.stringify({ scenarioId: "warung", language: "id", locale: "id" }),
  });
  assert(
    accepted.status === 201 &&
      accepted.json?.data?.session?.scenarioId === "warung",
    `the matching local mode is accepted (${accepted.status})`,
  );
  if (accepted.status === 201) {
    await call(`/api/v1/speaking/sessions/${accepted.json.data.session.id}/end`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  }
}

async function cleanup() {
  await withDb(async (client) => {
    const found = await client.query(
      `select id from "${SCHEMA}"."User" where email = $1`,
      [email],
    );
    if (found.rowCount === 0) return;
    const userId = found.rows[0].id;
    await client.query(
      `delete from "${SCHEMA}"."TutorMessage" where "sessionId" in (select id from "${SCHEMA}"."TutorSession" where "userId" = $1)`,
      [userId],
    );
    await client.query(
      `delete from "${SCHEMA}"."TutorSession" where "userId" = $1`,
      [userId],
    );
    await client.query(`delete from "${SCHEMA}"."User" where id = $1`, [userId]);
    console.log("✓ cleanup: test learner removed");
  });
}

async function main() {
  const register = await call("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "E2E Speaking",
      email,
      password,
      confirmPassword: password,
      uiLocale: "id",
    }),
  });
  assert(register.status < 300, `register (${register.status})`);

  const onboarding = await call("/api/v1/onboarding", {
    method: "POST",
    body: JSON.stringify({
      targetLanguage: "ja",
      curriculumLevel: "N5",
      uiLocale: "id",
      dailyGoalMinutes: 10,
      timezone: "Asia/Jakarta",
    }),
  });
  assert(onboarding.status < 300, `onboarding (${onboarding.status})`);

  // D first: the 3-session daily quota must cover exactly the sessions this
  // test creates (cross-language probe makes no session).
  await phaseD();
  await phaseA();
  await phaseB();
}

main()
  .catch((error) => {
    console.error(`FAIL: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cleanup().catch((error) =>
      console.error(`cleanup failed: ${error.message}`),
    );
  });
