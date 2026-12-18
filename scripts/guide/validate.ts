import { JAPANESE_GUIDE } from "../../app/components/expedition/japanese-guide/guide-content";
import { GUIDE_TABS } from "../../app/components/expedition/japanese-guide/guide-types";
import type { LocalizedText } from "../../app/components/expedition/japanese-guide/guide-types";

const errors: string[] = [];
const japanesePattern = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/;

function check(condition: boolean, message: string) {
  if (!condition) errors.push(message);
}

function checkLocalized(value: LocalizedText, label: string) {
  for (const locale of ["en", "id", "ja"] as const) {
    check(
      typeof value[locale] === "string" && value[locale].trim().length > 0,
      `${label}: ${locale} text is required`,
    );
  }
}

function checkJapanese(value: string, label: string) {
  check(japanesePattern.test(value), `${label}: Japanese script required`);
}

function checkValue(value: string, label: string) {
  check(value.trim().length > 0, `${label}: value is required`);
}

const cardIds = new Set<string>();
let cardCount = 0;
let exampleCount = 0;
let kanaCellCount = 0;

for (const tabId of GUIDE_TABS) {
  const tab = JAPANESE_GUIDE.tabs[tabId];
  check(Boolean(tab), `${tabId}: tab content is required`);
  if (!tab) continue;

  checkLocalized(tab.title, `${tabId}.title`);
  checkLocalized(tab.intro, `${tabId}.intro`);
  check(tab.cards.length >= 3, `${tabId}: expected at least 3 guide cards`);

  for (const card of tab.cards) {
    cardCount += 1;
    check(Boolean(card.id), `${tabId}: card id is required`);
    check(!cardIds.has(card.id), `${tabId}/${card.id}: duplicate card id`);
    cardIds.add(card.id);
    checkLocalized(card.title, `${tabId}/${card.id}.title`);
    checkLocalized(card.body, `${tabId}/${card.id}.body`);
    check(
      Boolean(card.formula?.trim() || card.bullets?.length || card.examples?.length || card.tip),
      `${tabId}/${card.id}: expected formula, bullets, examples, or tip`,
    );

    for (const [index, bullet] of (card.bullets ?? []).entries()) {
      checkLocalized(bullet, `${tabId}/${card.id}.bullets[${index}]`);
    }

    for (const example of card.examples ?? []) {
      exampleCount += 1;
      checkJapanese(example.japanese, `${tabId}/${card.id}: example japanese`);
      checkValue(example.romaji, `${tabId}/${card.id}: example romaji`);
      checkLocalized(
        example.translation,
        `${tabId}/${card.id}: example translation`,
      );
      if (example.reading) {
        checkJapanese(example.reading, `${tabId}/${card.id}: example reading`);
      }
    }

    if (card.tip) {
      checkLocalized(card.tip, `${tabId}/${card.id}.tip`);
    }
  }

  for (const chart of tab.kana ?? []) {
    checkLocalized(chart.title, `${tabId}/${chart.id}.title`);
    checkLocalized(chart.description, `${tabId}/${chart.id}.description`);
    check(chart.rows.length > 0, `${tabId}/${chart.id}: expected kana rows`);

    for (const row of chart.rows) {
      checkLocalized(row.label, `${tabId}/${chart.id}.row label`);
      check(row.cells.length > 0, `${tabId}/${chart.id}: empty kana row`);
      for (const cell of row.cells) {
        kanaCellCount += 1;
        checkValue(cell.kana, `${tabId}/${chart.id}: kana`);
        checkValue(cell.romaji, `${tabId}/${chart.id}: kana romaji`);
      }
    }
  }

  for (const entry of tab.kanji ?? []) {
    checkValue(entry.character, `${tabId}: kanji character`);
    checkJapanese(entry.character, `${tabId}: kanji character`);
    checkLocalized(entry.meaning, `${tabId}/${entry.character}.meaning`);
    checkValue(entry.onyomi, `${tabId}/${entry.character}.onyomi`);
    checkValue(entry.kunyomi, `${tabId}/${entry.character}.kunyomi`);
    checkJapanese(entry.example, `${tabId}/${entry.character}.example`);
    checkValue(entry.exampleReading, `${tabId}/${entry.character}.exampleReading`);
    checkValue(entry.exampleRomaji, `${tabId}/${entry.character}.exampleRomaji`);
    checkLocalized(
      entry.exampleTranslation,
      `${tabId}/${entry.character}.exampleTranslation`,
    );
  }

  for (const entry of tab.counters ?? []) {
    checkValue(entry.counter, `${tabId}: counter`);
    checkValue(entry.reading, `${tabId}/${entry.counter}.reading`);
    checkLocalized(entry.usage, `${tabId}/${entry.counter}.usage`);
    checkJapanese(entry.example, `${tabId}/${entry.counter}.example`);
    checkValue(entry.exampleReading, `${tabId}/${entry.counter}.exampleReading`);
    checkValue(entry.exampleRomaji, `${tabId}/${entry.counter}.exampleRomaji`);
    checkLocalized(
      entry.exampleTranslation,
      `${tabId}/${entry.counter}.exampleTranslation`,
    );
  }

  for (const entry of tab.particles ?? []) {
    checkValue(entry.particle, `${tabId}: particle`);
    checkValue(entry.reading, `${tabId}/${entry.particle}.reading`);
    checkLocalized(entry.usage, `${tabId}/${entry.particle}.usage`);
    checkJapanese(entry.example, `${tabId}/${entry.particle}.example`);
    checkValue(entry.exampleReading, `${tabId}/${entry.particle}.exampleReading`);
    checkValue(entry.exampleRomaji, `${tabId}/${entry.particle}.exampleRomaji`);
    checkLocalized(
      entry.exampleTranslation,
      `${tabId}/${entry.particle}.exampleTranslation`,
    );
  }

  if (tab.paragraph) {
    checkLocalized(tab.paragraph.title, `${tabId}.paragraph.title`);
    checkJapanese(tab.paragraph.japanese, `${tabId}.paragraph.japanese`);
    checkValue(tab.paragraph.reading, `${tabId}.paragraph.reading`);
    checkValue(tab.paragraph.romaji, `${tabId}.paragraph.romaji`);
    checkLocalized(tab.paragraph.translation, `${tabId}.paragraph.translation`);
    check(tab.paragraph.notes.length >= 2, `${tabId}.paragraph.notes`);
    for (const note of tab.paragraph.notes) {
      checkLocalized(note.label, `${tabId}.paragraph.note.label`);
      checkLocalized(note.text, `${tabId}.paragraph.note.text`);
    }
  }
}

