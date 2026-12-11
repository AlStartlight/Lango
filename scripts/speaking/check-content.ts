/**
 * Structural validator for the speaking content pack.
 *
 * Guards the two-layer catalogue: six shared modes plus three culture-specific
 * modes per language, each with a culture profile that the prompt depends on.
 *
 * Usage: npm run check:speaking
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LANGUAGES = [
  "en", "es", "id", "ja", "hi", "de", "ar", "fr", "pt", "it", "nl", "ko", "zh",
] as const;
const LEVELS = new Set([
  "A1", "A2", "B1", "B2", "C1",
  "N5", "N4", "N3", "N2", "N1",
  "HSK1-2", "HSK3", "HSK4", "HSK5", "HSK6",
]);
const ARCHETYPES = new Set([
  "conversation", "food-service", "food-stall", "market", "retail", "transport",
  "lodging", "travel", "work", "leisure", "social", "celebration", "convenience",
  "cafe",
]);
const PLACEHOLDER = /\b(todo|lorem|xxx|tbd|placeholder)\b/i;
const SLUG = /^[a-z0-9][a-z0-9-]{1,39}$/;

const errors: string[] = [];

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(ROOT, file), "utf8")) as T;
}

function checkText(value: unknown, where: string): void {
  if (typeof value !== "string" || !value.trim()) {
    errors.push(`${where}: missing text`);
    return;
  }
  if (PLACEHOLDER.test(value)) errors.push(`${where}: placeholder text`);
}

function checkList(value: unknown, where: string, min = 1): void {
  if (!Array.isArray(value) || value.length < min) {
    errors.push(`${where}: needs at least ${min} item(s)`);
    return;
  }
  value.forEach((item, index) => checkText(item, `${where}[${index}]`));
}

interface Scenario {
  id?: string;
  mode?: string;
  archetype?: string;
  title?: string;
  label?: string;
  tiers?: string[];
  aiRole?: string;
  learnerRole?: string;
  setting?: string;
  goal?: string;
  targetVocabulary?: string[];
  cultureNotes?: string;
  openingStyle?: string;
}

const scenarios = readJson<{
  version: string;
  shared: Scenario[];
  local: Record<string, Scenario[]>;
}>("content/speaking/scenarios.json");

const culture = readJson<{
  version: string;
  profiles: Record<string, Record<string, unknown>>;
}>("content/speaking/culture.json");

if (!scenarios.version) errors.push("scenarios.json: missing version");
if (!culture.version) errors.push("culture.json: missing version");

// ── culture profiles ───────────────────────────────────────────────────────

for (const code of LANGUAGES) {
  const profile = culture.profiles?.[code];
  const where = `culture.${code}`;
  if (!profile) {
    errors.push(`${where}: missing language profile`);
    continue;
  }
  checkText(profile.addressForm, `${where}.addressForm`);
  checkText(profile.serviceScript, `${where}.serviceScript`);
  checkList(profile.norms, `${where}.norms`, 2);
  checkList(profile.smallTalk, `${where}.smallTalk`, 3);
  checkList(profile.avoid, `${where}.avoid`, 2);
}

const unknownProfiles = Object.keys(culture.profiles ?? {}).filter(
  (code) => !(LANGUAGES as readonly string[]).includes(code),
);
for (const code of unknownProfiles) {
  errors.push(`culture.${code}: language is not in the 13-language registry`);
}

// ── scenarios ──────────────────────────────────────────────────────────────

const seen = new Set<string>();

function checkScenario(scenario: Scenario, where: string, isLocal: boolean): void {
  if (!scenario.id || !SLUG.test(scenario.id)) {
    errors.push(`${where}: invalid id`);
  } else if (seen.has(scenario.id)) {
    errors.push(`${where}: duplicate id "${scenario.id}"`);
  } else {
    seen.add(scenario.id);
  }

  if (scenario.mode !== "free" && scenario.mode !== "roleplay") {
    errors.push(`${where}: invalid mode`);
  }
  if (!scenario.archetype || !ARCHETYPES.has(scenario.archetype)) {
    errors.push(`${where}: unknown archetype "${scenario.archetype}"`);
  }

  if (isLocal) checkText(scenario.title, `${where}.title`);
  else checkText(scenario.label, `${where}.label`);

  if (!Array.isArray(scenario.tiers) || scenario.tiers.length === 0) {
    errors.push(`${where}: missing tiers`);
  } else {
    for (const tier of scenario.tiers) {
      if (!LEVELS.has(tier)) errors.push(`${where}: unknown tier "${tier}"`);
    }
  }

  checkText(scenario.aiRole, `${where}.aiRole`);
  checkText(scenario.learnerRole, `${where}.learnerRole`);
  checkText(scenario.setting, `${where}.setting`);
  checkText(scenario.goal, `${where}.goal`);
  checkText(scenario.openingStyle, `${where}.openingStyle`);
  checkList(scenario.targetVocabulary, `${where}.targetVocabulary`, 3);
  if (isLocal) checkText(scenario.cultureNotes, `${where}.cultureNotes`);
}

if (!Array.isArray(scenarios.shared) || scenarios.shared.length < 6) {
  errors.push("scenarios.json: expected at least 6 shared modes");
}
(scenarios.shared ?? []).forEach((scenario, index) =>
  checkScenario(scenario, `shared[${index}]`, false),
);

for (const code of LANGUAGES) {
  const list = scenarios.local?.[code];
  if (!Array.isArray(list) || list.length < 3) {
    errors.push(`local.${code}: expected at least 3 culture-specific modes`);
    continue;
  }
  list.forEach((scenario, index) =>
    checkScenario(scenario, `local.${code}[${index}]`, true),
  );
}

const unknownLocal = Object.keys(scenarios.local ?? {}).filter(
  (code) => !(LANGUAGES as readonly string[]).includes(code),
);
for (const code of unknownLocal) {
  errors.push(`local.${code}: language is not in the 13-language registry`);
}

// ── report ─────────────────────────────────────────────────────────────────

const localCount = LANGUAGES.reduce(
  (total, code) => total + (scenarios.local?.[code]?.length ?? 0),
  0,
);
const total = (scenarios.shared?.length ?? 0) + localCount;

if (errors.length > 0) {
  console.error(`✗ ${errors.length} content problem(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(
  `✓ speaking content OK — ${scenarios.shared.length} shared + ${localCount} local modes (${total} total), ${LANGUAGES.length} culture profiles, ${seen.size} unique ids.`,
);
