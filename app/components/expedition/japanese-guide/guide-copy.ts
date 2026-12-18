import type { GuideLocale, LocalizedText } from "./guide-types";

export interface JapaneseGuideCopy {
  trigger: string;
  triggerShort: string;
  triggerAria: string;
  title: string;
  subtitle: string;
  close: string;
  tabListLabel: string;
  examplesLabel: string;
  tipLabel: string;
  commonKanjiTitle: string;
  onyomiLabel: string;
  kunyomiLabel: string;
  countersTitle: string;
  particlesTitle: string;
  readingLabel: string;
  noteLabel: string;
}

const EN: JapaneseGuideCopy = {
  trigger: "Japanese Guide",
  triggerShort: "Guide",
  triggerAria: "Open the Japanese grammar guide",
  title: "Japanese Grammar Guide",
  subtitle:
    "Hiragana, kanji, vocabulary, sentences, and paragraphs in one place.",
  close: "Close",
  tabListLabel: "Guide topics",
  examplesLabel: "Examples",
  tipLabel: "Tip",
  commonKanjiTitle: "Common kanji and examples",
  onyomiLabel: "On'yomi",
  kunyomiLabel: "Kun'yomi",
  countersTitle: "Common counters",
  particlesTitle: "Core particles",
  readingLabel: "Reading",
  noteLabel: "Note",
};

const ID: JapaneseGuideCopy = {
  trigger: "Panduan Jepang",
  triggerShort: "Panduan",
  triggerAria: "Buka panduan tata bahasa Jepang",
  title: "Panduan Tata Bahasa Jepang",
  subtitle:
    "Hiragana, kanji, kosakata, kalimat, dan paragraf dalam satu tempat.",
  close: "Tutup",
  tabListLabel: "Topik panduan",
  examplesLabel: "Contoh",
  tipLabel: "Tips",
  commonKanjiTitle: "Kanji umum dan contoh",
  onyomiLabel: "On'yomi",
  kunyomiLabel: "Kun'yomi",
  countersTitle: "Penghitung umum",
  particlesTitle: "Partikel inti",
  readingLabel: "Bacaan",
  noteLabel: "Catatan",
};

const JA: JapaneseGuideCopy = {
  trigger: "日本語ガイド",
  triggerShort: "ガイド",
  triggerAria: "日本語文法ガイドを開く",
  title: "日本語文法ガイド",
  subtitle:
    "ひらがな・漢字・語彙・文・段落をまとめて確認できるガイドです。",
  close: "閉じる",
  tabListLabel: "ガイドのトピック",
  examplesLabel: "例",
  tipLabel: "ポイント",
  commonKanjiTitle: "基本漢字と例",
  onyomiLabel: "音読み",
  kunyomiLabel: "訓読み",
  countersTitle: "よく使う助数詞",
  particlesTitle: "主要な助詞",
  readingLabel: "読み",
  noteLabel: "メモ",
};

export function resolveGuideLocale(locale: string): GuideLocale {
  if (locale === "id") return "id";
  if (locale === "ja" || locale === "jp") return "ja";
  return "en";
}

export function guideCopy(locale: GuideLocale): JapaneseGuideCopy {
  if (locale === "id") return ID;
  if (locale === "ja") return JA;
  return EN;
}

export function localize(text: LocalizedText, locale: GuideLocale): string {
  return text[locale] || text.en;
}
