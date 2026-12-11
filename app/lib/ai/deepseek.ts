import "server-only";

import { createHash } from "node:crypto";
import type { z } from "zod";
import { normalizeChatMessages, type ChatMessage } from "./messages";

/**
 * The only module that knows DeepSeek URLs, headers, models, retries, and
 * timeouts. Server-only: the API key must never reach the client bundle.
 *
 * Cost notes (see context/architecture-context.md → "Ruang Bicara"):
 * - Chat turns are `deepseek-flash` with thinking disabled and a stable system
 *   prefix so DeepSeek's KV cache can hit on the repeated history.
 * - Nothing here returns audio by default. Text-in / text-out keeps TTS on the
 *   client, where the Web Speech API is free.
 */

const DEFAULT_BASE_URL = "https://api.deepseek.com";
const DEFAULT_CHAT_MODEL = "deepseek-flash";
const DEFAULT_TIMEOUT_MS = 45_000;

/** Hard ceiling on the first streamed token; waiting longer is a bad turn. */
const FIRST_TOKEN_TIMEOUT_MS = 12_000;
const ASR_TIMEOUT_MS = 15_000;
const JSON_TIMEOUT_MS = 15_000;

const RETRY_BACKOFF_MS = 800;

/** Circuit breaker: N failures inside the window opens the stage for a minute. */
const BREAKER_WINDOW_MS = 60_000;
const BREAKER_THRESHOLD = 5;
const BREAKER_OPEN_MS = 60_000;

export type DeepSeekStage = "chat" | "asr" | "tts";

export type DeepSeekErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_RATE_LIMITED"
  | "AI_TIMEOUT"
  | "AI_UNAVAILABLE"
  | "AI_CONTENT_FILTERED"
  | "AI_INVALID_RESPONSE";

export class DeepSeekError extends Error {
  constructor(
    readonly code: DeepSeekErrorCode,
    message: string,
    readonly retryable: boolean,
    readonly status?: number,
  ) {
    super(message);
    this.name = "DeepSeekError";
  }
}

export interface DeepSeekConfig {
  apiKey: string;
  baseUrl: string;
  chatModel: string;
  summaryModel: string;
  timeoutMs: number;
}

export type { ChatMessage } from "./messages";
export { normalizeChatMessages } from "./messages";

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  /** Present when DeepSeek reports KV-cache accounting. */
  cacheHitTokens: number;
  cacheMissTokens: number;
}

export interface ChatStreamChunk {
  delta: string;
  usage?: TokenUsage;
}

function readTimeout(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getDeepSeekConfig(): DeepSeekConfig | null {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) return null;

  return {
    apiKey,
    baseUrl: (
      process.env.DEEPSEEK_BASE_URL?.trim() || DEFAULT_BASE_URL
    ).replace(/\/+$/, ""),
    chatModel: process.env.DEEPSEEK_CHAT_MODEL?.trim() || DEFAULT_CHAT_MODEL,
    summaryModel:
      process.env.DEEPSEEK_SUMMARY_MODEL?.trim() || DEFAULT_CHAT_MODEL,
    timeoutMs: readTimeout("DEEPSEEK_TIMEOUT_MS", DEFAULT_TIMEOUT_MS),
  };
}

export function isDeepSeekConfigured(): boolean {
  return getDeepSeekConfig() !== null;
}

function requireConfig(): DeepSeekConfig {
  const config = getDeepSeekConfig();
  if (!config) {
    throw new DeepSeekError(
      "AI_NOT_CONFIGURED",
      "Layanan AI belum dikonfigurasi.",
      false,
    );
  }
  return config;
}

/**
 * DeepSeek `user_id` isolation without PII: a stable hash, never the learner id
 * or email.
 */
export function hashUserId(userId: string): string {
  return `lango_${createHash("sha256").update(userId).digest("hex").slice(0, 32)}`;
}

// ── Circuit breaker ────────────────────────────────────────────────────────

interface BreakerState {
  failures: number[];
  openedAt: number | null;
}

const breakers = new Map<DeepSeekStage, BreakerState>();

function breakerFor(stage: DeepSeekStage): BreakerState {
  let state = breakers.get(stage);
  if (!state) {
    state = { failures: [], openedAt: null };
    breakers.set(stage, state);
  }
  return state;
}

