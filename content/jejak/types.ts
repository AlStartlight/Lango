/**
 * Jejak Kota content model.
 *
 * Cases are authored as original, level-graded mystery episodes that reuse the
 * existing story reader's progress tables. The answer keys and deduction keys
 * live here on the server only; public DTOs never expose them.
 */

export interface JejakText {
  id: string;
  en: string;
  ja?: string;
}

export type JejakExerciseType = "multiple_choice" | "fill_blank" | "ordering";

export interface JejakChoice {
  id: string;
  text: string;
}

export interface JejakLine {
  id: string;
  speaker: string | null;
  text: string;
  reading?: string;
  romanization?: string;
  translation: JejakText;
}

export interface JejakExercise {
  id: string;
  type: JejakExerciseType;
  skill: "reading" | "listening" | "vocabulary" | "grammar" | "inference";
  prompt: string;
  promptSupport?: JejakText;
  choices: JejakChoice[];
  /** Correct choice for multiple_choice / fill_blank. */
  answerId?: string;
  /** Correct token order for ordering exercises. */
  answerOrder?: string[];
  explanation: JejakText;
}

export interface JejakClue {
  id: string;
  title: string;
  /** Judul bahasa Jepang; dipakai saat UI `jp`. */
  titleJa?: string;
  body: JejakText;
}

export interface JejakScene {
  id: string;
  slug: string;
  sceneNo: number;
  title: string;
  nativeTitle: string;
  setting: string;
  /** Lokasi bahasa Jepang; dipakai saat UI `jp`. */
  settingJa?: string;
  estimatedMinutes: number;
  hook: string;
  /** Kalimat pemicu bahasa Jepang; dipakai saat UI `jp`. */
  hookJa?: string;
  lines: JejakLine[];
  exercises: JejakExercise[];
  clue: JejakClue;
}

export interface JejakChapter {
  id: string;
  slug: string;
  chapterNo: number;
  title: string;
  nativeTitle: string;
  summary: string;
  /** Ringkasan bahasa Jepang; dipakai saat UI `jp`. */
  summaryJa?: string;
  scenes: JejakScene[];
}

export interface JejakEvidence {
  id: string;
  title: string;
  /** Judul bahasa Jepang; dipakai saat UI `jp`. */
  titleJa?: string;
  body: JejakText;
  sceneId: string;
  isKey: boolean;
}

export interface JejakDeduction {
  prompt: string;
  /** Pertanyaan bahasa Jepang; dipakai saat UI `jp`. */
  promptJa?: string;
  timeline: string[];
  keyEvidenceIds: string[];
  options: JejakChoice[];
  answerId: string;
  explanation: JejakText;
}

export interface JejakCharacter {
  id: string;
  name: string;
  nativeName: string;
  role: string;
  /** Peran bahasa Jepang; dipakai saat UI `jp`. */
  roleJa?: string;
}

export interface JejakCultureNote {
  id: string;
  title: string;
  /** Judul bahasa Jepang; dipakai saat UI `jp`. */
  titleJa?: string;
  body: JejakText;
  sources: string[];
  reviewStatus: "pending" | "reviewed";
}

export interface JejakVocabulary {
  term: string;
  reading?: string;
  romanization?: string;
  gloss: JejakText;
}

export interface JejakCase {
  id: string;
  slug: string;
  languageCode: string;
  framework: "JLPT" | "CEFR" | "HSK";
  level: string;
  tier: "T1" | "T2" | "T3" | "T4" | "T5";
  title: string;
  nativeTitle: string;
  titleTranslation: JejakText;
  logline: string;
  /** Logline bahasa Jepang; dipakai saat UI `jp`. */
  loglineJa?: string;
  setting: string;
  /** Latar bahasa Jepang; dipakai saat UI `jp`. */
  settingJa?: string;
  palette: string;
  contentWarning: JejakText;
  estimatedMinutes: number;
  status: "beta";
  characters: JejakCharacter[];
  cultureNotes: JejakCultureNote[];
  vocabulary: JejakVocabulary[];
  chapters: JejakChapter[];
  evidence: JejakEvidence[];
  deduction: JejakDeduction;
}
