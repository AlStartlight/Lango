import { fillTemplate } from "@/lib/i18n/format";

export interface ExpeditionCopy {
  // Navigation & chrome
  map: string;
  jejak: string;
  jejakTip: string;
  interactive: string;
  practice: string;
  vault: string;
  results: string;
  library: string;
  leaderboard: string;
  store: string;
  survival: string;
  visaKerja: string;
  visaKerjaTip: string;
  speaking: string;
  speakingTip: string;
  passport: string;
  adventurer: string;
  shellTip: string;
  survivalTip: string;
  menu: string;
  close: string;
  level: string;
  profile: string;
  verifyBanner: string;
  streakDays: string;
  xp: string;
  hearts: string;
  dailyTarget: string;
  // Common
  seeAll: string;
  locked: string;
  completed: string;
  inProgress: string;
  newLabel: string;
  minutes: string;
  episodes: string;
  scenes: string;
  words: string;
  readers: string;
  start: string;
  continueLabel: string;
  back: string;
  // Dashboard
  welcomeTitle: string;
  welcomeIntro: string;
  expeditionTag: string;
  bonusXp: string;
  chapterPerfect: string;
  continueJourney: string;
  targetLevel: string;
  journeyProgress: string;
  interactivePhase: string;
  practiceDialog: string;
  startNow: string;
  storyMap: string;
  mapTitle: string;
  stars: string;
  completedBadge: string;
  lockedBadge: string;
  activeMission: string;
  activeMissionDesc: string;
  startStory: string;
  bossExam: string;
  bossDesc: string;
  tipTitle: string;
  tipBody: string;
  viewGuide: string;
  currentLocation: string;
  dailyQuests: string;
  timeLeft: string;
  questRead: string;
  questWords: string;
  questXp: string;
  claimXp: string;
  dailyChest: string;
  dailyChestDesc: string;
  viewContents: string;
  vocabVault: string;
  mastered: string;
  testMemory: string;
  reviewDue: string;
  quickReview: string;
  league: string;
  leagueZone: string;
  top10: string;
  you: string;
  viewRanking: string;
  studyBuddies: string;
  invite: string;
  seeGuide: string;
  // Library
  searchPlaceholder: string;
  search: string;
  targetLanguage: string;
  customize: string;
  allLevels: string;
  beginner: string;
  intermediate: string;
  advanced: string;
  shortStories: string;
  rpg: string;
  featured: string;
  recommendedFor: string;
  episodeCount: string;
  newWords: string;
  rating: string;
  nativeAudio: string;
  audioSpeed: string;
  synopsis: string;
  startReading: string;
  cityAdventures: string;
  mysteries: string;
  complete: string;
  audioImmersive: string;
  quizLanguage: string;
  myCollection: string;
  readingNow: string;
  chapterOf: string;
  continueReading: string;
  savedLater: string;
  readingStats: string;
  completedStat: string;
  inProgressStat: string;
  notOpenedStat: string;
  sentencesRead: string;
  badges: string;
  weeklyChallenge: string;
  weeklyChallengeBody: string;
  joinChallenge: string;
  // Reader
  partOf: string;
  minutesLeft: string;
  listenTapWord: string;
  subtitle: string;
  storyBackdrop: string;
  choosePath: string;
  choosePathDesc: string;
  relationship: string;
  hint: string;
  saveSentence: string;
  practicePronunciation: string;
  grammarSpotlight: string;
  understanding: string;
  wordNotebook: string;
  savedWords: string;
  testFlashcards: string;
  missionProgress: string;
  missionDesc: string;
  nextChapter: string;
  line: string;
  of: string;
  checkpoint: string;
  finishScene: string;
  explanation: string;
  correct: string;
  incorrect: string;
  answer: string;
  completedTitle: string;
  xpEarned: string;
  streakLabel: string;
  nextScene: string;
  backToLibrary: string;
  addToReview: string;
  noVocab: string;
  // Episode journey & unlocks
  episodeJourney: string;
  partProgress: string;
  storySteps: string;
  episodeUnlocked: string;
  episodeUnlockedBody: string;
  episodeCompleteTitle: string;
  episodeCompleteBody: string;
  episodeLocked: string;
  lockedEpisode: string;
  unlockRequirement: string;
  unlockHint: string;
  nextEpisode: string;
  previousEpisode: string;
  openEpisode: string;
  studyToUnlock: string;
  lockedEpisodeBody: string;
  startEpisode: string;
  continueEpisode: string;
  openNextEpisode: string;
  readingJourney: string;
  episodeNo: string;
  // Practice
  practiceTitle: string;
  questionOf: string;
  accuracy: string;
  avgTime: string;
  chooseCorrect: string;
  keyboardHint: string;
  contextual: string;
  romaji: string;
  audioClip: string;
  playSlow: string;
  correctTitle: string;
  tryAgainTitle: string;
  combo: string;
  difficulty: string;
  nextQuestion: string;
  finish: string;
  resultsTitle: string;
  resultsBody: string;
  retry: string;
  backToMap: string;
  noQuestions: string;
  noQuestionsBody: string;
  // Cambridge pathway
  cambridgeTitle: string;
  cambridgeSubtitle: string;
  cambridgeStage: string;
  cambridgeFocus: string;
  cambridgeObjectives: string;
  cambridgeAssessment: string;
  cambridgeOfficial: string;
  cambridgeAligned: string;
  cambridgeSyllabus: string;
  cambridgeDisclaimerTitle: string;
  // Leaderboard
  leaderboardTitle: string;
  leaderboardSubtitle: string;
  rank: string;
  explorer: string;
  yourRank: string;
  leagueEmpty: string;
  // Store
  storeTitle: string;
  storeSubtitle: string;
  comingSoon: string;
  comingSoonBody: string;
  xpBalance: string;
  storeAvatar: string;
  storeFreeze: string;
  storeTheme: string;
  storeChest: string;
  open: string;
}