function assertBreakerClosed(stage: DeepSeekStage): void {
  const state = breakerFor(stage);
  if (state.openedAt === null) return;
  if (Date.now() - state.openedAt < BREAKER_OPEN_MS) {
    throw new DeepSeekError(
      "AI_UNAVAILABLE",
      "Layanan AI sedang tidak tersedia.",
      true,
    );
  }
  state.openedAt = null;
  state.failures = [];
}

function recordSuccess(stage: DeepSeekStage): void {
  const state = breakerFor(stage);
  state.failures = [];
  state.openedAt = null;
}

function recordFailure(stage: DeepSeekStage): void {
  const state = breakerFor(stage);
  const now = Date.now();
  state.failures = state.failures.filter((at) => now - at < BREAKER_WINDOW_MS);
  state.failures.push(now);
  if (state.failures.length >= BREAKER_THRESHOLD) {
    state.openedAt = now;
  }
}

/** Test helper: forget all breaker state. */
export function resetDeepSeekBreakers(): void {
  breakers.clear();
}

// ── Signals ────────────────────────────────────────────────────────────────

class OperationTimeout extends Error {
  constructor() {
    super("DeepSeek operation timed out");
    this.name = "OperationTimeout";
  }
}

interface OperationSignal {
  signal: AbortSignal;
  timedOut: () => boolean;
  cleanup: () => void;
}

/**
 * Combines the request's abort signal with an internal timeout, keeping enough
 * state to distinguish "the learner stopped" from "the provider was slow".
 */
function createOperationSignal(
  parent: AbortSignal | undefined,
  timeoutMs: number,
): OperationSignal {
  const controller = new AbortController();
  let timedOut = false;

  const onParentAbort = () => controller.abort(parent?.reason);

  if (parent) {
    if (parent.aborted) {
      controller.abort(parent.reason);
    } else {
      parent.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new OperationTimeout());
  }, timeoutMs);

  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", onParentAbort);
    },
  };
}

/** Races a read against a deadline so a silent provider cannot hang a turn. */
async function readWithDeadline<T>(
  read: Promise<T>,
  deadlineMs: number,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout();
      reject(new OperationTimeout());
    }, deadlineMs);
  });

  try {
    return await Promise.race([read, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isAbortLike(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "AbortError" ||
      error.name === "OperationTimeout" ||
      error instanceof OperationTimeout)
  );
}

function mapAbort(
  error: unknown,
  signal: AbortSignal,
  timedOut: boolean,
): never {
  if (timedOut) {
    throw new DeepSeekError(
      "AI_TIMEOUT",
      "AI terlalu lama merespons. Coba lagi.",
      true,
    );
  }
  if (signal.aborted) {
    // Bubble the abort so the route can persist an "aborted" message quietly.
    throw error instanceof Error ? error : new Error("aborted");
  }
  throw error;
}

function isRetryableStatus(status: number): boolean {
  return (
    status === 429 ||
    status === 503 ||
    status === 500 ||
    status === 502 ||
    status === 504
  );
}

function statusToError(status: number, body: string): DeepSeekError {
  const detail = body.slice(0, 300);
  if (status === 401 || status === 403) {
    // A wrong/revoked key is an operator problem, not a learner problem. Log the
    // provider detail server-side; never echo it to the client.
    console.error(`[deepseek] auth rejected (${status}): ${redact(detail)}`);
    return new DeepSeekError(
      "AI_NOT_CONFIGURED",
      "Kunci layanan AI tidak valid.",
      false,
      status,
    );
  }
  if (status === 429) {
    return new DeepSeekError(
      "AI_RATE_LIMITED",
      "Layanan AI sedang sibuk. Coba lagi sebentar.",
      true,
      status,
    );
  }
  if (status === 400) {
    // Typically an invalid model id or a malformed request body: a
    // configuration bug. Keep the provider text in the server log only, so an
    // upstream schema error cannot leak into the learner's UI.
    console.error(`[deepseek] request rejected (400): ${redact(detail)}`);
    return new DeepSeekError(
      "AI_UNAVAILABLE",
      "Permintaan AI ditolak. Cek konfigurasi model.",
      false,
      status,
    );
  }
  return new DeepSeekError(
    "AI_UNAVAILABLE",
    "Layanan AI sedang tidak tersedia.",
    isRetryableStatus(status),
    status,
  );
}

/**
 * Defence in depth: any credential-looking fragment is stripped before a
 * provider message reaches stdout. Providers should never echo a key, but a
 * log line is not the place to find out.
 */
function redact(text: string): string {
  return text
    .replace(/\bsk-[A-Za-z0-9_-]{8,}/g, "sk-***")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]{8,}/gi, "$1***")
    .slice(0, 300);
}

