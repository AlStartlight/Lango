import { toTextLocale } from "@/lib/i18n/locales";

export interface JejakCopy {
  title: string;
  tagline: string;
  beta: string;
  backToMap: string;
  archive: string;
  caseFile: string;
  activeFile: string;
  startFile: string;
  continueFile: string;
  chapter: string;
  chapters: string;
  scene: string;
  scenes: string;
  completed: string;
  locked: string;
  minutes: string;
  hearts: string;
  streak: string;
  xp: string;
  level: string;
  dailyQuests: string;
  claim: string;
  claimed: string;
  reward: string;
  noArchive: string;
  noArchiveBody: string;
  pilotUnavailable: string;
  changeLanguage: string;
  availability: string;
  available: string;
  comingSoon: string;
  progress: string;
  clues: string;
  evidence: string;
  openFile: string;
  nextScene: string;
  previousScene: string;
  finishScene: string;
  finishFile: string;
  correct: string;
  incorrect: string;
  explanation: string;
  continueLabel: string;
  retry: string;
  calmMode: string;
  heartsEmpty: string;
  heartRegen: string;
  questScene: string;
  questCorrect: string;
  questReview: string;
  questSceneBody: string;
  questCorrectBody: string;
  questReviewBody: string;
  deduction: string;
  deductionIntro: string;
  timeline: string;
  timelineHint: string;
  keyEvidence: string;
  keyEvidenceHint: string;
  conclusion: string;
  submitDeduction: string;
  deductionCorrect: string;
  deductionWrong: string;
  stars: string;
  caseComplete: string;
  caseCompleteBody: string;
  backToJejak: string;
  contentWarning: string;
  readAloud: string;
  stop: string;
  romanization: string;
  translation: string;
  vocabulary: string;
  close: string;
  sceneProgress: string;
  reset: string;
  chooseTokens: string;
  answer: string;
  story: string;
  practice: string;
  clueUnlocked: string;
  evidenceBoard: string;
  finishAllScenes: string;
  lockedChapter: string;
  lockedScene: string;
  openCase: string;
  reviewNote: string;
  audioUnavailable: string;
  answerSaveError: string;
  progressSaveError: string;
  questClaimError: string;
  deductionSaveError: string;
  skills: Record<string, string>;
}

