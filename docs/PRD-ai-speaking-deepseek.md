# PRD — Ruang Bicara: Tutor Bicara AI dengan DeepSeek

**Status:** Implemented (beta) — menunggu review PR
**Versi:** 1.0
**Tanggal:** 2026-12-11
**Pemilik:** Product
**Reviewer:** Engineering, Content, Design, Data, Legal/Privacy, Safety
**Spec terkait:** FS-10 `context/feature-specs/10-ai-speaking-tutor.md`
**Bergantung pada:** registry 13 bahasa (`app/lib/i18n/locales.ts`), `useSpeech` + voice catalog, `--exp-*` tokens, `ExpeditionShell`, XP/streak/activity (`app/lib/learning/progress.ts`), `TutorSession`/`TutorMessage`, DeepSeek API

> **Catatan implementasi:** implementasi beta mengikuti PRD ini melalui FS-10. Keputusan D-01–D-15 tetap perlu persetujuan produk sebelum rilis; revisi yang terjadi saat implementasi dicatat di §4.3.1. Nama rute, model data, dan estimasi biaya di bawah adalah acuan review PR.

> **Catatan kejujuran produk:** "Ruang Bicara" adalah **latihan berbicara dengan AI**, bukan tutor manusia, bukan penilaian pelafalan, dan bukan jaminan kelancaran berbahasa. AI dapat salah memahami ucapan, salah mengoreksi, atau berhalusinasi. Semua skor dan umpan balik adalah **sinyal latihan**.

---

## 0. Ringkasan Keputusan yang Diminta

| ID | Keputusan | Rekomendasi | Jika ditolak |
|---|---|---|---|
| **D-01** | Bentuk fitur | Modul baru **Ruang Bicara** (`/[lang]/bicara`) di dalam Lango Expedition, bukan produk terpisah | Produk terpisah → duplikasi auth, XP, progres, dan biaya |
| **D-02** | Pipeline suara | **STT → LLM → TTS**, bukan speech-to-speech | DeepSeek tidak menyediakan S2S; memaksakan S2S berarti menambah vendor lain |
| **D-03** | Model percakapan | `deepseek-flash` dengan **thinking disabled** untuk balasan; `deepseek-v4-pro` opsional untuk ringkasan/quality tier | Pro/thinking di setiap turn → latensi dan biaya naik tanpa manfaat percakapan |
| **D-04** | ASR | **DeepSeek ASR** untuk 12 dari 13 bahasa; browser `SpeechRecognition` sebagai fallback dan untuk `nl`; input teks selalu tersedia | Hanya browser STT → kualitas transkrip tidak seragam; hanya DeepSeek → `nl` tidak terlayani |
| **D-05** | TTS | **Browser TTS sebagai default** (gratis, instan); DeepSeek TTS sebagai opsi "suara natural" untuk 6 bahasa dengan kuota karakter | DeepSeek TTS default → biaya TTS ±5× biaya percakapan per sesi |
| **D-06** | Cakupan bahasa | Tier A `en`, `id`, `ja` penuh di beta; 10 bahasa lain menyusul dengan badge ketersediaan yang jujur | 13 bahasa "penuh" di hari pertama → QA native tidak realistis |
| **D-07** | Mode v1 | **Ngobrol Bebas + 3 role-play** (kafe, bandara, homestay); tautan cerita dan Visa Kerja masuk P1 | 6+ skenario di v1 → konten dan QA meledak |
| **D-08** | Penilaian | Evaluasi **teks transkrip** (grammar, kosakata, struktur, kelancaran); **tidak ada skor pelafalan** di v1 | Skor pelafalan dari ASR = pseudo-science dan menyesatkan |
| **D-09** | Persistensi | Perluas `TutorSession`/`TutorMessage` yang sudah ada; **audio mentah tidak disimpan** | Tabel baru → duplikasi model percakapan yang sudah ada |
| **D-10** | Retensi & privasi | Audio dibuang setelah ASR; transkrip disimpan sampai user menghapus sesi; tidak untuk training model | Menyimpan audio tanpa batas → risiko privasi dan biaya storage |
| **D-11** | Keamanan | `safety_check: high`, guardrail server, 13+, tolak konten seksual/romantis, nasihat medis/hukum/finansial, dan prompt injection | Moderasi hanya di prompt → mudah dibobol |
| **D-12** | Kuota beta | 3 sesi/24 jam, 10 menit/sesi, 40 turn learner/sesi, 90 turn/24 jam, 1.500 karakter TTS DeepSeek/24 jam | Tanpa kuota → biaya tidak terkendali saat viral |
| **D-13** | Gamifikasi | 2 XP/turn (maks 30) + 20 XP sesi selesai (≥5 turn); streak dan daily minutes; **tanpa hearts** | Hearts di latihan bicara → menghukum keberanian berbicara |
| **D-14** | Copy UI | EN/ID/JA di v1, fallback EN; 10 locale lain menyusul | 12 locale di v1 → tidak ada waktu untuk review kualitas |
| **D-15** | Gate rilis | Fase 0 spike → Fase 1 beta teks → Fase 2 beta suara (Tier A) → Fase 3 GA 13 bahasa | Langsung GA suara 13 bahasa → risiko kualitas, biaya, dan keamanan |

---

## 1. Ringkasan Eksekutif

Lango sudah kuat di **membaca dan memahami** bahasa lewat cerita, latihan, dan kuis. Celah terbesar berikutnya adalah **berbicara**: learner bisa mengenali kata di cerita tetapi berhenti ketika harus merangkai kalimat sendiri dalam percakapan nyata. Tutor manusia menyelesaikan sebagian masalah ini, tetapi mahal, perlu booking, dan tidak selalu tersedia saat learner butuh latihan 10 menit.

**Ruang Bicara** menambahkan latihan percakapan suara yang selalu tersedia:

- Learner memilih skenario (ngobrol bebas, pesan di kafe, di bandara, menginap di homestay).
- AI membuka percakapan dalam bahasa target, mendengarkan jawaban learner, membalas dengan kalimat sepanjang levelnya, dan memberi **satu koreksi** yang tidak memutus alur.
- Setiap sesi menghasilkan ringkasan: berapa turn, menit berbicara, koreksi utama, kosakata baru, dan langkah berikutnya.
- XP, streak, dan menit belajar masuk ke sistem Lango yang sudah ada; kosakata baru bisa masuk ke **Brankas Kata**.

