import { JEJAK_CASES } from "../../content/jejak";

let errors = 0;

function fail(message: string) {
  errors += 1;
  console.error(`✗ ${message}`);
}

function assert(condition: boolean, message: string) {
  if (!condition) fail(message);
}

const exerciseIds = new Set<string>();

function hasJapanese(value: { ja?: string }): boolean {
  return typeof value.ja === "string" && value.ja.trim().length > 0;
}

function assertEnglishCase(caseItem: (typeof JEJAK_CASES)[number]) {
  const prefix = `${caseItem.id}`;
  assert(Boolean(caseItem.titleTranslation.en?.trim()), `${prefix}: titleTranslation.en required`);
  assert(Boolean(caseItem.loglineEn?.trim()), `${prefix}: loglineEn required`);
  assert(Boolean(caseItem.settingEn?.trim()), `${prefix}: settingEn required`);
  assert(Boolean(caseItem.contentWarning.en?.trim()), `${prefix}: content warning en required`);
  for (const character of caseItem.characters) {
    assert(Boolean(character.roleEn?.trim()), `${character.id}: roleEn required`);
  }
  for (const note of caseItem.cultureNotes) {
    assert(Boolean(note.titleEn?.trim()), `${note.id}: titleEn required`);
    assert(Boolean(note.body.en?.trim()), `${note.id}: body en required`);
  }
  for (const item of caseItem.vocabulary) {
    assert(Boolean(item.gloss.en?.trim()), `${item.term}: gloss en required`);
  }
  for (const evidence of caseItem.evidence) {
    assert(Boolean(evidence.titleEn?.trim()), `${evidence.id}: titleEn required`);
    assert(Boolean(evidence.body.en?.trim()), `${evidence.id}: body en required`);
  }
  assert(Boolean(caseItem.deduction.promptEn?.trim()), `${prefix}: deduction promptEn required`);
  assert(Boolean(caseItem.deduction.explanation.en?.trim()), `${prefix}: deduction explanation en required`);
  for (const chapter of caseItem.chapters) {
    assert(Boolean(chapter.titleEn?.trim()), `${chapter.id}: titleEn required`);
    assert(Boolean(chapter.summaryEn?.trim()), `${chapter.id}: summaryEn required`);
    for (const scene of chapter.scenes) {
      assert(Boolean(scene.titleEn?.trim()), `${scene.id}: titleEn required`);
      assert(Boolean(scene.settingEn?.trim()), `${scene.id}: settingEn required`);
      assert(Boolean(scene.hookEn?.trim()), `${scene.id}: hookEn required`);
      assert(Boolean(scene.clue.titleEn?.trim()), `${scene.clue.id}: titleEn required`);
      assert(Boolean(scene.clue.body.en?.trim()), `${scene.clue.id}: body en required`);
    }
  }
}

function assertJapaneseCase(caseItem: (typeof JEJAK_CASES)[number]) {
  const prefix = `${caseItem.id}`;
  assert(Boolean(caseItem.loglineJa?.trim()), `${prefix}: loglineJa required`);
  assert(Boolean(caseItem.settingJa?.trim()), `${prefix}: settingJa required`);
  assert(hasJapanese(caseItem.contentWarning), `${prefix}: content warning ja required`);
  for (const character of caseItem.characters) {
    assert(Boolean(character.roleJa?.trim()), `${character.id}: roleJa required`);
  }
  for (const note of caseItem.cultureNotes) {
    assert(Boolean(note.titleJa?.trim()), `${note.id}: titleJa required`);
    assert(hasJapanese(note.body), `${note.id}: body ja required`);
  }
  for (const item of caseItem.vocabulary) {
    assert(hasJapanese(item.gloss), `${item.term}: gloss ja required`);
  }
  for (const evidence of caseItem.evidence) {
    assert(Boolean(evidence.titleJa?.trim()), `${evidence.id}: titleJa required`);
    assert(hasJapanese(evidence.body), `${evidence.id}: body ja required`);
  }
  assert(Boolean(caseItem.deduction.promptJa?.trim()), `${prefix}: deduction promptJa required`);
  assert(hasJapanese(caseItem.deduction.explanation), `${prefix}: deduction explanation ja required`);
  for (const chapter of caseItem.chapters) {
    assert(Boolean(chapter.summaryJa?.trim()), `${chapter.id}: summaryJa required`);
    for (const scene of chapter.scenes) {
      assert(Boolean(scene.settingJa?.trim()), `${scene.id}: settingJa required`);
      assert(Boolean(scene.hookJa?.trim()), `${scene.id}: hookJa required`);
      assert(Boolean(scene.clue.titleJa?.trim()), `${scene.clue.id}: titleJa required`);
      assert(hasJapanese(scene.clue.body), `${scene.clue.id}: body ja required`);
      for (const line of scene.lines) {
        assert(hasJapanese(line.translation), `${line.id}: translation ja required`);
      }
      for (const exercise of scene.exercises) {
        assert(hasJapanese(exercise.explanation), `${exercise.id}: explanation ja required`);
      }
    }
  }
}