const EN: JejakCopy = {
  title: "City Trail",
  tagline: "Urban legends. Real language. One clue at a time.",
  beta: "Beta · original pilot",
  backToMap: "Back to map",
  archive: "City Archive",
  caseFile: "Case file",
  activeFile: "Active file",
  startFile: "Open the file",
  continueFile: "Continue the file",
  chapter: "Chapter",
  chapters: "chapters",
  scene: "Scene",
  scenes: "scenes",
  completed: "Completed",
  locked: "Locked",
  minutes: "min",
  hearts: "Hearts",
  streak: "Streak",
  xp: "XP",
  level: "Level",
  dailyQuests: "Daily traces",
  claim: "Claim",
  claimed: "Claimed",
  reward: "reward",
  noArchive: "Your archive is still empty.",
  noArchiveBody:
    "Finish a case to collect its seal, evidence cards and cultural notes.",
  pilotUnavailable:
    "City Trail is currently available for Japanese (N5). Switch your learning language to Japanese to open the pilot.",
  changeLanguage: "Change learning language",
  availability: "Available archives",
  available: "Available",
  comingSoon: "Coming soon",
  progress: "Progress",
  clues: "clues",
  evidence: "evidence",
  openFile: "Open file",
  nextScene: "Next scene",
  previousScene: "Previous scene",
  finishScene: "Finish scene",
  finishFile: "Finish case",
  correct: "Correct",
  incorrect: "Not quite",
  explanation: "Why",
  continueLabel: "Continue",
  retry: "Try again",
  calmMode: "Calm practice",
  heartsEmpty:
    "Your hearts are empty. You can continue in Calm Practice: story progress is saved, but no XP or league points.",
  heartRegen: "A heart returns every 30 minutes.",
  questScene: "Finish one scene",
  questCorrect: "Answer 8 questions correctly",
  questReview: "Review 5 cards",
  questSceneBody: "Any City Trail scene counts.",
  questCorrectBody: "First or repeat attempts count today.",
  questReviewBody: "Open the Word Vault and review five due cards.",
  deduction: "Evidence board",
  deductionIntro:
    "Put the evidence in order, choose the two key pieces, then make your conclusion.",
  timeline: "Timeline",
  timelineHint: "Tap the cards in the order the events happened.",
  keyEvidence: "Key evidence",
  keyEvidenceHint: "Choose exactly two cards that support your conclusion.",
  conclusion: "Conclusion",
  submitDeduction: "Seal the case",
  deductionCorrect: "The seal is yours.",
  deductionWrong: "The evidence does not quite fit yet.",
  stars: "stars",
  caseComplete: "Case sealed",
  caseCompleteBody:
    "You finished the pilot case. The archive is ready for the next story.",
  backToJejak: "Back to City Trail",
  contentWarning: "Content note",
  readAloud: "Read aloud",
  stop: "Stop",
  romanization: "Romanization",
  translation: "Translation",
  vocabulary: "Vocabulary",
  close: "Close",
  sceneProgress: "Scene progress",
  reset: "Reset",
  chooseTokens: "Tap the words in the correct order.",
  answer: "Answer",
  story: "Story",
  practice: "Practice",
  clueUnlocked: "Clue collected",
  evidenceBoard: "Open evidence board",
  finishAllScenes: "Finish all nine scenes to open the evidence board.",
  lockedChapter: "Finish the previous chapter first.",
  lockedScene: "Finish the previous scene first.",
  openCase: "Open case",
  reviewNote:
    "Pilot content is in beta. Native-language, cultural and pedagogy review are pending.",
  audioUnavailable: "Audio is not available yet. You can still read the text.",
  answerSaveError: "The answer could not be evaluated. Please try again.",
  progressSaveError: "Progress could not be saved. Please try again.",
  questClaimError: "The reward could not be claimed yet. Please try again.",
  deductionSaveError: "The deduction could not be evaluated. Please try again.",
  skills: {
    reading: "Reading",
    listening: "Listening",
    vocabulary: "Vocabulary",
    grammar: "Grammar",
    inference: "Inference",
  },
};