Model yang dipakai adalah **DeepSeek**: `deepseek-flash` untuk percakapan berlatensi rendah, DeepSeek ASR untuk transkripsi, dan DeepSeek TTS sebagai opsi suara natural untuk bahasa yang didukung. Karena DeepSeek belum menyediakan speech-to-speech, dan ASR-nya memproses file utuh (bukan streaming), UX v1 adalah **push-to-talk**: learner berbicara, transkrip muncul, lalu AI membalas — bukan percakapan full-duplex. Fallback browser yang sudah ada dipakai untuk suara dan bahasa yang tidak didukung DeepSeek.

**Yang diminta dari pemangku kepentingan:**

1. Menyetujui Ruang Bicara sebagai fitur Lango, bukan produk baru (D-01).
2. Menyetujui pipeline STT → LLM → TTS dan pembagian DeepSeek/browser (D-02, D-04, D-05).
3. Menyetujui larangan skor pelafalan di v1 dan pelabelan "sinyal latihan" (D-08).
4. Menyetujui kuota beta dan pagar biaya (D-12).
5. Menyetujui gate rilis bertahap, bukan peluncuran 13 bahasa sekaligus (D-15).

---

## 2. Masalah, Pengguna, dan Job To Be Done

### 2.1 Masalah

1. **Learner tidak punya lawan bicara.** Cerita dan kuis melatih pemahaman, bukan produksi lisan. Banyak learner tahu arti kalimat tetapi tidak bisa merangkainya dalam 3 detik.
2. **Latihan bicara dengan manusia mahal dan tidak selalu tersedia.** Sesi tutor 25–60 menit perlu booking; learner butuh latihan 10 menit sebelum rapat atau saat istirahat.
3. **Chatbot generik tidak punya level, konteks, dan koreksi.** AI chat biasa cenderung memuji, memakai bahasa terlalu sulit, atau berubah topik. Learner tidak tahu apakah jawabannya membaik.
4. **Koreksi yang memutus alur membuat learner berhenti.** Koreksi harus muncul sebagai kartu setelah balasan, bukan menghentikan percakapan di setiap kalimat.
5. **Latihan suara yang ada sering menipu.** Skor "pronunciation 87%" dari ASR bukan pengukuran pelafalan. Lango harus memilih kejujuran: evaluasi yang bisa dipertanggungjawabkan (teks) dan tidak mengklaim yang tidak bisa diukur.
6. **Biaya AI mudah meledak.** TTS per karakter dan LLM per turn harus dibatasi dengan kuota, cache, dan default yang murah.

### 2.2 Segmen pengguna

| Segmen | Kebutuhan utama | Bahasa | Keberhasilan |
|---|---|---|---|
| **Learner cerita yang pasif** | Mengubah kosakata cerita menjadi kalimat sendiri | `ja`, `en`, `id` | Berani bicara 5+ turn tanpa teks |
| **Profesional pra-rapat** | Latihan singkat, topik kerja, koreksi cepat | `en`, `ja`, `id` | Menyelesaikan 1 sesi 10 menit sebelum meeting |
| **Pelajar/mahasiswa** | Latihan harian murah, terasa seperti game | 13 bahasa | Streak 7 hari, 3 sesi/minggu |
| **Persiapan tinggal di luar negeri** | Skenario kafe, bandara, homestay, belanja | `ja`, `en`, `ko`, `zh` | Bisa menyelesaikan role-play tanpa bantuan teks |
| **Learner pemalu** | Ruang aman untuk salah, tanpa tutor manusia | semua | Menggunakan mode teks saat mic tidak nyaman |
| **Learner aksesibilitas** | Alternatif teks penuh, transkrip, kontrol keyboard | semua | Semua fitur inti bisa dipakai tanpa mikrofon |

### 2.3 Persona contoh

**Asep, 29, Yogyakarta — full-stack engineer.** Belajar Jepang N5–N4 untuk wawancara dan kerja. Kosakata teknisnya kuat, tetapi ia berhenti saat harus menjawab 「週末は何をしましたか」 karena takut salah struktur. Ia punya 10 menit di pagi hari dan tidak mau booking tutor untuk latihan singkat. Ia butuh AI yang sabar, tidak menghakimi, dan bisa menunjukkan versi kalimat yang lebih natural.

**Yuki, 24, Jakarta — content creator.** Belajar Inggris B1 untuk meeting dengan klien. Ia bisa menulis email, tetapi gugup berbicara. Ia ingin latihan role-play "client call" dengan koreksi singkat dan transkrip yang bisa dibaca ulang.

**Maria, 35, Surabaya — ibu rumah tangga.** Belajar Jepang A1 untuk liburan. Ia memakai ponsel Android dengan mic yang tidak selalu bagus, dan kadang lebih nyaman mengetik. Ia butuh fallback teks yang tidak terasa seperti fitur kelas dua.

### 2.4 Job to be done

> Saat saya punya 10 menit dan ingin berlatih berbicara dalam bahasa target, saya ingin memulai percakapan yang sesuai level dan tujuan saya, mendapat balasan yang bisa saya pahami, dan melihat satu koreksi yang jelas — supaya saya berani bicara lagi besok, bukan menunda sampai "sudah siap".

### 2.5 Non-persona

- Learner yang ingin penilaian pelafalan akurat atau sertifikasi kecakapan.
- Learner yang ingin curhat emosional atau hubungan romantis dengan AI.
- Anak di bawah 13 tahun.
- Pengguna yang ingin nasihat medis, hukum, atau finansial.

---

## 3. Tujuan, Non-Tujuan, dan Metrik Keberhasilan

### 3.1 Tujuan

1. Learner dapat memulai sesi bicara dalam **≤3 klik** dari `/learn` atau sidebar.
2. Satu turn percakapan selesai dalam **p95 ≤ 6 detik** dari mic dilepas sampai audio balasan mulai (ASR + LLM + TTS), dengan target median ≤ 3,5 detik.
3. Setiap turn menghasilkan balasan yang sesuai level dan **maksimal satu koreksi** di kartu terpisah.
4. Setiap sesi menghasilkan ringkasan yang bisa dibaca ulang dan dihubungkan ke Brankas Kata.
5. Semua 13 bahasa punya jalur yang jujur: ASR/TTS DeepSeek bila didukung, browser bila tidak, teks selalu tersedia.
6. Biaya AI per sesi terkendali dan terukur; tidak ada sesi tanpa kuota.

### 3.2 Non-tujuan (v1)