async function readErrorBody(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return "";
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ── Chat body ──────────────────────────────────────────────────────────────

interface ChatBodyInput {
  model: string;
  messages: ChatMessage[];
  userId: string;
  stream: boolean;
  maxTokens: number;
  temperature: number;
}

function buildChatBody(input: ChatBodyInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: input.model,
    messages: normalizeChatMessages(input.messages),
    stream: input.stream,
    // Thinking is pure latency and spend for small talk; never enabled here.
    thinking: { type: "disabled" },
    temperature: input.temperature,
    max_tokens: input.maxTokens,
    safety_check: { level: "high" },
    user_id: hashUserId(input.userId),
  };

  if (input.stream) {
    body.stream_options = { include_usage: true };
  }
  // NOTE: `response_format` cannot be combined with `safety_check` on
  // DeepSeek (400: "only `text` is supported together with ... safety_check").
  // Safety wins; JSON output is enforced by the prompt and validated by Zod.
  return body;
}

async function postChat(
  config: DeepSeekConfig,
  body: Record<string, unknown>,
  signal: AbortSignal,
): Promise<Response> {
  return fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json",
    },
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
  });
}

// ── SSE parsing ────────────────────────────────────────────────────────────

interface RawChunk {
  choices?: Array<{
    delta?: { content?: string | null; reasoning_content?: string | null };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    prompt_cache_hit_tokens?: number;
    prompt_cache_miss_tokens?: number;
  } | null;
}

type RawUsage = NonNullable<RawChunk["usage"]>;

function toUsage(usage: RawUsage | undefined): TokenUsage | undefined {
  if (!usage) return undefined;
  return {
    promptTokens: usage.prompt_tokens ?? 0,
    completionTokens: usage.completion_tokens ?? 0,
    totalTokens: usage.total_tokens ?? 0,
    cacheHitTokens: usage.prompt_cache_hit_tokens ?? 0,
    cacheMissTokens: usage.prompt_cache_miss_tokens ?? 0,
  };
}

/**
 * Splits a growing SSE buffer into complete `data:` payloads. Returns the
 * remaining partial frame.
 */
function drainFrames(buffer: string): {
  payloads: string[];
  rest: string;
  done: boolean;
} {
  const payloads: string[] = [];
  let rest = buffer;
  let done = false;

  while (true) {
    const boundary = rest.indexOf("\n\n");
    if (boundary === -1) break;

    const frame = rest.slice(0, boundary);
    rest = rest.slice(boundary + 2);

    for (const line of frame.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(":")) continue;
      if (!trimmed.startsWith("data:")) continue;

      const payload = trimmed.slice(5).trim();
      if (!payload) continue;
      if (payload === "[DONE]") {
        done = true;
        continue;
      }
      payloads.push(payload);
    }
  }

  return { payloads, rest, done };
}

/** Parses every complete frame currently in `buffer`. */
function parseFrames(buffer: string): {
  chunks: RawChunk[];
  done: boolean;
} {
  const { payloads, done } = drainFrames(buffer);
  const chunks: RawChunk[] = [];
  for (const payload of payloads) {
    try {
      chunks.push(JSON.parse(payload) as RawChunk);
    } catch {
      // Ignore keep-alive comments and malformed frames.
    }
  }
  return { chunks, done };
}

// ── Streaming chat ─────────────────────────────────────────────────────────

