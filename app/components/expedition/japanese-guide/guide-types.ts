export const GUIDE_TABS = [
  "hiragana",
  "kanji",
  "vocabulary",
  "sentence",
  "paragraph",
  "grammar",
] as const;

export type GuideTab = (typeof GUIDE_TABS)[number];

export type GuideLocale = "en" | "id" | "ja";

/**
 * Guide content ships in the three locales the expedition copy already
 * supports. Other UI locales fall back to English.
 */
export interface LocalizedText {
  en: string;
  id: string;
  ja: string;
}

export interface GuideExample {
  japanese: string;
  reading?: string;
  romaji: string;
  translation: LocalizedText;
}

export interface GuideCard {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  formula?: string;
  bullets?: LocalizedText[];
  examples?: GuideExample[];
  tip?: LocalizedText;
}

export interface KanaCell {
  kana: string;
  romaji: string;
}

export interface KanaRow {
  label: LocalizedText;
  cells: KanaCell[];
}

export interface KanaChart {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  rows: KanaRow[];
}

export interface KanjiEntry {
  character: string;
  meaning: LocalizedText;
  onyomi: string;
  kunyomi: string;
  example: string;
  exampleReading: string;
  exampleRomaji: string;
  exampleTranslation: LocalizedText;
}

export interface CounterEntry {
  counter: string;
  reading: string;
  usage: LocalizedText;
  example: string;
  exampleReading: string;
  exampleRomaji: string;
  exampleTranslation: LocalizedText;
}

export interface ParticleEntry {
  particle: string;
  reading: string;
  usage: LocalizedText;
  example: string;
  exampleReading: string;
  exampleRomaji: string;
  exampleTranslation: LocalizedText;
}

export interface ParagraphNote {
  label: LocalizedText;
  text: LocalizedText;
}

export interface ParagraphSample {
  title: LocalizedText;
  japanese: string;
  reading: string;
  romaji: string;
  translation: LocalizedText;
  notes: ParagraphNote[];
}

export interface GuideTabContent {
  title: LocalizedText;
  intro: LocalizedText;
  cards: GuideCard[];
  kana?: KanaChart[];
  kanji?: KanjiEntry[];
  counters?: CounterEntry[];
  particles?: ParticleEntry[];
  paragraph?: ParagraphSample;
}

export interface JapaneseGuideContent {
  tabs: Record<GuideTab, GuideTabContent>;
}
