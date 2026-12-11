/**
 * Server-side configuration for Ruang Bicara.
 *
 * Every knob here is a cost lever. The defaults deliberately pick the free
 * path: browser TTS ($0), client transcripts ($0 ASR), and a short history
 * window (cheaper prompts).
 */

export type SpeakingTtsMode = "browser" | "deepseek" | "off";

export type SpeakingAsrMode = "auto" | "client";

export type SpeakingCoachMode = "turn" | "session" | "off";

function readInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function readFloat(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Unset means enabled; only an explicit "false" turns the product off. */
export function isSpeakingEnabled(): boolean {
  return process.env.SPEAKING_ENABLED?.trim() !== "false";
}

export function getTtsMode(): SpeakingTtsMode {
  const raw = process.env.SPEAKING_TTS_MODE?.trim();
  if (raw === "deepseek" || raw === "off") return raw;
  return "browser";
}

export function getAsrMode(): SpeakingAsrMode {
  return process.env.SPEAKING_ASR_MODE?.trim() === "client" ? "client" : "auto";
}

export function getCoachMode(): SpeakingCoachMode {
  const raw = process.env.SPEAKING_COACH_MODE?.trim();
  if (raw === "off" || raw === "session") return raw;
  return "turn";
}

/** Conversation pairs replayed to the model. Lower is cheaper. */
export function getHistoryTurns(): number {
  return Math.min(16, readInt("SPEAKING_HISTORY_TURNS", 6));
}

export function getDailyTtsChars(): number {
  return readInt("SPEAKING_TTS_DAILY_CHARS", 1500);
}

export function getDailyBudgetUsd(): number {
  return readFloat("SPEAKING_DAILY_BUDGET_USD", 25);
}

export interface SpeakingLimits {
  sessionsPer24h: number;
  turnsPerSession: number;
  turnsPer24h: number;
  maxAudioSeconds: number;
  maxSessionMinutes: number;
}

export function getSpeakingLimits(): SpeakingLimits {
  return {
    sessionsPer24h: readInt("SPEAKING_DAILY_SESSIONS", 3),
    turnsPerSession: readInt("SPEAKING_MAX_TURNS_PER_SESSION", 40),
    turnsPer24h: readInt("SPEAKING_DAILY_TURNS", 90),
    maxAudioSeconds: readInt("SPEAKING_MAX_AUDIO_SECONDS", 60),
    maxSessionMinutes: readInt("SPEAKING_MAX_SESSION_MINUTES", 10),
  };
}
