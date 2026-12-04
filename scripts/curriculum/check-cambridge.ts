import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { LANGUAGE_CODES } from "../../app/lib/i18n/locales";

const textSchema = z.object({
  id: z.string().min(3),
  en: z.string().min(3),
  ja: z.string().min(3).optional(),
});

const stageSchema = z.object({
  id: z.enum([
    "primary",
    "lower-secondary",
    "igcse-core",
    "igcse",
    "as-a-level",
  ]),
  tier: z.enum(["T1", "T2", "T3", "T4", "T5"]),
  label: z.string().min(3),
  stageRange: z.string().min(3),
  cefr: z.enum(["A1", "A2", "B1", "B2", "C1"]),
  ageRange: z.string().min(3),
  summary: textSchema,
  strands: z
    .array(
      z.object({
        id: z.string().min(3),
        label: textSchema,
        objective: textSchema,
      }),
    )
    .min(3)
    .max(6),
  assessment: textSchema,
});

const languageSchema = z.object({
  code: z.enum(LANGUAGE_CODES),
  official: z.boolean(),
  syllabus: textSchema,
  scriptNote: textSchema.optional(),
  stages: z.record(
    z.enum(["T1", "T2", "T3", "T4", "T5"]),
    z.object({ focus: textSchema }),
  ),
});

const pathwaySchema = z.object({
  schemaVersion: z.literal("1.0.0"),
  contentVersion: z.string().regex(/^\d{4}\.\d{2}\.\d+$/),
  framework: z.literal("Cambridge"),
  disclaimer: textSchema,
  stages: z.array(stageSchema).length(5),
  languages: z.array(languageSchema).length(LANGUAGE_CODES.length),
});

const PLACEHOLDER = /\b(TODO|TBD|lorem|ipsum|placeholder|xxx)\b/i;

let errors = 0;
let warnings = 0;

function fail(message: string) {
  errors += 1;
  console.error(`✗ ${message}`);
}

function warn(message: string) {
  warnings += 1;
  console.warn(`! ${message}`);
}

function assert(condition: boolean, message: string) {
  if (!condition) fail(message);
}

function scanText(
  label: string,
  value: { id: string; en: string; ja?: string },
  allowIdentical = false,
) {
  for (const key of ["id", "en", "ja"] as const) {
    const text = value[key];
    if (!text) continue;
    if (PLACEHOLDER.test(text)) fail(`${label}.${key} contains a placeholder`);
    if (text.trim() !== text) fail(`${label}.${key} has leading/trailing spaces`);
    if (text.length > 320) warn(`${label}.${key} is longer than 320 chars`);
  }
  if (!allowIdentical && value.id.trim() === value.en.trim() && value.en.length > 80) {
    warn(`${label} id/en are identical and long (translation may be missing)`);
  }
}

const path = join(
  process.cwd(),
  "content",
  "curricula",
  "cambridge",
  "pathway.json",
);

const parsed = pathwaySchema.safeParse(JSON.parse(readFileSync(path, "utf8")));
if (!parsed.success) {
  console.error(parsed.error.issues);
  console.error("✗ Cambridge pathway does not match its schema");
  process.exit(1);
}
const pathway = parsed.data;

assert(
  new Set(pathway.stages.map((stage) => stage.id)).size === pathway.stages.length,
  "stage ids must be unique",
);
assert(
  new Set(pathway.stages.map((stage) => stage.tier)).size === pathway.stages.length,
  "stage tiers must be unique",
);
for (const tier of ["T1", "T2", "T3", "T4", "T5"] as const) {
  assert(
    pathway.stages.some((stage) => stage.tier === tier),
    `missing stage for ${tier}`,
  );
}

const requiredStrands = ["reading", "vocabulary", "grammar", "culture"];
for (const stage of pathway.stages) {
  assert(
    requiredStrands.every((strand) =>
      stage.strands.some((entry) => entry.id === strand),
    ),
    `${stage.id} must cover reading, vocabulary, grammar, and culture`,
  );
  scanText(`${stage.id}.summary`, stage.summary);
  scanText(`${stage.id}.assessment`, stage.assessment);
  for (const strand of stage.strands) {
    scanText(`${stage.id}.${strand.id}.label`, strand.label);
    scanText(`${stage.id}.${strand.id}.objective`, strand.objective);
  }
}

scanText("disclaimer", pathway.disclaimer);

const codes = pathway.languages.map((language) => language.code);
assert(new Set(codes).size === codes.length, "language codes must be unique");
for (const code of LANGUAGE_CODES) {
  assert(codes.includes(code), `missing Cambridge pathway for ${code}`);
}

let official = 0;
for (const language of pathway.languages) {
  if (language.official) official += 1;
  scanText(`${language.code}.syllabus`, language.syllabus, true);
  if (language.scriptNote) scanText(`${language.code}.scriptNote`, language.scriptNote);
  assert(
    Object.keys(language.stages).length === 5,
    `${language.code} must define five stage focuses`,
  );
  for (const tier of ["T1", "T2", "T3", "T4", "T5"] as const) {
    const stage = language.stages[tier];
    assert(Boolean(stage), `${language.code} is missing ${tier} focus`);
    if (stage) scanText(`${language.code}.${tier}.focus`, stage.focus);
  }
  if (!language.official) {
    warn(`${language.code} has no Cambridge International syllabus (aligned only)`);
  }
}

if (pathway.languages.length !== LANGUAGE_CODES.length) {
  fail("language count does not match the content-language registry");
}

if (errors > 0) {
  console.error(`\n✗ Cambridge pathway check failed: ${errors} error(s), ${warnings} warning(s)`);
  process.exit(1);
}

console.log(
  `✓ Cambridge pathway valid · ${pathway.stages.length} stages · ${pathway.languages.length} languages (${official} official, ${pathway.languages.length - official} aligned) · ${pathway.contentVersion}`,
);
if (warnings > 0) console.log(`  ${warnings} warning(s)`);