const EN: ExpeditionCopy = {
  map: "Adventure Map",
  jejak: "Jejak Kota",
  jejakTip: "Urban legend cases",
  interactive: "Interactive Story",
  practice: "Practice & Quiz",
  vault: "Word Vault",
  results: "Results & Evaluation",
  library: "Story Library",
  leaderboard: "Leaderboard",
  store: "Avatar & Reward Shop",
  survival: "Survival & Trial",
  passport: "Passport",
  visaKerja: "Work Visa",
  visaKerjaTip: "Interview practice",
  speaking: "Speaking Room",
  speakingTip: "Voice conversation practice",
  adventurer: "Active Adventurer",
  shellTip: "Finish one more chapter today to unlock the mystery chest!",
  survivalTip: "Focused drill",
  menu: "Menu",
  close: "Close",
  level: "Level",
  profile: "Profile",
  verifyBanner: "Verify your email to secure your expedition progress.",
  streakDays: "days",
  xp: "XP",
  hearts: "Hearts",
  dailyTarget: "Daily goal",
  seeAll: "See all",
  locked: "Locked",
  completed: "Completed",
  inProgress: "In progress",
  newLabel: "New",
  minutes: "min",
  episodes: "episodes",
  scenes: "scenes",
  words: "words",
  readers: "readers",
  start: "Start",
  continueLabel: "Continue",
  back: "Back",
  welcomeTitle: "Welcome back, {name}!",
  welcomeIntro: "Ready to continue your expedition through {world}? Lango the chameleon has prepared today's field journal!",
  expeditionTag: "{world} expedition · Session {session}",
  bonusXp: "Morning XP bonus (+15%)",
  chapterPerfect: "Previous chapter perfected",
  continueJourney: "Continue the journey",
  targetLevel: "Target level {level}",
  journeyProgress: "Journey progress",
  interactivePhase: "Interactive phase",
  practiceDialog: "Situational dialogue drill · {count} new words",
  startNow: "Start story now",
  storyMap: "Story trail",
  mapTitle: "{arc} route",
  stars: "{count} stars",
  completedBadge: "Completed",
  lockedBadge: "Locked",
  activeMission: "Today's active mission",
  activeMissionDesc: "Practice greetings and casual introductions.",
  startStory: "Start story",
  bossExam: "Region final exam",
  bossDesc: "Festival challenge evaluation",
  tipTitle: "Explorer tip",
  tipBody: "Listen to the pronunciation before choosing a reply at the station!",
  viewGuide: "View guide",
  currentLocation: "Current location",
  dailyQuests: "Daily quests",
  timeLeft: "{time} left",
  questRead: "Read 1 story chapter",
  questWords: "Learn 5 new words",
  questXp: "Earn 50 daily XP",
  claimXp: "+{xp} XP claimed",
  dailyChest: "Daily reward chest",
  dailyChestDesc: "Finish every quest to open it",
  viewContents: "View contents",
  vocabVault: "Word vault",
  mastered: "{count} words mastered",
  testMemory: "Test memory ({count})",
  reviewDue: "Needs review: {count} cards",
  quickReview: "Quick review",
  league: "Emerald Explorer League",
  leagueZone: "Promotion zone · Diamond division",
  top10: "Top 10",
  you: "You ({name})",
  viewRanking: "View full league ranking",
  studyBuddies: "Study buddies",
  invite: "Invite a friend",
  seeGuide: "See guide",
  searchPlaceholder: "Search stories, topics, or vocabulary...",
  search: "Search",
  targetLanguage: "Target language",
  customize: "Customize",
  allLevels: "All levels",
  beginner: "Beginner (A1–A2)",
  intermediate: "Intermediate (B1–B2)",
  advanced: "Advanced (C1)",
  shortStories: "Short stories (5 min)",
  rpg: "RPG adventures",
  featured: "Featured story of the week",
  recommendedFor: "Recommended for your level ({level})",
  episodeCount: "{count} episodes",
  newWords: "{count} new words",
  rating: "{rating} rating",
  nativeAudio: "Narrated by native speakers",
  audioSpeed: "Playback speed adjustable (0.8x–1.2x)",
  synopsis: "View synopsis",
  startReading: "Start chapter 1",
  cityAdventures: "City & everyday adventures",
  mysteries: "Mysteries & legendary exploration",
  complete: "{percent}% complete",
  audioImmersive: "Immersive audio",
  quizLanguage: "Language quiz",
  myCollection: "My story collection",
  readingNow: "Currently reading",
  chapterOf: "Chapter {chapter} of {total}",
  continueReading: "Continue reading",
  savedLater: "Saved for later",
  readingStats: "Reading stats",
  completedStat: "Completed",
  inProgressStat: "In progress",
  notOpenedStat: "Not opened",
  sentencesRead: "Sentences explored",
  badges: "Badges earned",
  weeklyChallenge: "Weekend storytelling marathon",
  weeklyChallengeBody: "Finish a legendary tale and earn 200 bonus XP plus a mystery explorer badge!",
  joinChallenge: "Join challenge",
  partOf: "Part {part} of {total}",
  minutesLeft: "{count} min left",
  listenTapWord: "Listen & tap a word",
  subtitle: "Subtitles",
  storyBackdrop: "Story backdrop",
  choosePath: "Choose your story path",
  choosePathDesc: "Decide how your adventure unfolds",
  relationship: "bond",
  hint: "Ask Lango for a hint",
  saveSentence: "Save sentence",
  practicePronunciation: "Practice pronunciation",
  grammarSpotlight: "Language spotlight",
  understanding: "Understanding level",
  wordNotebook: "Word notebook",
  savedWords: "{count} saved",
  testFlashcards: "Test flashcards",
  missionProgress: "Conversation mission",
  missionDesc: "Pick an answer to unlock the bonus clue!",
  nextChapter: "Continue story",
  line: "Line",
  of: "of",
  checkpoint: "Story checkpoint",
  finishScene: "Finish scene",
  explanation: "Lango explanation",
  correct: "Correct!",
  incorrect: "Not quite",
  answer: "Answer",
  completedTitle: "Scene complete!",
  xpEarned: "+{xp} XP earned",
  streakLabel: "{count}-day streak",
  nextScene: "Next scene",
  backToLibrary: "Back to library",
  addToReview: "Add to review",
  noVocab: "New words appear here as you read.",
  episodeJourney: "Episode journey",
  partProgress: "Part {done} of {total}",
  storySteps: "Story steps",
  episodeUnlocked: "New episode unlocked!",
  episodeUnlockedBody: "{episode} is open. Keep the story going?",
  episodeCompleteTitle: "Episode complete!",
  episodeCompleteBody: "You finished every scene of {episode}.",
  episodeLocked: "Episode locked",
  lockedEpisode: "Locked",
  unlockRequirement: "Read {remaining} more part(s) of {episode} to open this episode.",
  unlockHint: "Keep reading {episode} — {remaining} part(s) to unlock.",
  nextEpisode: "Next episode",
  previousEpisode: "Previous episode",
  openEpisode: "Open episode",
  studyToUnlock: "Study to unlock",
  lockedEpisodeBody: "This episode is not open yet. Finish the previous episode to continue the story.",
  startEpisode: "Start episode",
  continueEpisode: "Continue episode",
  openNextEpisode: "Open next episode",
  readingJourney: "Reading journey",
  episodeNo: "Episode {number}",
  practiceTitle: "Practice & quiz",
  questionOf: "Question {current} of {total}",
  accuracy: "Quiz accuracy",
  avgTime: "Average time",
  chooseCorrect: "Choose the correct option",
  keyboardHint: "Use the A, B, C, or D keys",
  contextual: "Contextual dialogue challenge",
  romaji: "Romaji",
  audioClip: "Dialogue audio clip",
  playSlow: "Play 0.8x",
  correctTitle: "Excellent! Correct answer!",
  tryAgainTitle: "Almost! Check the explanation",
  combo: "Combo {count}x streak",
  difficulty: "Difficulty",
  nextQuestion: "Next question",
  finish: "Finish quiz",
  resultsTitle: "Quiz complete!",
  resultsBody: "You answered {correct} of {total} questions correctly.",
  retry: "Try again",
  backToMap: "Back to the map",
  noQuestions: "No quiz questions yet",
  noQuestionsBody: "Read a scene first so Lango can build a quiz for you.",
  cambridgeTitle: "Cambridge pathway",
  cambridgeSubtitle: "Story practice mapped to Cambridge stages and skills.",
  cambridgeStage: "Cambridge stage",
  cambridgeFocus: "Focus for this language",
  cambridgeObjectives: "Learning objectives",
  cambridgeAssessment: "Checkpoint",
  cambridgeOfficial: "Official Cambridge syllabus",
  cambridgeAligned: "CEFR-aligned pathway",
  cambridgeSyllabus: "Syllabus",
  cambridgeDisclaimerTitle: "About this pathway",
  leaderboardTitle: "Explorer league",
  leaderboardSubtitle: "Every scene you read lifts your rank.",
  rank: "Rank",
  explorer: "Explorer",
  yourRank: "Your rank",
  leagueEmpty: "The league board is waiting for its first explorers.",
  storeTitle: "Avatar & reward shop",
  storeSubtitle: "Trade the XP you earn for explorer gear.",
  comingSoon: "Opening soon",
  comingSoonBody: "The shop is being packed with outfits, themes, and reward chests. Keep exploring and your XP will be ready.",
  xpBalance: "XP balance",
  storeAvatar: "Explorer outfit",
  storeFreeze: "Streak shield",
  storeTheme: "Journey theme",
  storeChest: "Mystery chest",
  open: "Open",
};