export interface StreamChatInput {
  messages: ChatMessage[];
  userId: string;
  signal?: AbortSignal;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Streams assistant text. Retries once (429/5xx/network) *before* the first
 * token; once bytes are flowing a retry would duplicate output.
 */
export async function* streamChat(
  input: StreamChatInput,
): AsyncGenerator<ChatStreamChunk> {
  const config = requireConfig();
  assertBreakerClosed("chat");

  const body = buildChatBody({
    model: config.chatModel,
    messages: input.messages,
    userId: input.userId,
    stream: true,
    maxTokens: input.maxTokens ?? 320,
    temperature: input.temperature ?? 0.8,
  });

  // Phase 1 — obtain response headers, retrying once on a retryable failure.
  let response: Response | null = null;
  let operation: OperationSignal | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const candidateOperation = createOperationSignal(
      input.signal,
      config.timeoutMs,
    );
    try {
      const candidate = await postChat(
        config,
        body,
        candidateOperation.signal,
      );

      if (!candidate.ok) {
        const detail = await readErrorBody(candidate);
        const error = statusToError(candidate.status, detail);
        candidateOperation.cleanup();
        if (attempt === 0 && error.retryable) {
          lastError = error;
          await sleep(RETRY_BACKOFF_MS);
          continue;
        }
        recordFailure("chat");
        throw error;
      }

      response = candidate;
      operation = candidateOperation;
      break;
    } catch (error) {
      candidateOperation.cleanup();
      if (isAbortLike(error)) {
        mapAbort(error, candidateOperation.signal, candidateOperation.timedOut());
      }
      const retryable =
        attempt === 0 &&
        (error instanceof TypeError ||
          (error instanceof DeepSeekError && error.retryable));
      if (retryable) {
        lastError = error;
        await sleep(RETRY_BACKOFF_MS);
        continue;
      }
      recordFailure("chat");
      throw error;
    }
  }

  if (!response || !operation) {
    throw lastError instanceof DeepSeekError
      ? lastError
      : new DeepSeekError("AI_UNAVAILABLE", "Layanan AI tidak merespons.", true);
  }

  // Phase 2 — stream. `operation` stays attached so a learner abort cancels
  // the body, and the total timeout still bounds the whole turn.
  const reader = response.body?.getReader();
  if (!reader) {
    operation.cleanup();
    recordFailure("chat");
    throw new DeepSeekError("AI_INVALID_RESPONSE", "Balasan AI kosong.", true);
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let sawFirstToken = false;
  let usage: TokenUsage | undefined;
  let finished: string | null = null;
  let firstTokenDeadline: number | null = Date.now() + FIRST_TOKEN_TIMEOUT_MS;

  try {
    while (true) {
      const read = reader.read();
      const result =
        firstTokenDeadline === null
          ? await read
          : await readWithDeadline(
              read,
              Math.max(0, firstTokenDeadline - Date.now()),
              () => {
                void reader.cancel().catch(() => undefined);
              },
            );

      if (result.done) break;

      buffer += decoder.decode(result.value, { stream: true });
      const { chunks, done } = parseFrames(buffer);

      // Drop every consumed frame; keep the trailing partial one.
      const lastBoundary = buffer.lastIndexOf("\n\n");
      buffer = lastBoundary === -1 ? buffer : buffer.slice(lastBoundary + 2);

      for (const chunk of chunks) {
        const choice = chunk.choices?.[0];
        const delta = choice?.delta?.content ?? "";
        if (choice?.finish_reason) finished = choice.finish_reason;
        const nextUsage = toUsage(chunk.usage ?? undefined);
        if (nextUsage) usage = nextUsage;

        if (delta) {
          if (!sawFirstToken) {
            sawFirstToken = true;
            firstTokenDeadline = null;
          }
          yield { delta };
        }
      }

      if (done) break;
    }
  } catch (error) {
    if (isAbortLike(error)) {
      mapAbort(error, operation.signal, operation.timedOut());
    }
    recordFailure("chat");
    throw error;
  } finally {
    operation.cleanup();
    reader.releaseLock();
  }

  if (finished === "content_filter") {
    recordFailure("chat");
    throw new DeepSeekError(
      "AI_CONTENT_FILTERED",
      "Balasan AI diblokir oleh filter keamanan.",
      false,
    );
  }

  if (!sawFirstToken) {
    // Empty completion: treat as unavailable so the UI can offer a retry.
    recordFailure("chat");
    throw new DeepSeekError(
      "AI_UNAVAILABLE",
      "AI tidak memberikan balasan.",
      true,
    );
  }

  recordSuccess("chat");
  if (usage) {
    yield { delta: "", usage };
  }
}

/**
 * Models sometimes wrap JSON in a markdown fence even when told not to. Strip
 * the fence, then fall back to the outermost `{...}` span.
 */
function extractJson(raw: string): unknown {
  const cleaned = raw
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return undefined;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return undefined;
    }
  }
}

