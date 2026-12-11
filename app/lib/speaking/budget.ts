import "server-only";

import type { TokenUsage } from "@/lib/ai/deepseek";
import { getDailyBudgetUsd } from "./config";

/**
 * Cost estimation and a coarse spend guard.
 *
 * This is NOT billing. It is an in-process estimate so a runaway loop or a
 * viral spike can trip a circuit breaker for the rest of the day. In a
 * multi-instance deployment the real ceiling is N × budget, which is why the
 * product-level kill switch (`SPEAKING_ENABLED`) stays the first line.
 */

const PRICE_USD = {
  /** Per 1M input tokens on a cache miss. */
  inputPerMillion: 0.3,
  /** Per 1M input tokens served from DeepSeek's KV cache. */
  cacheHitPerMillion: 0.03,
  /** Per 1M output tokens. */
  outputPerMillion: 1.2,
  /** Per hour of audio. */
  asrPerHour: 0.116,
  /** Per 10k characters. */
  ttsPer10kChars: 0.45,
} as const;

export function estimateChatUsd(usage: TokenUsage | undefined): number {
  if (!usage) return 0;
  const prompt = usage.promptTokens || 0;
  const cached = Math.min(usage.cacheHitTokens || 0, prompt);
  const uncached = Math.max(0, prompt - cached);
  return (
    (uncached / 1_000_000) * PRICE_USD.inputPerMillion +
    (cached / 1_000_000) * PRICE_USD.cacheHitPerMillion +
    ((usage.completionTokens || 0) / 1_000_000) * PRICE_USD.outputPerMillion
  );
}

export function estimateAsrUsd(durationMs: number): number {
  return (Math.max(0, durationMs) / 3_600_000) * PRICE_USD.asrPerHour;
}

export function estimateTtsUsd(characters: number): number {
  return (Math.max(0, characters) / 10_000) * PRICE_USD.ttsPer10kChars;
}

interface BudgetState {
  dayKey: string;
  estimatedUsd: number;
  tripped: boolean;
}

const state: BudgetState = {
  dayKey: new Date().toISOString().slice(0, 10),
  estimatedUsd: 0,
  tripped: false,
};

function rollover(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (state.dayKey === today) return;
  state.dayKey = today;
  state.estimatedUsd = 0;
  state.tripped = false;
}

export function isBudgetTripped(): boolean {
  rollover();
  return state.tripped;
}

export function getEstimatedSpendUsd(): number {
  rollover();
  return state.estimatedUsd;
}

export function recordSpend(usd: number): void {
  if (!Number.isFinite(usd) || usd <= 0) return;
  rollover();
  state.estimatedUsd += usd;
  if (state.estimatedUsd >= getDailyBudgetUsd()) {
    state.tripped = true;
  }
}

/** Test helper. */
export function resetBudgetState(): void {
  state.dayKey = new Date().toISOString().slice(0, 10);
  state.estimatedUsd = 0;
  state.tripped = false;
}