const ID: ExpeditionCopy = {
  ...EN,
  map: "Peta Petualangan",
  jejak: "Jejak Kota",
  jejakTip: "Berkas urban legend",
  interactive: "Cerita Interaktif",
  practice: "Latihan & Kuis",
  vault: "Brankas Kata",
  results: "Hasil & Evaluasi",
  library: "Perpustakaan Cerita",
  leaderboard: "Papan Peringkat",
  store: "Toko Avatar & Hadiah",
  survival: "Survival & Trial",
  passport: "Paspor",
  visaKerja: "Visa Kerja",
  visaKerjaTip: "Latihan wawancara",
  speaking: "Ruang Bicara",
  speakingTip: "Latihan percakapan suara",
  adventurer: "Petualang Aktif",
  shellTip: "Selesaikan 1 bab lagi hari ini untuk membuka peti misteri!",
  survivalTip: "Latihan fokus",
  menu: "Menu",
  close: "Tutup",
  level: "Level",
  profile: "Profil",
  verifyBanner: "Verifikasi email untuk mengamankan progres ekspedisimu.",
  streakDays: "Hari",
  hearts: "Nyawa",
  dailyTarget: "Target Harian",
  seeAll: "Lihat Semua",
  locked: "Terkunci",
  completed: "Selesai",
  inProgress: "Berlangsung",
  newLabel: "Baru",
  minutes: "menit",
  episodes: "Episode",
  scenes: "Scene",
  words: "Kosakata",
  readers: "Pembaca",
  start: "Mulai",
  continueLabel: "Lanjutkan",
  back: "Kembali",
  welcomeTitle: "Selamat Datang Kembali, {name}!",
  welcomeIntro: "Siap melanjutkan petualangan di {world}? Lango sang bunglon telah menyiapkan jurnal ekspedisimu hari ini!",
  expeditionTag: "Ekspedisi {world} · Sesi {session}",
  bonusXp: "Bonus XP Pagi Aktif (+15%)",
  chapterPerfect: "Bab sebelumnya selesai sempurna",
  continueJourney: "Lanjutkan Perjalanan",
  targetLevel: "Target Level {level}",
  journeyProgress: "Perjalanan bab",
  interactivePhase: "Fase interaktif",
  practiceDialog: "Latihan Dialog Situasional · {count} Kosakata Baru",
  startNow: "Mulai Cerita Sekarang",
  storyMap: "Peta Alur Cerita",
  mapTitle: "Rute {arc}",
  stars: "{count} Bintang",
  completedBadge: "Selesai",
  lockedBadge: "Terkunci",
  activeMission: "Misi Aktif Hari Ini",
  activeMissionDesc: "Latih percakapan sapaan dan perkenalan kasual.",
  startStory: "Mulai Cerita",
  bossExam: "Ujian Akhir Wilayah",
  bossDesc: "Evaluasi: Tantangan Festival",
  tipTitle: "Tips Belajar",
  tipBody: "Dengarkan intonasi pelafalan sebelum memilih kalimat balasan di stasiun!",
  viewGuide: "Lihat Panduan",
  currentLocation: "Lokasi Saat Ini",
  dailyQuests: "Misi Harian",
  timeLeft: "{time} tersisa",
  questRead: "Baca 1 bab cerita",
  questWords: "Pelajari 5 kata baru",
  questXp: "Raih 50 XP Harian",
  claimXp: "+{xp} XP Diklaim",
  dailyChest: "Peti Hadiah Harian",
  dailyChestDesc: "Selesaikan semua misi untuk membuka",
  viewContents: "Lihat Isi",
  vocabVault: "Brankas Kata",
  mastered: "{count} Kosakata Dikuasai",
  testMemory: "Uji Hafalan ({count})",
  reviewDue: "Perlu ditinjau ulang: {count} kartu",
  quickReview: "Ulas Cepat",
  league: "Liga Penjelajah Zamrud",
  leagueZone: "Zona Promosi · Divisi Berlian",
  top10: "Top 10",
  you: "Kamu ({name})",
  viewRanking: "Lihat Seluruh Peringkat Liga",
  studyBuddies: "Teman Belajar",
  invite: "Undang Teman",
  seeGuide: "Lihat Panduan",
  searchPlaceholder: "Cari cerita, topik, atau kata kunci kosakata...",
  search: "Cari",
  targetLanguage: "Bahasa Target",
  customize: "Kustomisasi",
  allLevels: "Semua Tingkat",
  beginner: "Pemula (A1–A2)",
  intermediate: "Menengah (B1–B2)",
  advanced: "Mahir (C1)",
  shortStories: "Cerita Pendek (5 mnt)",
  rpg: "Petualangan RPG",
  featured: "Cerita Unggulan Minggu Ini",
  recommendedFor: "Direkomendasikan untuk Level Anda ({level})",
  episodeCount: "{count} Episode",
  newWords: "{count} Kata Baru",
  rating: "{rating} rating",
  nativeAudio: "Dilengkapi Sulih Suara Penutur Asli",
  audioSpeed: "Kecepatan audio dapat disesuaikan (0.8x–1.2x)",
  synopsis: "Lihat Sinopsis",
  startReading: "Mulai Baca Bab 1",
  cityAdventures: "Petualangan Kota & Sehari-hari",
  mysteries: "Misteri & Eksplorasi Legenda",
  complete: "{percent}% Selesai",
  audioImmersive: "Audio Imersif",
  quizLanguage: "Kuis Tata Bahasa",
  myCollection: "Koleksi Cerita Saya",
  readingNow: "Sedang dibaca",
  chapterOf: "Bab {chapter} dari {total}",
  continueReading: "Lanjutkan Membaca",
  savedLater: "Disimpan untuk Nanti",
  readingStats: "Statistik Membaca",
  completedStat: "Selesai",
  inProgressStat: "Berlangsung",
  notOpenedStat: "Belum Dibuka",
  sentencesRead: "Kalimat Dipelajari",
  badges: "Lencana Diraih",
  weeklyChallenge: "Maraton Dongeng Rakyat",
  weeklyChallengeBody: "Selesaikan cerita legenda dan dapatkan 200 XP ekstra beserta lencana petualang mistis!",
  joinChallenge: "Ikuti Tantangan",
  partOf: "Bagian {part} dari {total}",
  minutesLeft: "{count} mnt tersisa",
  listenTapWord: "Dengarkan & Ketuk Kata",
  subtitle: "Subtitle",
  storyBackdrop: "Latar cerita",
  choosePath: "Pilihan Jalur Cerita",
  choosePathDesc: "Tentukan alur petualanganmu",
  relationship: "Hubungan",
  hint: "Minta Petunjuk Lango",
  saveSentence: "Simpan Kalimat",
  practicePronunciation: "Latih Pengucapan AI",
  grammarSpotlight: "Sorotan Tata Bahasa",
  understanding: "Tingkat Pemahaman",
  wordNotebook: "Buku Catatan Kata",
  savedWords: "{count} Disimpan",
  testFlashcards: "Uji Flashcard Babak Ini",
  missionProgress: "Misi Percakapan",
  missionDesc: "Tentukan 1 jawaban untuk membuka petunjuk bonus!",
  nextChapter: "Lanjut Cerita",
  line: "Baris",
  of: "dari",
  checkpoint: "Checkpoint Cerita",
  finishScene: "Selesaikan Scene",
  explanation: "Penjelasan Lango",
  correct: "Benar!",
  incorrect: "Belum tepat",
  answer: "Jawaban",
  completedTitle: "Scene selesai!",
  xpEarned: "+{xp} XP diperoleh",
  streakLabel: "{count} hari beruntun",
  nextScene: "Scene berikutnya",
  backToLibrary: "Kembali ke Perpustakaan",
  addToReview: "Tambah ke Review",
  noVocab: "Kata baru akan muncul di sini saat kamu membaca.",
  episodeJourney: "Perjalanan Episode",
  partProgress: "Bagian {done} dari {total}",
  storySteps: "Langkah Cerita",
  episodeUnlocked: "Episode baru terbuka!",
  episodeUnlockedBody: "{episode} sudah terbuka. Lanjutkan ceritanya?",
  episodeCompleteTitle: "Episode selesai!",
  episodeCompleteBody: "Kamu menyelesaikan semua bagian {episode}.",
  episodeLocked: "Episode terkunci",
  lockedEpisode: "Terkunci",
  unlockRequirement: "Baca {remaining} bagian lagi di {episode} untuk membuka episode ini.",
  unlockHint: "Terus baca {episode} — {remaining} bagian lagi untuk membuka.",
  nextEpisode: "Episode berikutnya",
  previousEpisode: "Episode sebelumnya",
  openEpisode: "Buka episode",
  studyToUnlock: "Belajar untuk membuka",
  lockedEpisodeBody: "Episode ini belum terbuka. Selesaikan episode sebelumnya untuk melanjutkan cerita.",
  startEpisode: "Mulai episode",
  continueEpisode: "Lanjutkan episode",
  openNextEpisode: "Buka episode berikutnya",
  readingJourney: "Perjalanan membaca",
  episodeNo: "Episode {number}",
  practiceTitle: "Latihan & Kuis",
  questionOf: "Soal {current} dari {total}",
  accuracy: "Akurasi Kuis",
  avgTime: "Rata-rata Waktu",
  chooseCorrect: "Pilih Opsi yang Tepat",
  keyboardHint: "Gunakan tombol A, B, C, atau D",
  contextual: "Tantangan Dialog Kontekstual",
  romaji: "Romaji",
  audioClip: "Klip Audio Percakapan",
  playSlow: "Putar 0.8x",
  correctTitle: "Hebat Sekali! Jawaban Tepat!",
  tryAgainTitle: "Hampir! Cek penjelasannya",
  combo: "Combo {count}x Streak",
  difficulty: "Tingkat Kesulitan",
  nextQuestion: "Lanjutkan Soal Berikutnya",
  finish: "Selesaikan Kuis",
  resultsTitle: "Kuis selesai!",
  resultsBody: "Kamu menjawab {correct} dari {total} soal dengan benar.",
  retry: "Coba Lagi",
  backToMap: "Kembali ke Peta",
  noQuestions: "Belum ada soal kuis",
  noQuestionsBody: "Baca satu scene dulu agar Lango bisa menyiapkan kuis untukmu.",
  cambridgeTitle: "Jalur Cambridge",
  cambridgeSubtitle: "Latihan cerita yang dipetakan ke tahap dan keterampilan Cambridge.",
  cambridgeStage: "Tahap Cambridge",
  cambridgeFocus: "Fokus bahasa ini",
  cambridgeObjectives: "Tujuan belajar",
  cambridgeAssessment: "Checkpoint",
  cambridgeOfficial: "Silabus Cambridge resmi",
  cambridgeAligned: "Jalur setara CEFR",
  cambridgeSyllabus: "Silabus",
  cambridgeDisclaimerTitle: "Tentang jalur ini",
  leaderboardTitle: "Liga Penjelajah",
  leaderboardSubtitle: "Setiap scene yang kamu baca menaikkan peringkatmu.",
  rank: "Peringkat",
  explorer: "Penjelajah",
  yourRank: "Peringkat kamu",
  leagueEmpty: "Papan liga menunggu penjelajah pertamanya.",
  storeTitle: "Toko Avatar & Hadiah",
  storeSubtitle: "Tukarkan XP yang kamu kumpulkan dengan perlengkapan penjelajah.",
  comingSoon: "Segera Dibuka",
  comingSoonBody: "Toko sedang disiapkan dengan kostum, tema, dan peti hadiah. Teruslah menjelajah dan XP-mu akan siap.",
  xpBalance: "Saldo XP",
  storeAvatar: "Kostum Penjelajah",
  storeFreeze: "Perisai Streak",
  storeTheme: "Tema Perjalanan",
  storeChest: "Peti Misteri",
  open: "Buka",
};