/** Non-streaming completion. Used for the opening line and JSON tasks. */
export async function completeText(input: {
  messages: ChatMessage[];
  userId: string;
  signal?: AbortSignal;
  maxTokens?: number;
  temperature?: number;
  model?: string;
}): Promise<{ text: string; usage?: TokenUsage }> {
  const config = requireConfig();
  assertBreakerClosed("chat");

  const operation = createOperationSignal(
    input.signal,
    Math.min(config.timeoutMs, JSON_TIMEOUT_MS * 2),
  );

  try {
    const response = await postChat(
      config,
      buildChatBody({
        model: input.model ?? config.chatModel,
        messages: input.messages,
        userId: input.userId,
        stream: false,
        maxTokens: input.maxTokens ?? 120,
        temperature: input.temperature ?? 0.8,
      }),
      operation.signal,
    );

    if (!response.ok) {
      const detail = await readErrorBody(response);
      recordFailure("chat");
      throw statusToError(response.status, detail);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
      usage?: RawUsage;
    };

    if (payload.choices?.[0]?.finish_reason === "content_filter") {
      recordFailure("chat");
      throw new DeepSeekError(
        "AI_CONTENT_FILTERED",
        "Balasan AI diblokir oleh filter keamanan.",
        false,
      );
    }

    recordSuccess("chat");
    return {
      text: payload.choices?.[0]?.message?.content?.trim() ?? "",
      usage: toUsage(payload.usage),
    };
  } catch (error) {
    if (isAbortLike(error)) {
      mapAbort(error, operation.signal, operation.timedOut());
    }
    if (error instanceof DeepSeekError) throw error;
    recordFailure("chat");
    throw error;
  } finally {
    operation.cleanup();
  }
}

/** JSON completion validated against a Zod schema. */
export async function completeJson<T>(input: {
  messages: ChatMessage[];
  userId: string;
  schema: z.ZodType<T>;
  signal?: AbortSignal;
  maxTokens?: number;
  model?: string;
}): Promise<{ data: T; usage?: TokenUsage }> {
  const config = requireConfig();
  assertBreakerClosed("chat");

  const operation = createOperationSignal(
    input.signal,
    Math.min(config.timeoutMs, JSON_TIMEOUT_MS * 2),
  );

  try {
    const response = await postChat(
      config,
      buildChatBody({
        model: input.model ?? config.chatModel,
        messages: input.messages,
        userId: input.userId,
        stream: false,
        maxTokens: input.maxTokens ?? 500,
        temperature: 0.2,
      }),
      operation.signal,
    );

    if (!response.ok) {
      const detail = await readErrorBody(response);
      recordFailure("chat");
      throw statusToError(response.status, detail);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
      usage?: RawUsage;
    };

    if (payload.choices?.[0]?.finish_reason === "content_filter") {
      recordFailure("chat");
      throw new DeepSeekError(
        "AI_CONTENT_FILTERED",
        "Balasan AI diblokir oleh filter keamanan.",
        false,
      );
    }

    const raw = payload.choices?.[0]?.message?.content?.trim() ?? "";
    if (!raw) {
      throw new DeepSeekError(
        "AI_INVALID_RESPONSE",
        "Balasan JSON kosong.",
        true,
      );
    }

    const parsed = extractJson(raw);
    if (parsed === undefined) {
      throw new DeepSeekError(
        "AI_INVALID_RESPONSE",
        "Balasan AI bukan JSON yang valid.",
        false,
      );
    }

    const validated = input.schema.safeParse(parsed);
    if (!validated.success) {
      throw new DeepSeekError(
        "AI_INVALID_RESPONSE",
        "Struktur balasan AI tidak sesuai.",
        false,
      );
    }

    recordSuccess("chat");
    return { data: validated.data, usage: toUsage(payload.usage) };
  } catch (error) {
    if (isAbortLike(error)) {
      mapAbort(error, operation.signal, operation.timedOut());
    }
    if (error instanceof DeepSeekError) throw error;
    recordFailure("chat");
    throw error;
  } finally {
    operation.cleanup();
  }
}

