/**
 * Speaking domain types shared by the repository, routes, and UI.
 *
 * Money rule: nothing here carries audio. Turns are text plus metadata; the
 * client turns text into speech with the browser voice catalogue.
 */

/**
 * Scenario ids are content-driven: six shared modes plus three local modes per
 * language (`content/speaking/scenarios.json`). Validity is checked against the
 * catalogue for the session's language, never against a hard-coded union.
 */
export type SpeakingScenarioId = string;

export type SpeakingStatus = "active" | "ended" | "abandoned";

export type SpeakingMessageStatus =
  | "complete"
  | "partial"
  | "aborted"
  | "failed";

export type SpeakingErrorCode =
  | "INVALID_INPUT"
  | "UNAUTHORIZED"
  | "SPEAKING_DISABLED"
  | "SESSION_NOT_FOUND"
  | "SESSION_ENDED"
  | "SESSION_TURN_LIMIT"
  | "SESSION_TIME_LIMIT"
  | "AUDIO_TOO_LARGE"
  | "AUDIO_INVALID"
  | "ASR_DISABLED"
  | "TRANSCRIPT_EMPTY"
  | "QUOTA_EXCEEDED"
  | "AI_NOT_CONFIGURED"
  | "AI_RATE_LIMITED"
  | "AI_TIMEOUT"
  | "AI_UNAVAILABLE"
  | "AI_CONTENT_FILTERED"
  | "AI_INVALID_RESPONSE"
  | "TTS_DISABLED"
  | "TTS_LANGUAGE_UNSUPPORTED"
  | "BUDGET_EXCEEDED";

export interface SpeakingCorrection {
  original: string;
  corrected: string;
  explanation: string;
  category: "grammar" | "vocabulary" | "register" | "word_order" | "particle";
}

export interface SpeakingWord {
  term: string;
  reading: string | null;
  meaning: string;
}

export interface SpeakingCoach {
  correction: SpeakingCorrection | null;
  newWords: SpeakingWord[];
  tip: string | null;
  level: string;
}

export interface SpeakingMessageDto {
  id: string;
  role: "user" | "assistant";
  text: string;
  translation: string | null;
  reading: string | null;
  coach: SpeakingCoach | null;
  status: SpeakingMessageStatus;
  audioMs: number | null;
  createdAt: string;
}

export interface SpeakingSessionDto {
  id: string;
  scenarioId: SpeakingScenarioId;
  language: string;
  locale: string;
  level: string | null;
  status: SpeakingStatus;
  turnCount: number;
  durationMs: number;
  xpAwarded: number;
  tutorName: string;
  startedAt: string;
  endedAt: string | null;
}

export interface SpeakingUsage {
  sessions: number;
  turns: number;
  ttsChars: number;
  resetAt: string;
}

export interface SpeakingLimits {
  sessionsPer24h: number;
  turnsPerSession: number;
  turnsPer24h: number;
  maxAudioSeconds: number;
  maxSessionMinutes: number;
}

export interface SpeakingSummary {
  headline: string;
  strengths: string[];
  priorities: string[];
  newWords: SpeakingWord[];
  nextScenario: string | null;
  estimatedLevel: string;
  fallback?: boolean;
}

/** Languages DeepSeek TTS supports today, intersected with Lango's registry. */
export const DEEPSEEK_TTS_LANGUAGES: ReadonlySet<string> = new Set([
  "en",
  "id",
  "ja",
  "ko",
  "zh",
  "ar",
]);