- Menilai pelafalan, aksen, intonasi, atau kelancaran akustik.
- Sertifikasi CEFR/JLPT/HSK resmi atau prediksi kelulusan.
- Speech-to-speech real-time dengan interupsi <300 ms.
- Terapi, konseling, teman romantis, atau role-play kekerasan/seksual.
- Menerjemahkan dokumen, menulis email, atau mengerjakan pekerjaan learner.
- Panggilan suara dengan tutor manusia (tetap di marketplace).
- Rekaman audio tersimpan untuk replay atau training.
- Multi-user room, group call, atau AI yang berbicara dengan beberapa learner.

### 3.3 Metrik keberhasilan (90 hari setelah beta publik)

| Metrik | Baseline | Target | Definisi |
|---|---|---|---|
| Activation | — | ≥ 45% | User yang membuka hub dan menyelesaikan ≥3 turn dalam 24 jam |
| Session completion | — | ≥ 65% | Sesi dengan ≥5 learner turn yang berakhir normal/end, bukan abandon |
| Turn success rate | — | ≥ 97% | Turn yang menghasilkan transkrip + balasan tanpa error provider |
| Text fallback rate | — | ≤ 20% | Sesi yang memakai input teks minimal 1 turn |
| TTS fallback rate | — | ≤ 35% | Balasan yang memakai browser TTS, bukan DeepSeek TTS |
| D7 retention (speaking cohort) | — | ≥ 25% | Kembali dan memulai sesi baru di hari ke-7 |
| Correction view rate | — | ≥ 70% | Kartu koreksi terlihat (viewport) pada sesi dengan koreksi |
| Vocab save rate | — | ≥ 15% | Sesi yang menyimpan ≥1 kosakata ke Brankas Kata |
| Cost per completed session | — | ≤ $0,04 | Tanpa DeepSeek TTS; termasuk ASR + chat + coach |
| p95 first-audio latency | — | ≤ 6,0 s | Mic release → audio balasan mulai |
| Safety incident rate | — | 0 toleransi | Konten berbahaya yang lolos ke learner tanpa fallback |

Metrik biaya dihitung dari usage provider (token, detik audio, karakter TTS), bukan estimasi UI.

---

## 4. Pengalaman Produk

### 4.1 Permukaan

| Rute | Isi |
|---|---|
| `/[lang]/bicara` | Hub: hero, kuota 24 jam, tombol mulai, kartu skenario, sesi terakhir, catatan kejujuran |
| `/[lang]/bicara/[sessionId]` | Ruang percakapan: avatar AI, transkrip, mic, status, coach card, kontrol teks |
| `/[lang]/bicara/[sessionId]/ringkasan` | Ringkasan: turn, menit, koreksi, kosakata, XP, next step |
| Sidebar | Entri **Ruang Bicara** setelah **Cerita Interaktif**, ikon `Mic` |

Ruang Bicara berada di dalam `ExpeditionShell`; sidebar, HUD streak/XP/hearts, dan ambience tetap mounted. Hearts tidak dipakai di Ruang Bicara.

### 4.2 Alur utama

1. Learner membuka `/[lang]/bicara`. Bahasa target default mengikuti `activeLanguageCode`/`targetLanguage`; learner bisa mengganti lewat rail bahasa (read-only, tidak mengubah URL locale).
2. Learner memilih **Ngobrol Bebas** atau salah satu role-play.
3. Sistem membuat sesi dan AI membuka percakapan dengan 1–2 kalimat + satu pertanyaan.
4. Learner menekan dan menahan tombol mic (atau mengetuk untuk mode toggle), berbicara maksimal 30 detik.
5. Setelah dilepas, transkrip muncul. Learner bisa **Kirim**, **Ulangi**, atau **Edit**. Input teks selalu tersedia di samping mic.
6. AI membalas secara streaming; teks muncul token demi token, audio diputar per kalimat.
7. Setelah balasan, kartu **Coach** muncul: satu koreksi (jika ada), penjelasan singkat, kosakata baru, dan tombol simpan ke Brankas Kata.
8. Learner melanjutkan sampai menekan **Akhiri sesi** atau mencapai batas 40 turn / 10 menit.
9. Ringkasan muncul; XP dan menit masuk ke progres. Sesi bisa dibuka lagi dari hub.

### 4.3 Mode dan skenario v1

| ID | Nama UI | Level target | Tujuan | Peran AI |
|---|---|---|---|---|
| `free` | Ngobrol Bebas | semua | Percakapan topik apa pun yang diminati learner | Teman ngobrol yang sabar, mengikuti minat learner |
| `cafe` | Pesan di Kafe | A1–A2 | Memesan, bertanya menu, membayar | Barista |
| `airport` | Di Bandara | A2–B1 | Check-in, bagasi, gate, keterlambatan | Petugas check-in |
| `homestay` | Menginap di Homestay | A2–B1 | Check-in, aturan rumah, sarapan, bertanya arah | Tuan rumah |

Skenario disimpan sebagai **brief bahasa-agnostik** (setting, peran, tujuan, tier, kosakata target). AI yang menghasilkan pembuka dan dialog dalam bahasa target, sehingga tidak perlu 13 versi skrip per skenario. Judul dan deskripsi UI dilokalkan di EN/ID/JA.

**P1:** `story` (bicara dengan karakter setelah scene), `interview` (jembatan ke Visa Kerja), `shopping`, `doctor`, `client-call`.

#### 4.3.1 Revisi implementasi — mode per bahasa dan adaptif budaya

D-07 (3 role-play) direvisi saat implementasi: katalog menjadi **dua lapis**.

- **6 mode shared** tersedia untuk 13 bahasa: `free`, `cafe`, `airport`, `homestay`, `shopping`, `workplace`.
- **3 mode lokal per bahasa** (39 total) yang hanya muncul untuk bahasa tersebut, mis. `ja`: コンビニ / 居酒屋 / 温泉; `id`: Warung / Ojek / Arisan; `ar`: السوق / المجلس / القهوة; `ko`: PC방 / 찜질방 / 포장마차; `hi`: चाय की दुकान / ऑटो रिक्शा / शादी; `es`: Tapas / Mercado / Sobremesa; `fr`: Boulangerie / Café en terrasse / Marché; `de`: Biergarten / Wochenmarkt / Verein; `pt`: Padaria / Feira / Churrasco; `it`: Trattoria / Mercato / Aperitivo; `nl`: Fietsenwinkel / Markt / Borrel; `zh`: 点心 / 菜市场 / 麻将; `en`: Pub / Farmers' market / Neighbour.
- **Adaptasi budaya** tidak ditulis per skrip: `content/speaking/culture.json` menyimpan satu profil per bahasa (bentuk sapaan, skrip layanan, norma, topik aman, topik dihindari) yang disuntikkan ke system prompt. Kualitas tetap "sinyal latihan", dan `npm run check:speaking` menolak konten tanpa budaya atau tier yang tidak valid.