for (const caseItem of JEJAK_CASES) {
  assert(Boolean(caseItem.id), "case id is required");
  assert(Boolean(caseItem.slug), `${caseItem.id}: slug is required`);
  assert(caseItem.languageCode.length >= 2, `${caseItem.id}: languageCode is required`);
  assert(caseItem.chapters.length === 3, `${caseItem.id}: expected 3 chapters`);
  assert(caseItem.vocabulary.length >= 8, `${caseItem.id}: expected at least 8 vocabulary items`);
  assert(Boolean(caseItem.contentWarning.id && caseItem.contentWarning.en), `${caseItem.id}: content warning id/en required`);
  assert(Boolean(caseItem.deduction.answerId), `${caseItem.id}: deduction answer required`);

  const sceneIds = new Set<string>();
  const evidenceIds = new Set(caseItem.evidence.map((item) => item.id));
  let sceneCount = 0;
  let exerciseCount = 0;

  for (const chapter of caseItem.chapters) {
    assert(chapter.scenes.length === 3, `${caseItem.id}/${chapter.id}: expected 3 scenes`);
    for (const scene of chapter.scenes) {
      sceneCount += 1;
      assert(!sceneIds.has(scene.id), `${scene.id}: duplicate scene id`);
      sceneIds.add(scene.id);
      assert(scene.lines.length >= 3, `${scene.id}: expected at least 3 lines`);
      assert(scene.exercises.length >= 3, `${scene.id}: expected at least 3 exercises`);
      assert(Boolean(scene.clue.body.id && scene.clue.body.en), `${scene.id}: clue id/en required`);

      for (const line of scene.lines) {
        assert(Boolean(line.translation.id && line.translation.en), `${line.id}: translation id/en required`);
        if (caseItem.languageCode === "ja") {
          assert(Boolean(line.reading), `${line.id}: Japanese line needs kana reading`);
          assert(Boolean(line.romanization), `${line.id}: Japanese line needs Hepburn romanization`);
        }
      }

      for (const exercise of scene.exercises) {
        exerciseCount += 1;
        assert(!exerciseIds.has(exercise.id), `${exercise.id}: duplicate exercise id`);
        exerciseIds.add(exercise.id);
        assert(exercise.choices.length >= 2, `${exercise.id}: expected at least 2 choices`);
        const choiceIds = new Set(exercise.choices.map((choice) => choice.id));
        assert(choiceIds.size === exercise.choices.length, `${exercise.id}: duplicate choice id`);
        if (exercise.type === "ordering") {
          assert(Boolean(exercise.answerOrder?.length), `${exercise.id}: ordering answerOrder required`);
          for (const token of exercise.answerOrder ?? []) {
            assert(choiceIds.has(token), `${exercise.id}: answerOrder token ${token} missing`);
          }
        } else {
          assert(Boolean(exercise.answerId), `${exercise.id}: answerId required`);
          assert(Boolean(exercise.answerId && choiceIds.has(exercise.answerId)), `${exercise.id}: answerId missing from choices`);
        }
        assert(Boolean(exercise.explanation.id && exercise.explanation.en), `${exercise.id}: explanation id/en required`);
      }
    }
  }

  assert(sceneCount === 9, `${caseItem.id}: expected 9 scenes, found ${sceneCount}`);
  assert(exerciseCount >= 27, `${caseItem.id}: expected at least 27 exercises, found ${exerciseCount}`);
  assert(caseItem.evidence.length >= 3, `${caseItem.id}: expected at least 3 evidence cards`);
  for (const evidence of caseItem.evidence) {
    assert(sceneIds.has(evidence.sceneId), `${evidence.id}: unknown source scene`);
    assert(Boolean(evidence.body.id && evidence.body.en), `${evidence.id}: body id/en required`);
  }
  assert(caseItem.deduction.keyEvidenceIds.length === 2, `${caseItem.id}: expected exactly 2 key evidence cards`);
  for (const id of caseItem.deduction.keyEvidenceIds) {
    assert(evidenceIds.has(id), `${caseItem.id}: key evidence ${id} missing`);
  }
  assert(
    caseItem.deduction.timeline.length === caseItem.evidence.length,
    `${caseItem.id}: timeline should include every evidence card`,
  );
  for (const id of caseItem.deduction.timeline) {
    assert(evidenceIds.has(id), `${caseItem.id}: timeline evidence ${id} missing`);
  }
  assertEnglishCase(caseItem);
  if (caseItem.languageCode === "ja") {
    assertJapaneseCase(caseItem);
  }
  assert(
    caseItem.deduction.options.some((option) => option.id === caseItem.deduction.answerId),
    `${caseItem.id}: deduction answer missing from options`,
  );
}

if (errors > 0) {
  console.error(`\nJejak validation failed: ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `Jejak validation passed: ${JEJAK_CASES.length} case(s), ${JEJAK_CASES.reduce((sum, item) => sum + item.chapters.reduce((n, chapter) => n + chapter.scenes.length, 0), 0)} scenes, ${exerciseIds.size} exercises.`,
);
