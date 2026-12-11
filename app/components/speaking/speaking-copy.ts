export interface SpeakingCopy {
  title: string;
  kicker: string;
  intro: string;
  hubDisclaimer: string;
  honesty: string;
  quotaSessions: string;
  quotaTurns: string;
  start: string;
  open: string;
  recent: string;
  emptyRecent: string;
  delete: string;
  language: string;
  level: string;
  scenario: Record<string, { title: string; description: string }>;
  /** Short, localised description per scenario archetype. */
  archetype: Record<string, string>;
  sharedModes: string;
  localModes: string;
  room: {
    placeholder: string;
    send: string;
    sending: string;
    mic: string;
    listening: string;
    thinking: string;
    speaking: string;
    stop: string;
    end: string;
    ending: string;
    micDenied: string;
    micBlocked: string;
    micNetwork: string;
    micNoSpeech: string;
    micUnavailable: string;
    noMic: string;
    emptyTranscript: string;
    retry: string;
    hint: string;
    textMode: string;
    remaining: string;
    sessionClosedTitle: string;
    sessionClosedBody: string;
    viewRecap: string;
  };
  coach: {
    title: string;
    correction: string;
    betterVersion: string;
    newWords: string;
    tip: string;
    none: string;
    practiceSignal: string;
  };
  summary: {
    title: string;
    turns: string;
    minutes: string;
    xp: string;
    strengths: string;
    priorities: string;
    newWords: string;
    next: string;
    back: string;
    fallback: string;
    noTurns: string;
  };
  errors: {
    generic: string;
    quota: string;
    notConfigured: string;
    offline: string;
  };
}

const EN: SpeakingCopy = {
  title: "Speaking Room",
  kicker: "AI conversation practice",
  intro:
    "Talk with an AI partner in your target language. Short turns, one gentle correction, and a recap you can revisit.",
  hubDisclaimer:
    "Practice signal, not an official score. Audio is never stored. 13+.",
  honesty:
    "The AI is not a human tutor and cannot judge pronunciation. It evaluates the transcript only.",
  quotaSessions: "sessions left in the last 24h",
  quotaTurns: "turns left in the last 24h",
  start: "Start talking",
  open: "Open",
  recent: "Recent sessions",
  emptyRecent: "No sessions yet. Pick a scenario to begin.",
  delete: "Delete",
  language: "Language",
  level: "Level",
  scenario: {
    free: { title: "Free chat", description: "Talk about anything you like." },
    cafe: { title: "Ordering at a cafe", description: "Order a drink, ask for a recommendation, pay." },
    airport: { title: "At the airport", description: "Check in, luggage, gate, delays." },
    homestay: { title: "Staying at a homestay", description: "Check in, house rules, breakfast, directions." },
    shopping: { title: "Shopping", description: "Ask for size, colour, and price." },
    workplace: { title: "At work", description: "Introduce yourself and ask about the team." },
  },
  archetype: {
    conversation: "Talk freely about everyday topics.",
    "food-service": "Order, ask for a recommendation, and pay.",
    "food-stall": "Order at a counter or stall and eat on the spot.",
    cafe: "Order at a counter or table and chat with the staff.",
    market: "Ask prices, quantities, and what is fresh today.",
    retail: "Ask about size, colour, and price in a shop.",
    transport: "Tell the driver where you are going and settle the fare.",
    lodging: "Check in, learn the house rules, and ask practical questions.",
    travel: "Check in, handle luggage, gates, and delays.",
    work: "Introduce yourself and talk about a working day.",
    leisure: "Join a local pastime and learn how it works.",
    social: "Be a guest: greetings, food, and small talk.",
    celebration: "Congratulate, meet relatives, and accept hospitality.",
    convenience: "Buy a small thing, pay, and ask for help.",
  },
  sharedModes: "Modes for every language",
  localModes: "Local to {language}",

  room: {
    placeholder: "Type your answer, or use the mic…",
    send: "Send",
    sending: "Sending…",
    mic: "Speak",
    listening: "Listening…",
    thinking: "The AI is thinking…",
    speaking: "Reading…",
    stop: "Stop audio",
    end: "End session",
    ending: "Ending…",
    micDenied: "Microphone permission was denied. You can type instead.",
    micBlocked:
      "The site is blocking the microphone (Permissions-Policy or browser site settings). Allow the mic for this address and reload.",
    micNetwork:
      "Speech recognition could not reach its service. Typing works, or try HTTPS/localhost.",
    micNoSpeech: "No speech was detected. Tap the mic and try again.",
    micUnavailable: "No microphone was found. You can type instead.",
    noMic: "This browser has no speech input. Typing works fully.",
    emptyTranscript: "Say or type something first.",
    retry: "Try again",
    hint: "Press Enter to send, Shift+Enter for a new line.",
    textMode: "Text mode",
    remaining: "turns left",
    sessionClosedTitle: "This session has finished",
    sessionClosedBody:
      "Sessions run for 10 minutes of practice or 40 turns. Open the recap, then start a new session whenever you like.",
    viewRecap: "Open the recap",
  },
  coach: {
    title: "Coach",
    correction: "One correction",
    betterVersion: "More natural",
    newWords: "New words",
    tip: "Tip",
    none: "Nothing to correct this turn — keep going.",
    practiceSignal: "Practice signal, not a grade.",
  },
  summary: {
    title: "Session recap",
    turns: "turns",
    minutes: "minutes",
    xp: "XP earned",
    strengths: "What went well",
    priorities: "Practise next",
    newWords: "Words from this session",
    next: "Next scenario",
    back: "Back to Speaking Room",
    fallback: "This recap was generated without the model.",
    noTurns: "No turns were completed, so no XP was awarded.",
  },
  errors: {
    generic: "Something went wrong. Please try again.",
    quota: "Your 24h practice quota is used up.",
    notConfigured: "The AI service is not configured yet.",
    offline: "You appear to be offline.",
  },
};