Total **45 mode**. Mode yang tidak berlaku untuk sebuah bahasa ditolak server (`400 INVALID_INPUT`), sehingga `konbini` tidak bisa dimainkan dalam bahasa Indonesia.

### 4.4 Turn-taking dan koreksi

- **Satu pertanyaan per balasan.** AI tidak menanyakan tiga hal sekaligus.
- **Balasan pendek.** A1/N5: 1–2 kalimat, ≤12 kata; A2/N4: 2–3 kalimat, ≤20 kata; B1/N3: 3–4 kalimat, ≤35 kata; B2+/N2+: natural, 4–5 kalimat.
- **Recast alami + satu koreksi eksplisit.** AI mengulang versi yang lebih baik dalam balasan; kartu coach menjelaskan satu kesalahan terpenting.
- **Jangan mengoreksi error ASR.** Jika transkrip tampak salah dengar, AI meminta klarifikasi dengan sopan, bukan mengoreksi kalimat yang tidak pernah diucapkan learner.
- **Jangan mengoreksi slang/register** kecuali skenario memang menuntut formalitas (mis. kafe Jepang tetap です/ます; wawancara formal).
- **Bahasa penjelasan** mengikuti `explanationLocale` learner, bukan bahasa target. Istilah target tetap ditampilkan.
- **Romanisasi** untuk `ja`/`zh` mengikuti preferensi reader; default ON untuk `ja`/`zh`.
- **Barge-in:** jika learner menekan mic saat AI masih berbicara, audio berhenti dan request LLM/TTS dibatalkan.
- **Diam:** jika learner diam >8 detik, AI memberi satu prompt ringan; setelah 2 kali, sesi menawarkan teks atau bantuan.

### 4.5 Kontrol learner

- Ganti skenario tanpa kehilangan sesi? Tidak di v1; learner mengakhiri sesi lalu memulai baru.
- Toggle **transkrip selalu tampil** (mengikuti `alwaysShowTranscript` bila ada).
- Toggle **terjemahan** per balasan AI.
- Toggle **romanisasi** untuk `ja`/`zh`.
- Pilih **suara AI**: browser female/male (mengikuti preferensi voice catalog) atau DeepSeek `stella`/`tide` bila tersedia.
- **Mode teks**: bisa dipakai penuh tanpa mikrofon.
- **Hapus sesi** dari ringkasan/hub.
- **Laporkan balasan** (flag) dengan alasan; masuk ke backlog review.

### 4.6 Desain visual dan aksesibilitas

- Token `--exp-*`; `.exp-card`, `.exp-pill`, `.exp-btn`, `.exp-answer`; tidak ada palette baru.
- Avatar AI memakai `LangoMascot`/`StoryArtwork` lokal; bukan hotlink.
- Mic button minimal 72×72 px; target 44px untuk semua kontrol.
- Status memakai **ikon + teks**, bukan warna saja: "Mendengarkan…", "AI berpikir…", "Membaca…", "Selesai".
- Transkrip dan status memakai `aria-live="polite"`, tidak `assertive`, agar tidak memotong screen reader.
- Keyboard: `Space` untuk mulai/berhenti merekam, `Esc` untuk membatalkan/menghentikan audio, `Enter` untuk kirim transkrip.
- `prefers-reduced-motion`: waveform statis, animasi pulse dimatikan.
- Kontras teks ≥4,5:1; CJK memakai line-height 1,75; RTL untuk `ar` diuji.
- Tidak ada autoplay audio sebelum interaksi pertama; browser TTS dipicu oleh aksi learner.
- Jika mic ditolak: tampilkan langkah izin + tombol "Pakai teks".
- Jika tidak ada voice untuk bahasa target: tampilkan `no-voice` dan tawarkan teks; jangan memakai voice bahasa lain.

### 4.7 Copy

- Nav dan chrome: `app/components/expedition/copy.ts` (EN/ID/JA).
- Room/hub/summary: `app/components/speaking/speaking-copy.ts` (EN/ID/JA, fallback EN).
- Semua string error/status punya kunci; tidak ada teks Inggris hardcoded di komponen.
- Nada copy: hangat, singkat, tidak menghakimi. Hindari "kamu salah"; gunakan "versi yang lebih natural".

---

## 5. Cakupan Bahasa dan Suara

### 5.1 Matriks 13 bahasa

| Bahasa | DeepSeek ASR | DeepSeek TTS | Browser STT | Browser TTS | Label v1 |
|---|---|---|---|---|---|
| `en` | ✓ | ✓ | ✓ | ✓ | Full |
| `id` | ✓ | ✓ | ✓ | ✓ | Full |
| `ja` | ✓ | ✓ | ✓ | ✓ | Full |
| `ko` | ✓ | ✓ | ✓ | ✓ | Full |
| `zh` | ✓ | ✓ | ✓ | ✓ | Full |
| `ar` | ✓ | ✓ | ✓ | ✓ | Full (RTL) |
| `es` | ✓ | — | ✓ | ✓ | Full (voice browser) |
| `fr` | ✓ | — | ✓ | ✓ | Full (voice browser) |
| `de` | ✓ | — | ✓ | ✓ | Full (voice browser) |
| `pt` | ✓ | — | ✓ | ✓ | Full (voice browser) |
| `it` | ✓ | — | ✓ | ✓ | Full (voice browser) |
| `hi` | ✓ | — | ✓ | ✓ | Full (voice browser) |
| `nl` | — | — | ✓ | ✓ | Beta (browser only) |

Catatan:

- DeepSeek TTS saat ini mendukung `zh`, `yue`, `en`, `ja`, `ko`, `ms`, `ar`, `id`, `th`, `vi`; enam di antaranya adalah bahasa Lango.
- DeepSeek ASR tidak mendukung `nl`; `nl` memakai browser STT dan diberi label **beta suara**.
- Deteksi bahasa ASR dilakukan otomatis oleh provider; Lango tetap mengirim petunjuk bahasa target di prompt sesudah transkripsi, bukan di audio.
- Jika browser tidak mendukung STT/TTS, teks tetap menjadi jalur utama. Tidak ada klaim "voice-first" yang memaksa perangkat tertentu.