const hiragana = JAPANESE_GUIDE.tabs.hiragana;
const basicKana = hiragana.kana?.find((chart) => chart.id === "hiragana-basic");
const voicedKana = hiragana.kana?.find((chart) => chart.id === "hiragana-voiced");
const basicCells = basicKana?.rows.flatMap((row) => row.cells) ?? [];
const voicedCells = voicedKana?.rows.flatMap((row) => row.cells) ?? [];
check(basicCells.length === 46, `hiragana: expected 46 basic characters, found ${basicCells.length}`);
check(voicedCells.length === 25, `hiragana: expected 25 voiced characters, found ${voicedCells.length}`);
check(new Set(basicCells.map((cell) => cell.kana)).size === 46, "hiragana: duplicate basic characters");
check(new Set(voicedCells.map((cell) => cell.kana)).size === 25, "hiragana: duplicate voiced characters");
check((JAPANESE_GUIDE.tabs.kanji.kanji?.length ?? 0) >= 10, "kanji: expected at least 10 common kanji");
check((JAPANESE_GUIDE.tabs.vocabulary.counters?.length ?? 0) >= 8, "vocabulary: expected at least 8 counters");
check((JAPANESE_GUIDE.tabs.sentence.particles?.length ?? 0) >= 8, "sentence: expected at least 8 particles");
check(Boolean(JAPANESE_GUIDE.tabs.paragraph.paragraph), "paragraph: sample paragraph is required");
check(JAPANESE_GUIDE.tabs.grammar.cards.length >= 8, "grammar: expected at least 8 pattern cards");

if (errors.length > 0) {
  for (const error of errors) {
    console.error(`✗ ${error}`);
  }
  console.error(`\nJapanese guide validation failed: ${errors.length} error(s).`);
  process.exit(1);
}

console.log(
  `✓ Japanese guide validated: ${GUIDE_TABS.length} topics, ${cardCount} cards, ${exampleCount} examples, ${kanaCellCount} kana cells.`,
);
