import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import {
  LANGUAGE_CODES,
  isLanguageCode,
  type LanguageCode,
} from "@/lib/i18n/locales";
import {
  getAsrMode,
  getSpeakingLimits,
  getTtsMode,
  isSpeakingEnabled,
} from "@/lib/speaking/config";
import { getSpeakingUsage } from "@/lib/speaking/quota";
import { listSpeakingScenarios } from "@/lib/speaking/scenarios";
import { DEEPSEEK_TTS_LANGUAGES } from "@/lib/speaking/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scenario catalogue + honest per-language capability.
 *
 * `?language=` selects which local modes are returned; the response always
 * carries the six shared modes plus that language's three culture-specific
 * ones. The client uses `tts`/`asr` to decide whether to offer a microphone, a
 * "browser voice" label, or text only.
 */
export async function GET(request: Request) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  const url = new URL(request.url);
  const requested = url.searchParams.get("language");
  const language: LanguageCode =
    requested && isLanguageCode(requested)
      ? requested
      : isLanguageCode(context.user.targetLanguage)
        ? context.user.targetLanguage
        : "en";

  const ttsMode = getTtsMode();
  const asrMode = getAsrMode();

  const scenarios = listSpeakingScenarios(language).map((scenario) => ({
    id: scenario.id,
    mode: scenario.mode,
    archetype: scenario.archetype,
    // Local modes keep their native name (コンビニ, Warung, السوق); shared modes
    // are localised by the UI through `titleKey`.
    title: scenario.title,
    titleKey: `speaking.scenario.${scenario.id}.title`,
    source: scenario.source,
    tiers: scenario.tiers,
  }));

  const languages = LANGUAGE_CODES.map((code: LanguageCode) => ({
    code,
    asr: asrMode === "client" ? ("client" as const) : code === "nl" ? ("browser" as const) : ("deepseek" as const),
    tts:
      ttsMode === "off"
        ? ("off" as const)
        : ttsMode === "deepseek" && DEEPSEEK_TTS_LANGUAGES.has(code)
          ? ("deepseek" as const)
          : ("browser" as const),
    label: code === "nl" ? ("beta" as const) : ("full" as const),
  }));

  const usage = await getSpeakingUsage(context.user.id);

  return authOk({
    enabled: isSpeakingEnabled(),
    language,
    scenarios,
    languages,
    limits: getSpeakingLimits(),
    usage,
    ttsMode,
    asrMode,
  });
}