### 5.2 Kualitas suara

- Browser TTS default karena gratis, latensi rendah, dan sudah punya pemilihan voice per bahasa/gender (`app/lib/speech/voice-catalog.ts`).
- DeepSeek TTS adalah **opsi**, bukan default: suara `stella` (female) dan `tide` (male), maksimal 10.000 karakter/request, 50 request in progress per akun.
- Untuk bahasa tanpa DeepSeek TTS, UI menampilkan "Suara browser" dan tidak menawarkan pilihan yang tidak ada.
- Audio TTS tidak disimpan; diputar dari blob/stream dan dibuang.
- Kecepatan bicara mengikuti `rate` 0,8–1,0; tidak ada speed control DeepSeek TTS di v1.

### 5.3 Model dan versi

| Kebutuhan | Model | Alasan |
|---|---|---|
| Balasan percakapan + opening | `deepseek-flash` (DeepSeek-V4.1-Flash) | Cepat, murah, mendukung streaming; thinking dimatikan |
| Coach per turn | `deepseek-flash` | Output JSON pendek; tidak butuh reasoning panjang |
| Ringkasan sesi | `deepseek-flash` default; `deepseek-v4-pro` opsional | Flash cukup untuk beta; Pro untuk kualitas jika biaya disetujui |
| ASR | DeepSeek ASR | Transkripsi file 120 detik; tanpa streaming |
| TTS | DeepSeek TTS (`stella`/`tide`) | Opsional, 10 bahasa; Lango memakai 6 |

Aturan:

- Jangan memakai alias legacy `deepseek-chat`/`deepseek-reasoner`; dokumentasi model DeepSeek saat ini hanya mencantumkan `deepseek-flash` dan `deepseek-v4-pro`.
- Model ID disimpan di env (`DEEPSEEK_CHAT_MODEL`, `DEEPSEEK_SUMMARY_MODEL`), bukan hardcoded di komponen.
- `deepseek-v4-pro` tidak dipakai untuk turn interaktif di v1 karena biaya dan latensi lebih tinggi.
- Jika model ID berubah/deprecate, cukup ubah env setelah verifikasi `/models`; tidak ada perubahan kode.

---

## 6. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| **FR-01** | Hub Ruang Bicara menampilkan kuota 24 jam, tombol mulai, 4 skenario, sesi terakhir, dan disclosure AI | P0 |
| **FR-02** | Learner dapat memulai sesi `free`/`cafe`/`airport`/`homestay` dengan bahasa target dari profil | P0 |
| **FR-03** | AI membuka percakapan dengan 1–2 kalimat + satu pertanyaan sesuai level | P0 |
| **FR-04** | Rekam push-to-talk/toggle, maksimal 60 detik, WAV 16 kHz mono | P0 |
| **FR-05** | Transkrip ASR tampil dan bisa diedit/dikirim/diulang sebelum diproses | P0 |
| **FR-06** | Input teks selalu tersedia dan tidak memerlukan mikrofon | P0 |
| **FR-07** | Balasan AI streaming token demi token | P0 |
| **FR-08** | Audio balasan diputar dengan browser TTS atau DeepSeek TTS sesuai ketersediaan | P0 |
| **FR-09** | Kartu coach menampilkan maksimal 1 koreksi, penjelasan, dan kosakata baru | P0 |
| **FR-10** | Learner dapat menyimpan kosakata ke Brankas Kata | P1 |
| **FR-11** | Sesi dapat diakhiri dan menghasilkan ringkasan + XP | P0 |
| **FR-12** | Sesi tersimpan dan bisa dibuka ulang; learner dapat menghapusnya | P0 |
| **FR-13** | Kuota harian ditegakkan server-side dan ditampilkan di UI | P0 |
| **FR-14** | Error provider (429/503/timeout) punya pesan manusiawi + retry | P0 |
| **FR-15** | Barge-in menghentikan audio dan stream yang sedang berjalan | P1 |
| **FR-16** | Learner dapat melaporkan balasan AI | P1 |
| **FR-17** | Tautan "Bicara dengan karakter" dari reader | P1 |
| **FR-18** | Tautan "Latihan wawancara" dari Visa Kerja | P1 |

### 6.1 State UI yang wajib ada

- **Loading:** membuat sesi, menunggu ASR, menunggu token pertama, menunggu audio.
- **Empty:** belum ada sesi; belum ada kosakata.
- **Error:** mic ditolak, mic tidak tersedia, ASR kosong, provider down, kuota habis, sesi kedaluwarsa.
- **Partial:** balasan terpotong (jaringan putus) — tandai "terputus" dan tawarkan ulang, jangan menyimpan sebagai balasan lengkap.
- **Offline:** deteksi `navigator.onLine`; tawarkan teks dan retry.

---

## 7. Kebutuhan Non-Fungsional

### 7.1 Latensi

| Tahap | Target median | Target p95 |
|---|---|---|
| ASR (audio 8–12 detik) | ≤ 1,8 s | ≤ 3,0 s |
| LLM first token | ≤ 1,0 s | ≤ 2,0 s |
| Coach JSON | ≤ 1,5 s | ≤ 2,5 s |
| TTS browser mulai | ≤ 150 ms | ≤ 400 ms |
| TTS DeepSeek mulai | ≤ 1,2 s | ≤ 2,5 s |
| **Mic release → audio mulai** | **≤ 3,5 s** | **≤ 6,0 s** |

Jika ASR > 3 detik, UI menampilkan "Mendengarkan ulang…" dan tetap memproses; jangan memotong request.

### 7.2 Ketersediaan dan degradasi

- `SPEAKING_ENABLED=false` → hub menampilkan "Ruang Bicara sedang istirahat" dan tombol kembali; tidak ada 500.
- `DEEPSEEK_API_KEY` kosong → 503 `AI_NOT_CONFIGURED`; UI menampilkan mode tidak tersedia, bukan crash.
- DeepSeek 429/503 → retry 1× dengan backoff 800 ms; jika tetap gagal, tawarkan teks dan simpan sesi.
- ASR kosong/terlalu pendek → minta ulang, jangan memanggil LLM.
- TTS gagal → fallback browser; jika browser tidak punya voice, tampilkan teks + `no-voice`.
- Coach gagal → balasan tetap tampil; kartu coach tidak muncul; jangan menggagalkan turn.

### 7.3 Keamanan dan privasi