const ID: JejakCopy = {
  ...EN,
  tagline: "Urban legend. Bahasa nyata. Satu petunjuk setiap kali.",
  beta: "Beta · pilot original",
  backToMap: "Kembali ke peta",
  archive: "Arsip Kota",
  caseFile: "Berkas",
  activeFile: "Berkas aktif",
  startFile: "Buka berkas",
  continueFile: "Lanjutkan berkas",
  chapter: "Bab",
  chapters: "bab",
  scene: "Adegan",
  scenes: "adegan",
  completed: "Selesai",
  locked: "Terkunci",
  minutes: "menit",
  hearts: "Nyawa",
  streak: "Streak",
  dailyQuests: "Jejak Harian",
  claim: "Klaim",
  claimed: "Sudah diklaim",
  reward: "hadiah",
  noArchive: "Arsipmu masih kosong.",
  noArchiveBody:
    "Selesaikan satu Berkas untuk mengumpulkan segel, kartu bukti, dan catatan budaya.",
  pilotUnavailable:
    "Jejak Kota saat ini tersedia untuk bahasa Jepang (N5). Ganti bahasa belajar ke Jepang untuk membuka pilot.",
  changeLanguage: "Ganti bahasa belajar",
  availability: "Arsip tersedia",
  available: "Tersedia",
  comingSoon: "Segera",
  progress: "Progres",
  clues: "petunjuk",
  evidence: "bukti",
  openFile: "Buka berkas",
  nextScene: "Adegan berikutnya",
  previousScene: "Adegan sebelumnya",
  finishScene: "Selesaikan adegan",
  finishFile: "Selesaikan berkas",
  correct: "Benar",
  incorrect: "Belum tepat",
  explanation: "Kenapa",
  continueLabel: "Lanjut",
  retry: "Coba lagi",
  calmMode: "Latihan Tenang",
  heartsEmpty:
    "Nyawa habis. Kamu bisa lanjut di Latihan Tenang: progres cerita tetap tersimpan, tetapi tidak ada XP atau poin liga.",
  heartRegen: "Satu nyawa pulih setiap 30 menit.",
  questScene: "Selesaikan 1 adegan",
  questCorrect: "Jawab 8 soal dengan benar",
  questReview: "Review 5 kartu",
  questSceneBody: "Adegan Jejak Kota mana pun dihitung.",
  questCorrectBody: "Percobaan pertama atau ulangan hari ini dihitung.",
  questReviewBody: "Buka Brankas Kata dan review lima kartu yang jatuh tempo.",
  deduction: "Papan Bukti",
  deductionIntro:
    "Susun bukti, pilih dua bukti kunci, lalu ambil kesimpulan.",
  timeline: "Garis waktu",
  timelineHint: "Ketuk kartu sesuai urutan kejadian.",
  keyEvidence: "Bukti kunci",
  keyEvidenceHint: "Pilih tepat dua kartu yang mendukung kesimpulanmu.",
  conclusion: "Kesimpulan",
  submitDeduction: "Segel berkas",
  deductionCorrect: "Segelnya milikmu.",
  deductionWrong: "Buktinya belum cukup pas.",
  stars: "bintang",
  caseComplete: "Berkas disegel",
  caseCompleteBody:
    "Kamu menyelesaikan Berkas pilot. Arsip siap untuk cerita berikutnya.",
  backToJejak: "Kembali ke Jejak Kota",
  contentWarning: "Catatan konten",
  readAloud: "Bacakan",
  stop: "Berhenti",
  romanization: "Romanisasi",
  translation: "Terjemahan",
  vocabulary: "Kosakata",
  close: "Tutup",
  sceneProgress: "Progres adegan",
  reset: "Atur ulang",
  chooseTokens: "Ketuk kata sesuai urutan yang benar.",
  answer: "Jawaban",
  story: "Cerita",
  practice: "Latihan",
  clueUnlocked: "Petunjuk terkumpul",
  evidenceBoard: "Buka Papan Bukti",
  finishAllScenes: "Selesaikan sembilan adegan untuk membuka Papan Bukti.",
  lockedChapter: "Selesaikan bab sebelumnya dulu.",
  lockedScene: "Selesaikan adegan sebelumnya dulu.",
  openCase: "Buka berkas",
  reviewNote:
    "Konten pilot masih beta. Review bahasa, budaya, dan pedagogi belum selesai.",
  audioUnavailable: "Audio belum tersedia. Teks tetap bisa dibaca.",
  answerSaveError: "Jawaban belum bisa dinilai. Silakan coba lagi.",
  progressSaveError: "Progres belum tersimpan. Silakan coba lagi.",
  questClaimError: "Belum bisa mengklaim. Silakan coba lagi.",
  deductionSaveError: "Deduksi belum bisa dinilai. Silakan coba lagi.",
  skills: {
    reading: "Membaca",
    listening: "Menyimak",
    vocabulary: "Kosakata",
    grammar: "Tata bahasa",
    inference: "Inferensi",
  },
};

