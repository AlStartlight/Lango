/**
 * Live smoke test for DeepSeek message ordering.
 *
 * DeepSeek only enforces "an assistant message must follow a user message" when
 * `safety_check` is present — which the speaking client always sends. This test
 * reproduces that exact shape and proves `normalizeChatMessages` fixes it.
 *
 * The API key is never printed. Requires DEEPSEEK_API_KEY in the environment.
 *
 * Usage: npm run test:deepseek
 */
import "dotenv/config";
import {
  normalizeChatMessages,
  type ChatMessage,
} from "../../app/lib/ai/messages";

const BASE_URL = (process.env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com").replace(/\/+$/, "");
const MODEL = process.env.DEEPSEEK_CHAT_MODEL?.trim() || "deepseek-flash";

const system: ChatMessage = {
  role: "system",
  content: "You are a test harness. Reply with one short word.",
};
const opening: ChatMessage = { role: "assistant", content: "こんにちは！" };
const learner: ChatMessage = { role: "user", content: "コーヒーをください。" };

interface Outcome {
  ok: boolean;
  label: string;
}

async function send(
  apiKey: string,
  messages: ChatMessage[],
): Promise<Outcome> {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: false,
      max_tokens: 16,
      temperature: 0,
      thinking: { type: "disabled" },
      // The speaking client always sends this; without it the provider skips
      // the conversation-order validation and the bug stays hidden.
      safety_check: { level: "high" },
    }),
  });

  if (response.ok) {
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content?.trim() ?? "";
    return { ok: true, label: `200 OK ${JSON.stringify(text.slice(0, 40))}` };
  }

  const payload = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  const message = payload?.error?.message ?? "";
  const hint = message.includes("must follow a user message")
    ? "(ordering rule)"
    : message.slice(0, 80);
  return { ok: false, label: `${response.status} ${payload?.error?.code ?? ""} ${hint}` };
}

async function main(): Promise<void> {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) {
    console.log("SKIP: DEEPSEEK_API_KEY is not set.");
    return;
  }

  console.log("1) assistant-first transcript, unnormalized …");
  const raw = await send(apiKey, [system, opening, learner]);
  console.log("   →", raw.label);

  const normalized = normalizeChatMessages([system, opening, learner]);
  console.log("2) same transcript through normalizeChatMessages …");
  console.log("   roles:", normalized.map((m) => m.role).join(" → "));

  const fixed = await send(apiKey, normalized);
  console.log("   →", fixed.label);

  if (!fixed.ok) {
    console.error("FAIL: the normalized transcript was still rejected.");
    process.exitCode = 1;
    return;
  }

  if (raw.ok) {
    console.error(
      "UNEXPECTED: the provider accepted assistant-first with safety_check; the regression test is no longer valid.",
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    "OK: safety_check rejects assistant-first, and normalization turns it into an accepted turn.",
  );
}

main().catch((error: unknown) => {
  console.error("FAIL:", (error as Error).message);
  process.exitCode = 1;
});