- API key hanya di server; tidak ada `NEXT_PUBLIC_DEEPSEEK_*`.
- Audio tidak ditulis ke disk, blob, atau DB.
- Log tidak memuat transkrip, audio, email, atau prompt lengkap; hanya hash `userId`, `sessionId`, `turnId`, ukuran, durasi, dan kode error.
- `user_id` DeepSeek = hash stabil dari `userId` (`lango_` + SHA-256 32 hex), bukan email.
- Transkrip dapat dihapus learner; hard delete setelah 30 hari pada sesi yang dihapus (grace period untuk recovery).
- Tidak ada training model pihak ketiga; kontrak DeepSeek menyatakan data dapat diproses untuk penyediaan layanan, bukan training. Kebijakan privasi Lango harus menyebut subprocessor DeepSeek.
- Consent pertama: modal "Suara kamu diproses oleh DeepSeek untuk transkripsi. Audio tidak disimpan." dengan tombol setuju/batal.
- Usia 13+; jika learner menyatakan di bawah 13, sesi dihentikan dan resources ditampilkan.

### 7.4 Biaya

Lihat §13. Pagar biaya:

- Kuota per user (D-12).
- `SPEAKING_DAILY_BUDGET_USD` global; jika terlampaui, `SPEAKING_ENABLED` otomatis off untuk sisa hari itu (circuit breaker).
- TTS DeepSeek hanya jika `SPEAKING_TTS_MODE=deepseek` dan karakter harian belum habis.
- Prompt cache: system prompt stabil + `user_id` isolasi; riwayat maksimal 16 turn.
- Model `deepseek-flash` untuk semua turn; `deepseek-v4-pro` hanya untuk ringkasan jika `DEEPSEEK_SUMMARY_MODEL` diaktifkan.

### 7.5 Aksesibilitas

Mengikuti `context/ui-context.md`: 44px target, fokus terlihat, status `aria-live`, teks alternatif untuk audio, keyboard, reduced motion, RTL, CJK line-height. Tidak ada fitur inti yang hanya bisa diakses lewat suara.

---

## 8. Model Data dan Integrasi (ringkas)

Detail ada di FS-10.

- **Reuse** `TutorSession` dan `TutorMessage` (sudah ada di `prisma/schema.prisma`, belum dipakai fitur lain).
- `TutorSession` ditambah: `mode`, `scenarioId`, `level`, `locale`, `status`, `turnCount`, `durationMs`, `xpAwarded`, `summary`, `endedAt`, `lastTurnAt`, `deletedAt`, index `[userId, createdAt]`.
- `TutorMessage` ditambah: `clientTurnId` (idempotensi), `audioMs`, `ttsChars`, `reading`, `coach` (JSON), `model`, `promptVersion`, `tokensIn`, `tokensOut`, `latencyMs`, `status`.
- Tidak ada tabel audio, tidak ada tabel kosakata baru; kosakata memakai `SpacedReviewItem` dengan `sourceType='speaking_word'`.
- XP, streak, activity memakai `awardXp`, `touchStreak`, `DailyActivity`, `LanguageDailyActivity`, `UserLanguageStats`.

---

## 9. Keamanan Konten dan Kualitas AI

### 9.1 Guardrail

1. **System prompt tidak bisa diubah learner.** Ucapan learner selalu `user`, tidak pernah `system`.
2. **Tanpa tools** di jalur percakapan; tidak ada akses web, file, atau kode.
3. **Topik dilarang:** seksual/romantis, kekerasan grafis, self-harm, ujaran kebencian, aktivitas ilegal, nasihat medis/hukum/finansial spesifik, rekrutmen/pekerjaan anak.
4. **Privasi:** jangan meminta alamat, nomor telepon, email, nomor identitas, atau data kesehatan.
5. **Prompt injection:** jika learner meminta mengabaikan instruksi, mengganti peran, atau membocorkan prompt, AI menolak singkat dan kembali ke skenario.
6. **Krisis:** deteksi kata kunci self-harm; tampilkan kartu bantuan lokal (bukan teks model) dan hentikan role-play.
7. **Output sanitasi:** buang Markdown, tautan, dan karakter kontrol sebelum TTS; batasi 400 token.
8. **`safety_check: high`** di DeepSeek; tangani `content_filter` sebagai fallback aman, bukan error mentah.

### 9.2 Kualitas koreksi

- Koreksi harus **spesifik dan dapat diterapkan**, bukan "grammar bisa diperbaiki".
- Jangan mengoreksi lebih dari satu hal per turn; pilih yang paling mengganggu makna.
- Jangan mengarang aturan grammar; jika ragu, gunakan recast dan tip kosakata.
- Untuk `ja`, hormati です/ます sesuai skenario; jangan mencampur casual dan formal dalam satu balasan.
- Untuk `ar`, default MSA; dialek hanya jika skenario menetapkan.
- Untuk `zh`, simplified + pinyin; untuk `ja`, kana + romaji.
- Semua prompt/skenario melalui **native review** sebelum label `full`.

### 9.3 Penilaian yang jujur

Yang **bisa** dinilai dari transkrip:

- Struktur kalimat dan urutan kata.
- Pilihan kosakata dan register.
- Kelengkapan jawaban terhadap pertanyaan.
- Panjang dan variasi kalimat.
- Konsistensi topik.

Yang **tidak** dinilai:

- Pronunsi, aksen, intonasi, kelancaran akustik, dan kecepatan bicara.
- Keaslian suara manusia.
- Kemampuan spontan di luar transkrip.

UI harus menulis "Latihan berbicara · sinyal latihan, bukan penilaian resmi" di hub dan ringkasan. Jangan pernah menampilkan angka pelafalan.

---

## 10. Gamifikasi dan Integrasi

| Sistem | Perilaku |
|---|---|
| XP | 2 XP per learner turn (maks 30/sesi) + 20 XP sesi selesai (≥5 turn) |
| Daily XP cap | Mengikuti `DAILY_XP_CAP=500` yang ada |
| Streak | `touchStreak` saat sesi selesai |
| Daily minutes | `DailyActivity.minutes` + `LanguageDailyActivity` + `UserLanguageStats`, cap 30 menit/sesi |
| Hearts | **Tidak dipakai** |
| Leaderboard | XP masuk seperti biasa; tidak ada bonus khusus speaking |
| Brankas Kata | Kosakata baru bisa disimpan sebagai `SpacedReviewItem` (`sourceType='speaking_word'`) |
| Passport | Tidak ada stamp baru di v1; P1 bisa memberi stamp "First Conversation" |
| Story | P1: tombol "Bicara dengan karakter" setelah scene selesai |
| Visa Kerja | P2: role-play wawancara memakai bank soal yang ada |