const ID: SpeakingCopy = {
  ...EN,
  title: "Ruang Bicara",
  kicker: "Latihan percakapan AI",
  intro:
    "Ngobrol dengan partner AI dalam bahasa target. Turn pendek, satu koreksi lembut, dan ringkasan yang bisa dibuka lagi.",
  hubDisclaimer:
    "Sinyal latihan, bukan penilaian resmi. Audio tidak disimpan. 13+.",
  honesty:
    "AI bukan tutor manusia dan tidak menilai pelafalan. Yang dinilai hanya transkrip.",
  quotaSessions: "sesi tersisa dalam 24 jam terakhir",
  quotaTurns: "turn tersisa dalam 24 jam terakhir",
  start: "Mulai ngobrol",
  open: "Buka",
  recent: "Sesi terakhir",
  emptyRecent: "Belum ada sesi. Pilih skenario untuk mulai.",
  delete: "Hapus",
  language: "Bahasa",
  level: "Level",
  scenario: {
    free: { title: "Ngobrol bebas", description: "Bahas topik apa pun yang kamu suka." },
    cafe: { title: "Pesan di kafe", description: "Pesan minuman, tanya rekomendasi, bayar." },
    airport: { title: "Di bandara", description: "Check-in, bagasi, gate, keterlambatan." },
    homestay: { title: "Menginap di homestay", description: "Check-in, aturan rumah, sarapan, arah." },
    shopping: { title: "Belanja", description: "Tanya ukuran, warna, dan harga." },
    workplace: { title: "Di tempat kerja", description: "Perkenalkan diri dan tanya soal tim." },
  },
  archetype: {
    conversation: "Ngobrol bebas soal hal sehari-hari.",
    "food-service": "Pesan, tanya rekomendasi, lalu bayar.",
    "food-stall": "Pesan di warung/gerai dan makan di tempat.",
    cafe: "Pesan di meja atau kasir dan ngobrol dengan pelayan.",
    market: "Tanya harga, jumlah, dan apa yang segar hari ini.",
    retail: "Tanya ukuran, warna, dan harga di toko.",
    transport: "Bilang tujuan ke pengemudi dan sepakati tarifnya.",
    lodging: "Check-in, tahu aturan rumah, dan tanya hal praktis.",
    travel: "Check-in, bagasi, gate, dan keterlambatan.",
    work: "Perkenalkan diri dan ceritakan hari kerja.",
    leisure: "Ikut kebiasaan lokal dan pahami cara mainnya.",
    social: "Jadi tamu: salam, makanan, dan obrolan ringan.",
    celebration: "Beri ucapan, temui kerabat, terima jamuan.",
    convenience: "Beli hal kecil, bayar, dan minta bantuan.",
  },
  sharedModes: "Mode untuk semua bahasa",
  localModes: "Khas {language}",

  room: {
    placeholder: "Tulis jawabanmu, atau pakai mic…",
    send: "Kirim",
    sending: "Mengirim…",
    mic: "Bicara",
    listening: "Mendengarkan…",
    thinking: "AI berpikir…",
    speaking: "Membaca…",
    stop: "Hentikan audio",
    end: "Akhiri sesi",
    ending: "Mengakhiri…",
    micDenied: "Izin mikrofon ditolak. Kamu bisa mengetik.",
    micBlocked:
      "Situs memblokir mikrofon (Permissions-Policy atau pengaturan situs di browser). Izinkan mic untuk alamat ini lalu muat ulang.",
    micNetwork:
      "Pengenalan suara tidak bisa menghubungi layanannya. Mengetik tetap bisa, atau coba lewat HTTPS/localhost.",
    micNoSpeech: "Tidak ada suara yang tertangkap. Tekan mic lalu coba lagi.",
    micUnavailable: "Mikrofon tidak ditemukan. Kamu bisa mengetik.",
    noMic: "Browser ini tidak punya input suara. Mengetik tetap berfungsi penuh.",
    emptyTranscript: "Ucapkan atau tulis sesuatu dulu.",
    retry: "Coba lagi",
    hint: "Enter untuk kirim, Shift+Enter untuk baris baru.",
    textMode: "Mode teks",
    remaining: "turn tersisa",
    sessionClosedTitle: "Sesi ini sudah selesai",
    sessionClosedBody:
      "Sesi berjalan 10 menit latihan atau 40 turn. Buka ringkasan, lalu mulai sesi baru kapan saja.",
    viewRecap: "Buka ringkasan",
  },
  coach: {
    title: "Coach",
    correction: "Satu koreksi",
    betterVersion: "Lebih natural",
    newWords: "Kosakata baru",
    tip: "Tips",
    none: "Tidak ada yang perlu dikoreksi di turn ini — lanjut.",
    practiceSignal: "Sinyal latihan, bukan nilai.",
  },
  summary: {
    title: "Ringkasan sesi",
    turns: "turn",
    minutes: "menit",
    xp: "XP didapat",
    strengths: "Yang sudah bagus",
    priorities: "Latih berikutnya",
    newWords: "Kosakata dari sesi ini",
    next: "Skenario berikutnya",
    back: "Kembali ke Ruang Bicara",
    fallback: "Ringkasan ini dibuat tanpa model.",
    noTurns: "Belum ada turn selesai, jadi belum ada XP.",
  },
  errors: {
    generic: "Ada yang salah. Coba lagi.",
    quota: "Kuota latihan 24 jam kamu sudah habis.",
    notConfigured: "Layanan AI belum dikonfigurasi.",
    offline: "Sepertinya kamu sedang offline.",
  },
};