const JA: JejakCopy = {
  ...EN,
  title: "街の足跡",
  tagline: "都市伝説を、実際の言葉で。手がかりをひとつずつ。",
  beta: "ベータ · オリジナル・パイロット",
  backToMap: "マップに戻る",
  archive: "街のアーカイブ",
  caseFile: "ファイル",
  activeFile: "進行中のファイル",
  startFile: "ファイルを開く",
  continueFile: "ファイルを続ける",
  chapter: "章",
  chapters: "章",
  scene: "シーン",
  scenes: "シーン",
  completed: "完了",
  locked: "ロック中",
  minutes: "分",
  hearts: "ハート",
  streak: "連続記録",
  xp: "XP",
  level: "レベル",
  dailyQuests: "今日の足跡",
  claim: "受け取る",
  claimed: "受け取り済み",
  reward: "報酬",
  noArchive: "アーカイブはまだ空です。",
  noArchiveBody: "ファイルを完了すると、印章・証拠カード・文化ノートが集まります。",
  pilotUnavailable:
    "街の足跡は現在、日本語（N5）で利用できます。学習言語を日本語に切り替えてください。",
  changeLanguage: "学習言語を変更",
  availability: "利用できるアーカイブ",
  available: "利用可能",
  comingSoon: "準備中",
  progress: "進捗",
  clues: "手がかり",
  evidence: "証拠",
  openFile: "ファイルを開く",
  nextScene: "次のシーン",
  previousScene: "前のシーン",
  finishScene: "シーンを終える",
  finishFile: "ファイルを終える",
  correct: "正解",
  incorrect: "おしい",
  explanation: "理由",
  continueLabel: "次へ",
  retry: "もう一度",
  calmMode: "静かな練習",
  heartsEmpty:
    "ハートがなくなりました。静かな練習では物語の進捗は保存されますが、XPとリーグポイントは入りません。",
  heartRegen: "ハートは30分ごとに1つ回復します。",
  questScene: "シーンを1つ完了",
  questCorrect: "8問正解する",
  questReview: "カードを5枚復習",
  questSceneBody: "街の足跡のシーンならどれでも数えます。",
  questCorrectBody: "今日の初回・再挑戦の正解が数えます。",
  questReviewBody: "単語庫を開いて期限のカードを5枚復習します。",
  deduction: "証拠ボード",
  deductionIntro: "証拠を並べ、重要な2枚を選び、結論を出します。",
  timeline: "時系列",
  timelineHint: "出来事の順番にカードをタップしてください。",
  keyEvidence: "重要な証拠",
  keyEvidenceHint: "結論を支えるカードを2枚だけ選んでください。",
  conclusion: "結論",
  submitDeduction: "ファイルに印章を押す",
  deductionCorrect: "印章はあなたのものです。",
  deductionWrong: "証拠がまだ少し足りません。",
  stars: "星",
  caseComplete: "ファイル完了",
  caseCompleteBody: "パイロットファイルを完了しました。次の物語の準備ができました。",
  backToJejak: "街の足跡に戻る",
  contentWarning: "コンテンツ注意",
  readAloud: "読み上げ",
  stop: "停止",
  romanization: "ローマ字",
  translation: "翻訳",
  vocabulary: "語彙",
  close: "閉じる",
  sceneProgress: "シーンの進捗",
  reset: "リセット",
  chooseTokens: "正しい順番で言葉をタップしてください。",
  answer: "答え",
  story: "物語",
  practice: "練習",
  clueUnlocked: "手がかりを入手",
  evidenceBoard: "証拠ボードを開く",
  finishAllScenes: "9つのシーンを完了すると証拠ボードが開きます。",
  lockedChapter: "前の章を先に完了してください。",
  lockedScene: "前のシーンを先に完了してください。",
  openCase: "ファイルを開く",
  reviewNote: "パイロットコンテンツはベータです。言語・文化・教育のレビューは未完了です。",
  audioUnavailable: "音声はまだ利用できません。テキストは読めます。",
  answerSaveError: "答えを判定できませんでした。もう一度お試しください。",
  progressSaveError: "進捗を保存できませんでした。もう一度お試しください。",
  questClaimError: "まだ報酬を受け取れません。もう一度お試しください。",
  deductionSaveError: "推理を判定できませんでした。もう一度お試しください。",
  skills: {
    reading: "読解",
    listening: "聴解",
    vocabulary: "語彙",
    grammar: "文法",
    inference: "推論",
  },
};

export function jejakCopy(locale: string): JejakCopy {
  if (locale === "id") return ID;
  if (locale === "ja" || locale === "jp") return JA;
  return EN;
}

/**
 * Selects an authored Jejak metadata string by UI locale. The case content
 * stores Indonesian as the base value plus explicit English and Japanese
 * variants; every other UI locale resolves to English.
 */
export function pickJejakField(
  value: { id: string; en?: string; ja?: string },
  locale: string,
): string {
  const textLocale = toTextLocale(locale);
  if (textLocale === "ja") return value.ja?.trim() || value.id;
  if (textLocale === "id") return value.id;
  return value.en?.trim() || value.id;
}