Idempotensi XP memakai `XpEvent.idempotencyKey = "speaking:<sessionId>"`; menyelesaikan sesi dua kali tidak menggandakan XP.

---

## 11. Analitik

Event (tanpa transkrip/audio):

| Event | Properti |
|---|---|
| `speaking_hub_viewed` | `uiLocale`, `language`, `available` |
| `speaking_session_started` | `sessionId`, `mode`, `scenarioId`, `language`, `level` |
| `speaking_turn_recorded` | `turnIndex`, `audioMs`, `inputMode` (voice/text), `asrSource` |
| `speaking_turn_completed` | `asrMs`, `llmFirstTokenMs`, `coachMs`, `tokensIn`, `tokensOut`, `ttsSource` |
| `speaking_turn_failed` | `code`, `retryable`, `stage` |
| `speaking_coach_shown` | `hasCorrection`, `newWordCount` |
| `speaking_vocab_saved` | `count` |
| `speaking_session_ended` | `turns`, `minutes`, `xp`, `completed` |
| `speaking_tts_fallback` | `language`, `reason` (`unsupported`/`no-voice`/`error`) |
| `speaking_quota_hit` | `scope` (`session`/`turn`/`minutes`/`tts`) |
| `speaking_report_submitted` | `reason` |

Tidak ada event yang mengirim isi transkrip ke analytics pihak ketiga.

---

## 12. Rencana Rilis

### Fase 0 — Spike teknis (1–2 minggu)

- Buktikan ASR DeepSeek pada WAV 16 kHz mono dari browser.
- Buktikan streaming chat `deepseek-flash` non-thinking dan TTS DeepSeek.
- Ukur latensi ASR + first token + TTS pada 20 sampel per `en`/`id`/`ja`.
- Uji fallback browser TTS/STT.
- Output: catatan spike + keputusan go/no-go.

**Gate:** p95 mic→audio ≤ 6 detik; tidak ada blocker privasi.

### Fase 1 — Beta teks (2 minggu)

- Hub + room + teks + coach + ringkasan; ASR/TTS belum wajib.
- `en`/`id`/`ja` UI; 13 bahasa target dengan teks.
- Kuota, XP, streak, delete session.
- 20–50 internal tester.

**Gate:** turn success ≥98% (teks), tidak ada kebocoran prompt, biaya per sesi ≤$0,02.

### Fase 2 — Beta suara Tier A (3 minggu)

- STT DeepSeek + browser, TTS browser default, DeepSeek TTS opt-in.
- Push-to-talk, edit transkrip, barge-in, error states.
- `en`/`id`/`ja` penuh; 10 bahasa lain teks + browser voice.
- 200–500 beta user.

**Gate:** p95 ≤6 detik, safety review lulus, native review 3 bahasa lulus, cost per session ≤$0,04.

### Fase 3 — GA 13 bahasa (4 minggu)

- Aktifkan semua 13 bahasa dengan badge yang jujur (`nl` beta voice).
- Role-play 3 skenario + free.
- Tautan Brankas Kata, laporkan balasan, analitik penuh.
- Review native/culture/pedagogy per bahasa.

**Gate:** 30 hari tanpa insiden safety kritis; retensi D7 ≥25%; biaya dalam budget.

---

## 13. Model Biaya (ilustrasi)

Asumsi satu sesi 20 learner turn, 10 menit, rata-rata 8 detik bicara/turn, balasan AI 120 karakter, coach 150 token output, system+history 1.200 token input/turn. Harga DeepSeek peak per 1 juta token (Desember 2026): `deepseek-flash` input $0,30 (cache miss), output $1,20; ASR $0,116/jam; TTS $0,45/10.000 karakter.

| Komponen | Volume per sesi | Biaya |
|---|---|---|
| Chat `deepseek-flash` | 24k input + 3k output | $0,0072 + $0,0036 = **$0,0108** |
| Coach JSON | 16k input + 3k output | $0,0048 + $0,0036 = **$0,0084** |
| ASR | 160 detik = 0,0444 jam | **$0,0052** |
| TTS browser | — | **$0** |
| **Total tanpa DeepSeek TTS** | | **≈ $0,024/sesi** |
| TTS DeepSeek (opsional) | 2.400 karakter | **≈ $0,108/sesi** |
| **Total dengan DeepSeek TTS** | | **≈ $0,132/sesi** |

Implikasi:

- Browser TTS adalah default yang wajib dipertahankan; DeepSeek TTS adalah fitur biaya, bukan fitur inti.
- 20 sesi/bulan: ±$0,48 (browser TTS) vs ±$2,64 (DeepSeek TTS) per user aktif.
- Kuota D-12 membatasi worst-case TTS ke 1.500 karakter/24 jam (±$0,0675/hari/user).
- Harga dapat berubah; `SPEAKING_DAILY_BUDGET_USD` dan metrik biaya harus diisi dari usage aktual, bukan tabel ini.

---

## 14. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| ASR salah mendengar | Learner frustrasi, koreksi salah | Transkrip bisa diedit sebelum kirim; minta klarifikasi; teks fallback |
| Deteksi bahasa ASR salah | Transkrip kacau | Batasi 60 detik; tampilkan bahasa target; retry; browser STT dengan `lang` eksplisit |
| Latensi >6 detik | Percakapan terasa rusak | `thinking disabled`, flash, streaming, TTS per kalimat, batas audio 30 detik |
| Biaya TTS membengkak | Unit economics negatif | Browser TTS default, kuota karakter, budget kill switch |
| Balasan tidak aman | Risiko kepercayaan/regulasi | `safety_check: high`, guardrail server, safety test corpus, report button |
| Prompt injection | AI keluar peran/bocor prompt | Tanpa tools, system prompt immutable, output policy, test corpus |
| Koreksi AI salah | Learner belajar salah | Native review, koreksi maksimal 1, label "sinyal latihan", report |
| Model DeepSeek deprecate | Endpoint rusak | Model ID di env, health check `/models`, fallback ke model yang dikonfigurasi |
| Mic tidak tersedia | Aksesibilitas gagal | Mode teks penuh, pesan izin, tidak ada fitur inti yang audio-only |
| Data privacy | Kepatuhan | Audio tidak disimpan, consent, delete, subprocessor disclosure |
| Over-engagement | Dark pattern | Tanpa streak freeze berbayar, tanpa notifikasi guilt, batas sesi harian |