const JA: SpeakingCopy = {
  ...EN,
  title: "スピーキングルーム",
  kicker: "AI 会話練習",
  intro:
    "目標言語で AI パートナーと話しましょう。短いターン、やさしい添削、あとで見返せるふりかえり。",
  hubDisclaimer:
    "練習のシグナルであり公式評価ではありません。音声は保存しません。13+。",
  honesty:
    "AI は人間の講師ではなく、発音は評価できません。評価するのは文字起こしだけです。",
  quotaSessions: "過去24時間の残りセッション",
  quotaTurns: "過去24時間の残りターン",
  start: "話し始める",
  open: "開く",
  recent: "最近のセッション",
  emptyRecent: "まだセッションがありません。シナリオを選んで始めましょう。",
  delete: "削除",
  language: "言語",
  level: "レベル",
  scenario: {
    free: { title: "フリートーク", description: "好きな話題で話しましょう。" },
    cafe: { title: "カフェで注文", description: "飲み物を注文し、おすすめを聞いて会計します。" },
    airport: { title: "空港で", description: "チェックイン、荷物、ゲート、遅延。" },
    homestay: { title: "ホームステイ", description: "チェックイン、家のルール、朝食、道案内。" },
    shopping: { title: "買い物", description: "サイズ、色、値段を聞きます。" },
    workplace: { title: "職場で", description: "自己紹介をしてチームについて聞きます。" },
  },
  archetype: {
    conversation: "日常の話題を自由に話します。",
    "food-service": "注文し、おすすめを聞いて、会計します。",
    "food-stall": "屋台やカウンターで注文し、その場で食べます。",
    cafe: "カウンターやテーブルで注文し、店員と話します。",
    market: "値段、量、今日の旬を聞きます。",
    retail: "店でサイズ、色、値段を聞きます。",
    transport: "行き先を伝え、運賃を決めます。",
    lodging: "チェックインし、家のルールや実用的なことを聞きます。",
    travel: "チェックイン、荷物、ゲート、遅延。",
    work: "自己紹介をして、仕事の一日について話します。",
    leisure: "地元の遊びに参加して、やり方を学びます。",
    social: "客として：あいさつ、食事、世間話。",
    celebration: "お祝いを述べ、親族に会い、もてなしを受けます。",
    convenience: "小さな買い物をして、支払い、助けを求めます。",
  },
  sharedModes: "すべての言語のモード",
  localModes: "{language} ならでは",

  room: {
    placeholder: "回答を入力するか、マイクを使ってください…",
    send: "送信",
    sending: "送信中…",
    mic: "話す",
    listening: "聞いています…",
    thinking: "AI が考えています…",
    speaking: "読み上げ中…",
    stop: "音声を止める",
    end: "セッションを終了",
    ending: "終了中…",
    micDenied: "マイクの許可が拒否されました。入力も使えます。",
    micBlocked:
      "サイトがマイクをブロックしています（Permissions-Policy またはブラウザのサイト設定）。このアドレスでマイクを許可して再読み込みしてください。",
    micNetwork: "音声認識サービスに接続できません。入力も使えます。",
    micNoSpeech: "音声が検出されませんでした。マイクを押して再試行してください。",
    micUnavailable: "マイクが見つかりません。入力も使えます。",
    noMic: "このブラウザには音声入力がありません。入力は完全に使えます。",
    emptyTranscript: "まず話すか入力してください。",
    retry: "もう一度",
    hint: "Enter で送信、Shift+Enter で改行。",
    textMode: "テキストモード",
    remaining: "ターン残り",
    sessionClosedTitle: "このセッションは終了しました",
    sessionClosedBody:
      "セッションは練習10分または40ターンで終了します。ふりかえりを開いて、いつでも新しいセッションを始められます。",
    viewRecap: "ふりかえりを開く",
  },
  coach: {
    title: "コーチ",
    correction: "添削ひとつ",
    betterVersion: "より自然に",
    newWords: "新しい単語",
    tip: "ヒント",
    none: "このターンに添削はありません。続けましょう。",
    practiceSignal: "練習のシグナルであり成績ではありません。",
  },
  summary: {
    title: "セッションのふりかえり",
    turns: "ターン",
    minutes: "分",
    xp: "獲得 XP",
    strengths: "よかった点",
    priorities: "次に練習すること",
    newWords: "このセッションの単語",
    next: "次のシナリオ",
    back: "スピーキングルームに戻る",
    fallback: "このふりかえりはモデルなしで作成されました。",
    noTurns: "ターンが完了していないため XP は付与されません。",
  },
  errors: {
    generic: "問題が発生しました。もう一度お試しください。",
    quota: "24時間の練習枠を使い切りました。",
    notConfigured: "AI サービスが設定されていません。",
    offline: "オフラインのようです。",
  },
};

const BY_LOCALE: Record<string, SpeakingCopy> = { en: EN, id: ID, ja: JA };

export function speakingCopy(locale: string): SpeakingCopy {
  return BY_LOCALE[locale] ?? EN;
}

export function speakingFill(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