const JA: ExpeditionCopy = {
  ...EN,
  map: "冒険マップ",
  jejak: "街の足跡",
  jejakTip: "都市伝説ファイル",
  interactive: "インタラクティブ物語",
  practice: "練習 & クイズ",
  vault: "単語金庫",
  results: "結果 & 評価",
  library: "物語ライブラリ",
  leaderboard: "ランキング",
  store: "アバター & 報酬ショップ",
  survival: "サバイバル & トライアル",
  passport: "パスポート",
  visaKerja: "就労ビザ",
  visaKerjaTip: "面接練習",
  speaking: "スピーキングルーム",
  speakingTip: "音声会話の練習",
  adventurer: "アクティブな冒険者",
  shellTip: "今日もう1章クリアしてミステリーチェストを開けよう！",
  survivalTip: "集中ドリル",
  menu: "メニュー",
  close: "閉じる",
  level: "レベル",
  profile: "プロフィール",
  verifyBanner: "メールを確認して、冒険の進捗を守りましょう。",
  streakDays: "日",
  hearts: "ハート",
  dailyTarget: "デイリー目標",
  seeAll: "すべて見る",
  locked: "ロック中",
  completed: "完了",
  inProgress: "進行中",
  newLabel: "新着",
  minutes: "分",
  episodes: "エピソード",
  scenes: "シーン",
  words: "語彙",
  readers: "読者",
  start: "開始",
  continueLabel: "続ける",
  back: "戻る",
  welcomeTitle: "おかえりなさい、{name}さん！",
  welcomeIntro: "{world}の冒険を続けましょうか？カメレオンのランゴが今日の探検日誌を用意しました！",
  expeditionTag: "{world}探検 · セッション{session}",
  bonusXp: "朝のXPボーナス（+15%）",
  chapterPerfect: "前の章をパーフェクト達成",
  continueJourney: "冒険を続ける",
  targetLevel: "目標レベル {level}",
  journeyProgress: "章の進捗",
  interactivePhase: "インタラクティブ段階",
  practiceDialog: "シチュエーション会話練習 · 新語{count}語",
  startNow: "今すぐ物語を始める",
  storyMap: "ストーリーマップ",
  mapTitle: "{arc}ルート",
  stars: "{count}スター",
  completedBadge: "完了",
  lockedBadge: "ロック中",
  activeMission: "今日のアクティブミッション",
  activeMissionDesc: "あいさつとカジュアルな自己紹介を練習しましょう。",
  startStory: "物語を開始",
  bossExam: "地域最終試験",
  bossDesc: "祭りチャレンジ評価",
  tipTitle: "探検のコツ",
  tipBody: "駅で返事を選ぶ前に発音を聞いてみましょう！",
  viewGuide: "ガイドを見る",
  currentLocation: "現在地",
  dailyQuests: "デイリークエスト",
  timeLeft: "残り{time}",
  questRead: "物語を1章読む",
  questWords: "新しい単語を5つ学ぶ",
  questXp: "デイリーXPを50獲得",
  claimXp: "+{xp} XP獲得済み",
  dailyChest: "デイリー報酬チェスト",
  dailyChestDesc: "すべてのクエストを達成して開けよう",
  viewContents: "中身を見る",
  vocabVault: "単語ボックス",
  mastered: "{count}語をマスター",
  testMemory: "記憶テスト（{count}）",
  reviewDue: "復習が必要：{count}枚",
  quickReview: "クイック復習",
  league: "エメラルド探検家リーグ",
  leagueZone: "昇格ゾーン · ダイヤモンド部門",
  top10: "トップ10",
  you: "あなた（{name}）",
  viewRanking: "リーグ全体を見る",
  studyBuddies: "学習仲間",
  invite: "友達を招待",
  seeGuide: "ガイドを見る",
  searchPlaceholder: "物語、トピック、語彙を検索...",
  search: "検索",
  targetLanguage: "学習言語",
  customize: "カスタマイズ",
  allLevels: "すべてのレベル",
  beginner: "初級（A1–A2）",
  intermediate: "中級（B1–B2）",
  advanced: "上級（C1）",
  shortStories: "短編（5分）",
  rpg: "RPGアドベンチャー",
  featured: "今週のおすすめ物語",
  recommendedFor: "あなたのレベルに最適（{level}）",
  episodeCount: "{count}エピソード",
  newWords: "新語{count}語",
  rating: "{rating}評価",
  nativeAudio: "ネイティブスピーカーの音声付き",
  audioSpeed: "再生速度を調整可能（0.8x–1.2x）",
  synopsis: "あらすじを見る",
  startReading: "第1章を読む",
  cityAdventures: "都市と日常の冒険",
  mysteries: "ミステリー & 伝説探検",
  complete: "{percent}% 完了",
  audioImmersive: "没入型オーディオ",
  quizLanguage: "言語クイズ",
  myCollection: "マイ物語コレクション",
  readingNow: "読書中",
  chapterOf: "第{chapter}章 / 全{total}章",
  continueReading: "読書を続ける",
  savedLater: "後で読む",
  readingStats: "読書統計",
  completedStat: "完了",
  inProgressStat: "進行中",
  notOpenedStat: "未読",
  sentencesRead: "学んだ文",
  badges: "獲得バッジ",
  weeklyChallenge: "週末の昔話マラソン",
  weeklyChallengeBody: "伝説の物語を完了して200 XPと神秘の探検バッジを獲得しよう！",
  joinChallenge: "チャレンジに参加",
  partOf: "第{part}部 / 全{total}部",
  minutesLeft: "残り{count}分",
  listenTapWord: "聞いて単語をタップ",
  subtitle: "字幕",
  storyBackdrop: "物語の背景",
  choosePath: "物語の分岐を選ぶ",
  choosePathDesc: "冒険の展開を決めよう",
  relationship: "絆",
  hint: "ランゴにヒントを聞く",
  saveSentence: "文を保存",
  practicePronunciation: "発音練習",
  grammarSpotlight: "文法スポット",
  understanding: "理解度",
  wordNotebook: "単語ノート",
  savedWords: "{count}件保存",
  testFlashcards: "この章のフラッシュカード",
  missionProgress: "会話ミッション",
  missionDesc: "答えを1つ選んでボーナスヒントを解放！",
  nextChapter: "物語を続ける",
  line: "行",
  of: "/",
  checkpoint: "ストーリーチェックポイント",
  finishScene: "シーンを終える",
  explanation: "ランゴの解説",
  correct: "正解！",
  incorrect: "おしい",
  answer: "答え",
  completedTitle: "シーン完了！",
  xpEarned: "+{xp} XP獲得",
  streakLabel: "{count}日連続",
  nextScene: "次のシーン",
  backToLibrary: "ライブラリに戻る",
  addToReview: "復習に追加",
  noVocab: "読むと新しい単語がここに表示されます。",
  episodeJourney: "エピソードの旅",
  partProgress: "パート {done} / {total}",
  storySteps: "ストーリーの歩み",
  episodeUnlocked: "新しいエピソードが解放！",
  episodeUnlockedBody: "{episode} が開きました。続きを読みますか？",
  episodeCompleteTitle: "エピソード完了！",
  episodeCompleteBody: "{episode} のすべてのシーンを読み終えました。",
  episodeLocked: "エピソードはロック中",
  lockedEpisode: "ロック中",
  unlockRequirement: "{episode} をあと {remaining} パート読むとこのエピソードが開きます。",
  unlockHint: "{episode} を読み続けよう — あと {remaining} パートで解放。",
  nextEpisode: "次のエピソード",
  previousEpisode: "前のエピソード",
  openEpisode: "エピソードを開く",
  studyToUnlock: "学んで解放",
  lockedEpisodeBody: "このエピソードはまだ開いていません。前のエピソードを終えると続きが読めます。",
  startEpisode: "エピソードを開始",
  continueEpisode: "エピソードを続ける",
  openNextEpisode: "次のエピソードを開く",
  readingJourney: "読書の旅",
  episodeNo: "エピソード {number}",
  practiceTitle: "練習 & クイズ",
  questionOf: "問題 {current} / {total}",
  accuracy: "クイズ正答率",
  avgTime: "平均時間",
  chooseCorrect: "正しい選択肢を選ぶ",
  keyboardHint: "A、B、C、Dキーで回答",
  contextual: "文脈会話チャレンジ",
  romaji: "ローマ字",
  audioClip: "会話音声クリップ",
  playSlow: "0.8倍で再生",
  correctTitle: "素晴らしい！正解です！",
  tryAgainTitle: "おしい！解説を確認しよう",
  combo: "{count}連続コンボ",
  difficulty: "難易度",
  nextQuestion: "次の問題へ",
  finish: "クイズを終える",
  resultsTitle: "クイズ完了！",
  resultsBody: "{total}問中{correct}問正解しました。",
  retry: "もう一度",
  backToMap: "マップに戻る",
  noQuestions: "クイズ問題がまだありません",
  noQuestionsBody: "まずシーンを読むと、ランゴがクイズを用意します。",
  cambridgeTitle: "ケンブリッジ・パスウェイ",
  cambridgeSubtitle: "ケンブリッジのステージとスキルに沿った物語練習。",
  cambridgeStage: "ケンブリッジ・ステージ",
  cambridgeFocus: "この言語の重点",
  cambridgeObjectives: "学習目標",
  cambridgeAssessment: "チェックポイント",
  cambridgeOfficial: "ケンブリッジ公式シラバス",
  cambridgeAligned: "CEFR準拠のパスウェイ",
  cambridgeSyllabus: "シラバス",
  cambridgeDisclaimerTitle: "このパスウェイについて",
  leaderboardTitle: "探検家リーグ",
  leaderboardSubtitle: "読んだシーンがあなたの順位を上げます。",
  rank: "順位",
  explorer: "探検家",
  yourRank: "あなたの順位",
  leagueEmpty: "リーグは最初の探検家を待っています。",
  storeTitle: "アバター & 報酬ショップ",
  storeSubtitle: "獲得したXPを探検装備と交換しよう。",
  comingSoon: "近日オープン",
  comingSoonBody: "衣装、テーマ、報酬チェストを準備中です。探検を続ければXPが貯まります。",
  xpBalance: "XP残高",
  storeAvatar: "探検家の衣装",
  storeFreeze: "ストリークシールド",
  storeTheme: "旅のテーマ",
  storeChest: "ミステリーチェスト",
  open: "開く",
};

export function expeditionCopy(locale: string): ExpeditionCopy {
  if (locale === "id") return ID;
  if (locale === "ja" || locale === "jp") return JA;
  return EN;
}

export function fill(
  template: string,
  values: Record<string, string | number>,
): string {
  return fillTemplate(template, values);
}