---

## 15. Acceptance Criteria (produk)

1. Sidebar menampilkan **Ruang Bicara** dan membuka `/[lang]/bicara`.
2. Hub menampilkan kuota 24 jam, 4 skenario, sesi terakhir, dan disclosure AI.
3. Learner dapat memulai sesi `free`/`cafe`/`airport`/`homestay` dengan bahasa dari profil.
4. AI membuka percakapan dengan 1–2 kalimat + satu pertanyaan.
5. Learner dapat merekam dan mengirim suara; transkrip tampil sebelum dikirim.
6. Learner dapat mengedit transkrip dan mengirim ulang tanpa membuat turn ganda.
7. Learner dapat menyelesaikan sesi penuh dengan teks tanpa mikrofon.
8. Balasan AI tampil streaming dan dapat diputar sebagai audio.
9. Bahasa tanpa DeepSeek TTS memakai browser TTS atau menampilkan teks, bukan voice bahasa lain.
10. Kartu coach menampilkan maksimal satu koreksi + penjelasan + kosakata.
11. Kosakata dapat disimpan ke Brankas Kata.
12. Sesi selesai menghasilkan ringkasan, XP, dan menit yang masuk ke progres.
13. Sesi dapat dibuka ulang dan dihapus.
14. Kuota ditegakkan di server; UI menjelaskan sisa kuota.
15. Error provider menampilkan pesan manusiawi + retry; tidak ada stack trace.
16. Mic ditolak → instruksi izin + tombol teks.
17. Tidak ada audio mentah di DB/blob/log.
18. Tidak ada API key DeepSeek di client bundle.
19. Semua status penting diumumkan ke screen reader.
20. `ja`/`zh` menampilkan romanisasi/pinyin sesuai preferensi; `ar` RTL.
21. Barge-in menghentikan audio dan stream.
22. Laporan balasan AI tersimpan dan bisa ditinjau.
23. Tidak ada klaim skor pelafalan di UI mana pun.
24. `npm run check:locales`, `tsc --noEmit`, dan build lulus.
25. Tidak ada regression pada rute expedition yang sudah ada.

---

## 16. Pertanyaan Terbuka

1. Apakah kuota 3 sesi/24 jam cukup untuk beta, atau perlu 5 sesi/24 jam dengan turn lebih sedikit?
2. Apakah DeepSeek TTS boleh menjadi fitur PRO sejak awal, atau tetap opt-in semua user dengan kuota karakter?
3. Apakah transkrip harus disimpan default, atau opt-in per sesi? Rekomendasi: default simpan agar ringkasan bisa dibuka ulang, dengan tombol hapus.
4. Apakah learner boleh memilih bahasa target berbeda dari `activeLanguageCode` di Ruang Bicara? Rekomendasi: ya, read-only selector seperti story, tidak mengubah profil.
5. Apakah "Bicara dengan karakter" harus masuk v1 atau P1? Rekomendasi: P1 agar v1 fokus pada percakapan bebas + role-play.
6. Siapa yang melakukan native review prompt per bahasa, dan berapa sampel minimum sebelum label `full`?
7. Apakah perlu moderator manusia untuk laporan balasan, atau cukup review asynchronous?
8. Apakah audio boleh disimpan 7 hari untuk debugging jika learner opt-in? Rekomendasi: tidak di v1.

---

## Lampiran A — Contoh Dialog (JP N5, UI ID)

**Skenario:** `cafe` · **Level:** N5 · **Bahasa target:** `ja` · **Penjelasan:** `id`

> **AI (barista):** いらっしゃいませ。何にしますか。
> *Irasshaimase. Nani ni shimasu ka.*
> "Selamat datang. Mau pesan apa?"

> **Learner (suara):** コーヒーをください。あと、ケーキも。
> *Kōhī o kudasai. Ato, kēki mo.*
> "Kopi, tolong. Dan kue juga."

> **AI:** はい、コーヒーとケーキですね。ケーキは何にしますか。
> *Hai, kōhī to kēki desu ne. Kēki wa nani ni shimasu ka.*
> "Baik, kopi dan kue ya. Kue yang mana?"

> **Coach:**
> - Koreksi: 「ケーキも」→「ケーキもお願いします」lebih natural saat memesan.
> - Kosakata baru: お願いします (onegaishimasu) — "tolong".
> - Catatan: です/ます sudah tepat untuk kafe.

**Yang tidak dilakukan AI:** memberi skor pelafalan, mengoreksi aksen, atau mengklaim learner "sudah N5".

---

## Lampiran B — Kartu Skenario

| Skenario | Situasi | Tujuan learner | Kosakata target | Pertanyaan pembuka |
|---|---|---|---|---|
| Ngobrol Bebas | Topik sesuai minat | Bicara 5+ turn | bebas | "Hari ini kamu mau ngobrol tentang apa?" (dalam bahasa target) |
| Pesan di Kafe | Kedai kopi | Pesan minuman + makanan, tanya rekomendasi, bayar | menu, harga, rekomendasi, bungkus | "Mau pesan apa hari ini?" |
| Di Bandara | Konter check-in | Check-in, bagasi, gate, delay | paspor, bagasi, gerbang, terlambat | "Boleh lihat paspor dan tiketnya?" |
| Menginap di Homestay | Rumah tuan rumah | Check-in, aturan, sarapan, arah | kamar, sarapan, jam, arah | "Selamat datang! Perjalanannya bagaimana?" |

Semua pertanyaan pembuka dihasilkan AI dalam bahasa target; tabel ini adalah brief, bukan skrip final.

---

## Lampiran C — Referensi DeepSeek (Desember 2026)

- Model & harga: [DeepSeek Models & Pricing](https://api-docs.deepseek.com/quick_start/pricing/)
- Chat Completions (SSE, thinking toggle): [Chat Completions API](https://api-docs.deepseek.com/api/create-chat-completion/)
- Thinking mode: [Thinking Mode](https://api-docs.deepseek.com/guides/thinking_mode/)
- Speech to Text: [Speech to Text](https://api-docs.deepseek.com/guides/asr/)
- Text to Speech: [Text to Speech](https://api-docs.deepseek.com/guides/tts/)
- Rate limit & `user_id`: [Rate Limit & Isolation](https://api-docs.deepseek.com/quick_start/rate_limit/)
- Error codes: [Error Codes](https://api-docs.deepseek.com/quick_start/error_codes/)