// ── ASR ────────────────────────────────────────────────────────────────────

export interface TranscribeInput {
  audio: ArrayBuffer;
  mimeType?: string;
  filename?: string;
  signal?: AbortSignal;
}

export interface TranscribeResult {
  text: string;
  durationMs: number;
  requestId: string | null;
}

/**
 * DeepSeek ASR is the only paid STT path in this module. Callers should prefer
 * a client transcript whenever one exists — that turn costs nothing.
 */
export async function transcribe(
  input: TranscribeInput,
): Promise<TranscribeResult> {
  const config = requireConfig();
  assertBreakerClosed("asr");

  const operation = createOperationSignal(input.signal, ASR_TIMEOUT_MS);
  const form = new FormData();
  form.append(
    "file",
    new Blob([input.audio], { type: input.mimeType ?? "audio/wav" }),
    input.filename ?? "turn.wav",
  );

  try {
    const response = await fetch(`${config.baseUrl}/v1/tools/asr`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}` },
      body: form,
      signal: operation.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await readErrorBody(response);
      recordFailure("asr");
      throw statusToError(response.status, detail);
    }

    const payload = (await response.json()) as {
      text?: string;
      duration_ms?: number;
      request_id?: string;
    };

    recordSuccess("asr");
    return {
      text: (payload.text ?? "").trim(),
      durationMs: payload.duration_ms ?? 0,
      requestId: payload.request_id ?? null,
    };
  } catch (error) {
    if (isAbortLike(error)) {
      mapAbort(error, operation.signal, operation.timedOut());
    }
    recordFailure("asr");
    throw error;
  } finally {
    operation.cleanup();
  }
}

export interface SynthesizeInput {
  text: string;
  voiceId: "stella" | "tide";
  signal?: AbortSignal;
}

/**
 * Optional DeepSeek TTS. Only reachable when `SPEAKING_TTS_MODE=deepseek`;
 * the default browser TTS path never calls this and stays free.
 */
export async function synthesize(input: SynthesizeInput): Promise<{
  body: ReadableStream<Uint8Array>;
  contentType: string;
}> {
  const config = requireConfig();
  assertBreakerClosed("tts");

  const operation = createOperationSignal(input.signal, 20_000);

  try {
    const response = await fetch(`${config.baseUrl}/v1/tools/tts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: input.text,
        voice_id: input.voiceId,
        format: "wav",
        filter_markdown: true,
      }),
      signal: operation.signal,
      cache: "no-store",
    });

    if (!response.ok || !response.body) {
      const detail = await readErrorBody(response);
      recordFailure("tts");
      throw statusToError(response.status, detail);
    }

    recordSuccess("tts");
    return {
      body: response.body,
      contentType: response.headers.get("content-type") ?? "audio/wav",
    };
  } catch (error) {
    if (isAbortLike(error)) {
      mapAbort(error, operation.signal, operation.timedOut());
    }
    recordFailure("tts");
    throw error;
  } finally {
    operation.cleanup();
  }
}

/** Maps a DeepSeek failure to an HTTP status + code for route handlers. */
export function toHttpError(error: unknown): {
  status: number;
  code: DeepSeekErrorCode;
  message: string;
  retryable: boolean;
} {
  if (error instanceof DeepSeekError) {
    const status =
      error.code === "AI_NOT_CONFIGURED"
        ? 503
        : error.code === "AI_RATE_LIMITED"
          ? 429
          : error.code === "AI_TIMEOUT"
            ? 504
            : error.code === "AI_CONTENT_FILTERED"
              ? 422
              : error.code === "AI_INVALID_RESPONSE"
                ? 502
                : 503;
    return {
      status,
      code: error.code,
      message: error.message,
      retryable: error.retryable,
    };
  }
  return {
    status: 503,
    code: "AI_UNAVAILABLE",
    message: "Layanan AI tidak merespons.",
    retryable: true,
  };
}
