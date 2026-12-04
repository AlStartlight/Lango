# PRD — Jejak Kota: Gamifikasi Pembelajaran Bahasa Berbasis Urban Legend

**Status:** Draft untuk persetujuan  
**Versi:** 1.0  
**Tanggal:** 2026-12-01  
**Pemilik:** Product  
**Reviewer:** Design, Engineering, Content, Data, Legal, Trust & Safety, Accessibility  
**Spec terkait:** `docs/PRD-story-first-curriculum.md`, `docs/PRD-multilingual-learning.md`, `context/feature-specs/07-user-friendly-learning-ui.md`  
> **Implementation status (2026-12-01):** P0 pilot slice shipped for `ja` — `/[lang]/jejak` hub, case map, scene player, 27 exercises, clue collection, evidence board, sealed-case archive, XP/streak/soft hearts, three daily quests, and honest 13-language availability. Progress reuses `LessonProgress`, `StorySceneProgress`, `ExerciseAttempt`, `XpEvent` and `UserStats`; no schema migration was added. The case is labelled beta with native/cultural/pedagogy review pending. League, shop, seasons, audio assets, additional languages, and the full 130-case library remain future work.

---

## 0. Ringkasan Keputusan yang Diminta

| ID | Keputusan | Rekomendasi | Dampak jika ditolak |
|---|---|---|---|
| **JK-01** | Bentuk produk | **Jejak Kota** adalah lapisan pengalaman baru di dalam Lango Expedition, bukan aplikasi terpisah | Harus membangun auth, progres, HUD, dan konten baru dari nol |
| **JK-02** | Hubungan dengan story-first | Jejak Kota adalah **sisi malam** dari 13 dunia cerita yang sudah ada; memakai karakter, latar, dan engine yang sama | Membuat 13 dunia baru; biaya konten dan konsistensi naik drastis |
| **JK-03** | Genre konten | **Misteri urban legend original**, rating 13+, suspense ringan; bukan horor grafis | Kehilangan diferensiasi; konten generik |
| **JK-04** | Struktur konten | 1 Berkas = 3 Bab × 3 Adegan = **9 Adegan**; 1 Adegan 5–7 menit, 4–6 latihan | Sesi terlalu panjang atau terlalu pendek untuk kebiasaan harian |
| **JK-05** | Volume rilis | **Season 1:** 13 bahasa × 1 Berkas = 13 Berkas. **Full library:** 5 tier × 2 Berkas = **10 Berkas/bahasa** = 130 Berkas | Tidak ada target konten yang bisa diuji; rilis tidak terukur |
| **JK-06** | Cakupan gamifikasi P0 | XP, streak, hearts, Jejak Harian, peta Berkas, Arsip, peti deterministik, toko dengan mata uang hasil belajar | Retensi harian lemah; fitur terasa seperti reader biasa |
| **JK-07** | Cakupan gamifikasi P1 | Liga Jejak mingguan, Rantai Jejak (friend streak), Musim, eksperimen | Kompetisi dan alasan sosial untuk kembali belum ada |
| **JK-08** | Liga | **Opt-in**, pseudonim, cohort 30 orang, promosi/degradasi, skor XP yang dibatasi; **tidak ada leaderboard global all-time** | Ranking global menekan learner baru dan bertentangan dengan prinsip story-first |
| **JK-09** | Monetisasi | Tidak ada pay-to-continue, tidak ada loot box, tidak ada jual XP/nyawa. Mata uang hanya diperoleh dari belajar; kosmetik opsional nanti | Risiko dark pattern, churn, dan reputasi |
| **JK-10** | Hearts | 5 hearts, regen 30 menit; habis → **Latihan Tenang** tanpa hearts dan tanpa XP, progres tetap tersimpan | Learner terblokir; pengalaman terasa menghukum |
| **JK-11** | Streak | Cukup 1 Adegan, 10 kartu review, atau 5 menit belajar/hari; freeze maksimal 2; repair 48 jam; tanpa copy yang mempermalukan | Streak menjadi sumber kecemasan, bukan kebiasaan sehat |
| **JK-12** | Orisinalitas | Semua plot, dialog, karakter, soal, audio, dan seni **original**; motif folklor publik boleh dipakai, bukan menyalin karya berhak cipta | Risiko hukum dan takedown |
| **JK-13** | Peran AI | AI hanya untuk drafting offline; publikasi wajib review native, budaya, pedagogi, dan legal | Kualitas bahasa dan representasi budaya tidak dapat dipertanggungjawabkan |
| **JK-14** | Rating & keamanan | 13+; tanpa gore, seks, self-harm, kekerasan grafis, atau eksploitasi tragedi nyata; tersedia **Mode Siang** | Risiko distress, moderasi, dan penolakan app store |
| **JK-15** | Pilot | `ja`, `zh`, `en`, `id` — masing-masing 2 Berkas (8 Berkas, 72 Adegan) | Pilot terlalu luas; kualitas tidak terkontrol |
| **JK-16** | Platform | Memakai `ExpeditionShell`, token `--exp-*`, `XpEvent`, `DailyActivity`, `SpacedReviewItem`, dan engine cerita yang ada | Duplikasi UI, progres, dan biaya engineering |
| **JK-17** | North Star | **Weekly Case Learners (WCL):** learner aktif mingguan yang menyelesaikan minimal 1 Bab Berkas per minggu | Metrik hanya mengukur kunjungan, bukan pengalaman belajar |
| **JK-18** | Dokumen lanjutan | Jika disetujui, buat `context/feature-specs/10-jejak-kota.md` sebelum implementasi | Engineering menebak detail kontrak dan data |

> **Rekomendasi angka:** 1 Berkas = 9 Adegan adalah unit yang cukup kecil untuk diselesaikan dalam 2–3 sesi, tetapi cukup besar untuk terasa seperti satu misteri utuh. Season 1 sengaja hanya 1 Berkas per bahasa agar kualitas dan review budaya tidak dikorbankan; full library tumbuh setelah pipeline review terbukti.

---

## 1. Ringkasan Eksekutif

Lango sudah punya bahan yang jarang dimiliki aplikasi bahasa: **13 dunia cerita original**, 26.000 Adegan, karakter berulang, sistem SRS, XP, streak, hearts, dan shell belajar yang konsisten. Yang belum ada adalah **alasan untuk membuka aplikasi besok** yang lebih kuat daripada kewajiban menyelesaikan soal.

Duolingo menang bukan karena fiturnya paling canggih, tetapi karena loop-nya jelas: satu pelajaran pendek, umpan balik langsung, streak, liga, dan hadiah kecil yang datang lagi besok. PRD ini mengambil **mekanik yang terbukti** itu, lalu menggantinya dengan pengalaman yang khas Lango: **menyelidiki urban legend dari kota bahasa yang sedang dipelajari**.

**Jejak Kota** adalah lapisan investigasi mingguan di dalam Lango Expedition:

- Setiap bahasa punya **Arsip Kota** yang menyimpan cerita yang tidak masuk berita.
- Learner menjadi **Penjaga Jejak**; dibimbing oleh **Kurator** dan tokoh lokal dari dunia cerita yang sudah ada.
- Setiap **Berkas** adalah satu misteri urban legend original, terdiri dari 3 Bab dan 9 Adegan.
- Latihan bahasa tidak berdiri sendiri: jawaban benar mengumpulkan **Petunjuk**, dan Petunjuk dipakai untuk menyusun **Papan Bukti** serta menyimpulkan kasus.
- Hadiahnya bukan hanya XP: ada **Segel**, **Arsip**, **Liga Jejak**, **Rantai Jejak**, dan **Musim** yang menghubungkan kasus-kasus lintas bahasa.

**Diferensiasi:** Duolingo membuat belajar terasa seperti game. Jejak Kota membuat belajar terasa seperti **menonton serial misteri yang kamu ikut pecahkan**—dengan bahasa target sebagai alat utamanya, bukan hiasan.

**Definisi sukses:** learner baru membuka Berkas pertama dalam 24 jam, menyelesaikan Bab pertama dalam 7 hari, kembali karena penasaran dengan kelanjutan kasus, dan masih mengingat kosakata kasus itu 30 hari kemudian.

---

## 2. Konteks dan Masalah

### 2.1 Baseline produk saat ini

| Area | Kondisi saat ini | Implikasi |
|---|---|---|
| Shell belajar | `ExpeditionShell` menampilkan streak, XP, hearts, target harian | Fondasi HUD sudah ada; tidak perlu membuat shell baru |
| Konten cerita | 13 bahasa, 26.000 Adegan, 130.000 learning object; review manusia masih backlog | Bahan cerita dan karakter tersedia, tetapi belum ada lapisan misteri urban legend |
| Latihan | `/[lang]/practice` menilai jawaban di server, memakai soal cerita | Bisa dipakai ulang untuk latihan Jejak Kota |
| Liga | `/[lang]/leaderboard` meranking **XP global all-time** | Tidak fair untuk learner baru; bukan liga mingguan, tidak opt-in |
| Toko | `/[lang]/store` menampilkan peti dan kosmetik sebagai “coming soon” | Ekonomi hadiah belum ada; jangan memalsukan hasil |
| Progres | `StorySceneProgress`, `ExerciseAttempt`, `XpEvent`, `DailyActivity`, `SpacedReviewItem` | Bisa menjadi tulang punggung data; tidak perlu model progres baru dari nol |
| PRD story-first | Non-goal: “tidak ada leaderboard global” dan “tidak ada gamifikasi yang menekan” | Perlu revisi sempit: liga mingguan opt-in diperbolehkan; leaderboard global all-time tetap dilarang |

### 2.2 Masalah yang diselesaikan

1. **Tidak ada alasan emosional untuk kembali.** Streak saat ini bergantung pada disiplin, bukan rasa penasaran.
2. **Gamifikasi belum menjadi loop.** XP, hearts, dan leaderboard ada sebagai elemen terpisah, bukan sistem yang saling menguatkan.
3. **Konten misteri belum ada.** Dunia cerita Lango hangat dan slice-of-life; belum ada genre yang membuat learner ingin membuka “bab berikutnya”.
4. **Ranking global menekan learner baru.** Leaderboard all-time membuat learner dengan 40 XP melihat seseorang dengan 40.000 XP, lalu berhenti.
5. **Hadiah belum bermakna.** Toko belum punya ekonomi; peti belum bisa dibuka; tidak ada koleksi yang layak dikejar.
6. **Tidak ada jembatan antara belajar dan rasa penasaran.** Latihan selesai, skor muncul, lalu learner keluar.

### 2.3 Mengapa sekarang

- **Aset cerita sudah ada.** Jejak Kota tidak perlu membangun 13 dunia dari nol; ia memakai sisi malam dari dunia yang sudah dikenal.
- **Shell dan progres sudah ada.** Investasi engineering bisa diarahkan ke loop, konten, dan kualitas—bukan plumbing.
- **Diferensiasi makin penting.** Aplikasi bahasa lain bisa meniru streak dan liga; dunia urban legend yang original dan akurat secara budaya jauh lebih sulit ditiru.
- **Review manusia adalah bottleneck.** Rilis 1 Berkas per bahasa lebih realistis daripada menjanjikan 130 Berkas sekaligus.
- **Risiko dark pattern nyata.** Semakin lama ekonomi gamifikasi dibangun tanpa aturan, semakin besar kemungkinan meniru mekanik yang menekan learner.

### 2.4 Apa yang diambil—dan tidak diambil—dari Duolingo

**Diambil (mekanik, bukan ekspresi):**
- Pelajaran pendek dengan umpan balik langsung.
- Path/quest map yang jelas.
- Streak, XP, hearts, daily quests, league, chest, friend streak.
- Karakter pendamping dan narasi yang berulang.
- Notifikasi pengingat yang bisa diatur.

**Tidak diambil:**
- Maskot, nama, copy, ikon, palet hijau, atau aset visual Duolingo.
- Bank kalimat, terjemahan, audio, atau soal Duolingo.
- Loot box, pay-to-continue, iklan yang memaksa, atau jual nyawa.
- Ranking global all-time yang mempermalukan learner baru.
- Streak shaming, FOMO buatan, atau timer yang menghukum.

**Ditambahkan (diferensiasi Lango):**
- Petunjuk yang dikumpulkan dari jawaban benar.
- Papan Bukti dan deduksi akhir kasus.
- Urban legend lokal yang original dan direview budaya.
- Arsip kota lintas bahasa.
- Liga mingguan dengan skor yang dibatasi anti-farming.
- Mode Siang dan kontrol intensitas horor.

---

## 3. Visi, Positioning, dan Prinsip

### 3.1 Visi

> **Belajar bahasa seperti menyelidiki kota: setiap kata membuka satu petunjuk, setiap petunjuk membuka satu cerita yang tidak ingin kamu lepaskan.**

### 3.2 Positioning

Jejak Kota bukan pengganti kurikulum. Ia adalah **lapisan pengalaman** yang membuat kurikulum terasa hidup:

- Untuk learner baru: pintu masuk yang menyenangkan dan tidak menakutkan.
- Untuk learner yang sudah belajar: koleksi kasus, tantangan mingguan, dan alasan untuk kembali.
- Untuk polyglot: 13 Arsip Kota dengan cerita yang berbeda, progres terpisah per bahasa.

**Bukan:** sertifikasi resmi, pengganti tutor, atau klaim bahwa urban legend yang diceritakan adalah fakta.

### 3.3 Prinsip produk

1. **Cerita dulu, soal kemudian.** Soal harus terasa seperti alat investigasi, bukan ujian yang menyela cerita.
2. **Penasaran, bukan tekanan.** Cliffhanger boleh; paywall, timer, dan rasa malu tidak boleh.
3. **Budaya adalah latar, bukan kostum.** Kota, makanan, musim, sopan santun, dan ketakutan kolektif harus spesifik dan direview.
4. **Original sejak awal.** Tidak ada copy-paste dari Duolingo, film, novel, podcast, atau berita nyata.
5. **Hadiah harus bisa dijelaskan.** Setiap XP, Permata, peti, dan badge punya rumus dan batas.
6. **Kalah tidak memblokir.** Jawaban salah memberi penjelasan dan jalan keluar; hearts tidak boleh menjadi dinding.
7. **Ranking harus fair.** Cohort kecil, opt-in, skor dibatasi, dan tidak ada global all-time.
8. **Aksesibel sejak desain.** Transkrip, mode siang, reduced motion, RTL, dan screen reader bukan tambahan akhir.
9. **Satu akun, banyak kota.** Progres, koleksi, dan liga per bahasa terpisah; streak global.
10. **Konten adalah data berversi.** Setiap Berkas punya ID, versi, reviewer, status, dan audit trail.

### 3.4 Non-goals

- Film, serial video, atau animasi penuh.
- Multiplayer real-time, voice chat, atau feed sosial.
- Gacha, loot box, pasar pemain, atau cryptocurrency.
- Klaim bahwa cerita adalah kejadian nyata atau ajakan melakukan ritual.
- Horror grafis, jumpscare wajib, kekerasan seksual, self-harm, atau eksploitasi tragedi.
- Ranking global all-time atau kompetisi dengan hadiah uang.
- Monetisasi yang menjual XP, nyawa, atau posisi liga.
- Pengganti review manusia untuk konten yang dipublikasikan.

---

## 4. Target Pengguna dan Jobs to Be Done

### 4.1 Persona utama

| Persona | Profil | Kebutuhan | Pemicu | Risiko churn |
|---|---|---|---|---|
| **Rani, 24** | Karyawan Jakarta, belajar Jepang N5 | Sesi 10 menit, cerita yang bikin penasaran, furigana/romaji, penjelasan Indonesia | Ingin bisa menonton anime tanpa subtitle | Teks terlalu sulit; horor berlebihan |
| **Bagas, 31** | Profesional, Inggris B1→B2 | Konten dewasa yang tidak kekanak-kanakan; misteri, listening, kosakata kerja | Promosi | Cerita terasa seperti buku anak |
| **Sari, 22** | Mahasiswa Yogyakarta, ingin bahasa Indonesia formal | Cerita lokal, budaya, kosakata kerja | Magang | Terasa seperti pelajaran sekolah |
| **Dimas, 29** | Polyglot, sudah belajar Jepang & Spanyol | Satu akun, banyak kota, progres dan liga terpisah | Ingin bahasa ketiga | Harus mulai dari nol; koleksi tercampur |
| **Nadia, 35** | Commuter, 40 menit per jalan | Audio, resume, sesi pendek | Perjalanan harian | Tidak bisa hands-free; audio jelek |
| **Maya, 35** | Reviewer budaya/native | Alat review, checklist, konteks level, audit trail | Kapasitas review | Alur manual; tidak ada insentif kualitas |

### 4.2 Jobs to be done

| Job | Konteks | Keberhasilan |
|---|---|---|
| “Saya ingin belajar bahasa tanpa merasa sedang ujian.” | 10 menit sebelum tidur | Menikmati cerita, ingin tahu kelanjutannya, tetap belajar |
| “Saya ingin tahu apakah saya benar-benar paham.” | Setelah beberapa bab | Bisa menyusun bukti dan menyimpulkan kasus dalam bahasa target |
| “Saya ingin alasan untuk kembali besok.” | Rutinitas sibuk | Ada satu bab pendek, satu petunjuk, dan satu misteri yang belum selesai |
| “Saya ingin belajar bahasa kedua tanpa akun baru.” | Polyglot | Satu akun, banyak Arsip, progres dan liga per bahasa |
| “Saya ingin memahami budaya, bukan hanya kata.” | Traveler/relokasi | Tahu apa yang sopan, apa yang dipercaya orang, dan bagaimana kota itu bercerita |

---

## 5. Konsep Pengalaman: Jejak Kota

### 5.1 Dunia dan meta-narasi

Di setiap kota Lango ada **Arsip Kota**: ruang fiksi yang menyimpan cerita yang tidak masuk berita—bisikan di peron, lampu yang menyala sendiri, pesanan yang datang sebelum pemesannya.

Learner adalah **Penjaga Jejak**, anggota baru Arsip. Setiap kota punya **Kurator** (suara yang memandu) dan **tokoh lokal** dari dunia cerita yang sudah ada. Mereka tidak menjelaskan budaya seperti ensiklopedia; mereka punya kepentingan, rahasia, dan kesalahan sendiri.

**Aturan canon:**
- Arsip Kota adalah fiksi. Tidak ada klaim bahwa peristiwa benar-benar terjadi.
- Setiap Berkas memiliki penjelasan rasional, ambigu, atau magical realism—tidak wajib horor.
- Tokoh dari cerita utama boleh muncul, tetapi tidak boleh kehilangan karakterisasinya.
- Tempat nyata dipakai dengan hormat; lokasi sensitif difiksikan.
- Tidak ada ritual, mantra, atau ajaran agama yang dijadikan konten belajar.

### 5.2 Core loop harian

```text
Buka Lango
  → Hub Jejak Kota
    → Lihat Berkas aktif + 3 Jejak Harian
      → Buka Adegan (5–7 menit)
        → Baca/tonton cerita
        → 4–6 latihan bahasa
        → Jawaban benar mengisi Meter Petunjuk
        → Selesaikan Adegan: +XP, petunjuk baru
      → Selesaikan Bab: pilihan cerita, +XP, buka Bab berikutnya
    → Klaim hadiah harian
  → Kembali besok karena cliffhanger
```

### 5.3 Loop mingguan

```text
Senin: Liga Jejak baru + Berkas Minggu Ini
Selasa–Kamis: Bab 1–2, Jejak Harian, review
Jumat: Bab 3 + Papan Bukti
Sabtu: deduksi, Segel, Arsip, hadiah
Minggu: review, Rantai Jejak, bersiap untuk Berkas berikutnya
```

### 5.4 Loop jangka panjang

- **Arsip Kota:** 13 album, 10 Berkas per bahasa, 130 Berkas.
- **Segel:** 1–3 bintang per Berkas berdasarkan akurasi dan kemandirian.
- **Koleksi Bukti:** kartu lore, foto fiksi, kutipan, dan catatan budaya.
- **Liga Jejak:** naik tier, bukan mengejar ranking global.
- **Musim:** meta-misteri 8 minggu yang menghubungkan Berkas lintas bahasa.
- **Mastery:** review tertunda 7 hari untuk mengubah “selesai” menjadi “dikuasai”.

### 5.5 Anatomi satu sesi

| Tahap | Durasi | Isi | Gamifikasi |
|---|---:|---|---|
| Hook | 20–40 detik | Cuplikan misteri, suara Kurator, pertanyaan | Tidak ada |
| Cerita | 2–3 menit | 2–4 baris dialog/narasi, audio, glosarium | Tap kata → kosakata masuk SRS |
| Latihan | 2–3 menit | 4–6 soal kontekstual | XP, hearts, combo |
| Petunjuk | 20–30 detik | Fragmen bukti, animasi ringan | Meter Petunjuk |
| Penutup | 20–30 detik | Cliffhanger, CTA “Lanjut” | XP, progres Bab |

**Aturan:** tidak ada timer wajib; tidak ada auto-advance sebelum learner membaca feedback; tidak ada iklan di tengah Adegan.

---

## 6. Model Konten dan Struktur Berkas

### 6.1 Definisi

| Istilah | Definisi |
|---|---|
| **Arsip Kota** | Koleksi seluruh Berkas untuk satu bahasa |
| **Berkas** | Satu kasus urban legend original; unit cerita yang bisa diselesaikan |
| **Bab** | Bagian dari Berkas; berakhir dengan pilihan/temuan |
| **Adegan** | Unit belajar 5–7 menit; berisi cerita + latihan + petunjuk |
| **Petunjuk** | Fragmen yang dikumpulkan dari jawaban benar; bahan untuk Papan Bukti |
| **Papan Bukti** | Layar deduksi akhir Berkas: susun urutan, pilih bukti, simpulkan |
| **Segel** | Stempel penyelesaian Berkas dengan rating 1–3 |
| **Jejak Harian** | Tiga quest harian yang memberi XP/Permata |
| **Liga Jejak** | Kompetisi mingguan opt-in dalam cohort kecil |
| **Rantai Jejak** | Streak bersama teman |
| **Musim** | Event 8 minggu dengan meta-misteri dan hadiah kosmetik |
| **Permata** | Mata uang hasil belajar untuk boost/kosmetik; bukan untuk membeli XP |
| **Nyawa** | 5 hearts; habis tidak memblokir karena ada Latihan Tenang |

### 6.2 Hierarki

```text
Bahasa (13)
└── Arsip Kota (1 per bahasa)
    └── Tier (5: N5–N1 / A1–C1 / T1–T5)
        └── Berkas (2 per tier)
            └── Bab (3 per Berkas)
                └── Adegan (3 per Bab)
                    ├── 2–4 baris cerita (native + reading/romanisasi + terjemahan)
                    ├── 4–6 latihan
                    ├── 1 petunjuk
                    └── 1 culture note / glosarium
```

### 6.3 Matematika volume

| Komponen | Per Berkas | Per tier | Per bahasa | 13 bahasa |
|---|---:|---:|---:|---:|
| Berkas | 1 | 2 | 10 | 130 |
| Bab | 3 | 6 | 30 | 390 |
| Adegan | 9 | 18 | 90 | 1.170 |
| Latihan (rata-rata 5/Adegan) | 45 | 90 | 450 | 5.850 |
| Menit belajar | 45–60 | 90–120 | 450–600 | 5.850–7.800 |

**Gate rilis:**

| Gate | Cakupan | Berkas | Adegan | Status |
|---|---|---:|---:|---|
| **Pilot** | `ja`, `zh`, `en`, `id` × 2 Berkas | 8 | 72 | Internal + 500 beta learner |
| **Season 1** | 13 bahasa × 1 Berkas | 13 | 117 | Publik, label “Musim 1” |
| **Tier dasar** | 13 bahasa × 5 tier × 1 Berkas | 65 | 585 | Publik, per tier |
| **Full library** | 13 bahasa × 10 Berkas | 130 | 1.170 | Target 12 bulan setelah Season 1 |

> **Mengapa tidak 2.000 Adegan seperti story-first?** Jejak Kota adalah lapisan kurasi, bukan kurikulum utama. 10 Berkas per bahasa cukup untuk identitas dan retensi; konten cerita utama tetap menjadi jalur pembelajaran yang lebih panjang. Ini menjaga biaya review budaya tetap realistis.

### 6.4 Peta 13 Berkas Season 1

Setiap Berkas memakai motif urban legend/folklor yang diakui, tetapi plot, karakter, dialog, dan ending ditulis original. “Motif” adalah bahan inspirasi, bukan salinan.

| Kode | Dunia | Judul Berkas | Logline | Motif & jangkar budaya | Fokus bahasa | Catatan sensitivitas |
|---|---|---|---|---|---|---|
| `ja` | Komorebi, Sendai | **午前三時のお客さん** / *Tamu Jam Tiga* | Aoi mendengar pesanan “itsumo no” pukul 03.03, padahal kedai tutup; buku catatan merah menulis pesanan baru setiap malam | Kissaten, oshibori, Tanabata, pesanan pelanggan setia | Listening, bentuk lampau sopan, kosakata makanan, inferensi | Hantu tidak digambarkan grafis; ending manusiawi |
| `zh` | Hutong, Beijing | **第九盏灯笼** / *Lampion Kesembilan* | Delapan lampion digantung; lampion kesembilan muncul di atas halaman yang tertutup, membawa nota teh 1985 | Hutong, teh melati, Festival Lampion, ingatan keluarga | Pinyin, classifier, arah, reading | Tidak memakai ritual atau klaim religius; fokus memori |
| `en` | Marrow Bay, Maine | **The Lightkeeper’s Guest** | Mercusuar menyala saat kabut, meski tak ada penjaga; sebuah tanda tangan 1994 muncul basah di buku tamu | Mercusuar, diner, lobster roll, town meeting, kabut | Past tense, description, listening dengan aksen | Tidak ada jumpscare; suasana pesisir |
| `id` | Pasar Subuh, Yogyakarta | **Penjual Terakhir** | Sari membuka lapak pukul 04.10; penjual terakhir menjual jajan yang tidak dipesan siapa pun, dan buku utang menulis nama dari 1998 | Pasar subuh, gudeg, batik, angkringan, mudik | Afiks, register pasar, bilangan, dialog | Tidak mengeksploitasi ritual; lokasi fiktif |
| `es` | Andalusia | **La Casa que No Está en el Mapa** | Rumah putih muncul saat siesta; pohon jeruknya berbuah di luar musim; peta kakek Lucía punya satu petak kosong | Pueblos blancos, jeruk, tapas, Semana Santa | Ser/estar, deskripsi rumah, past tense | Hindari stereotip “Spanyol = flamenco”; budaya lokal spesifik |
| `ko` | Hongdae, Seoul | **새벽 다섯 시의 편의점** / *Minimarket Pukul Lima* | Lantai basement muncul hanya pukul 05.00; buku lirik musisi jalanan memuat nama Yuna | Pyeonjeom, ramyeon, Chuseok, noraebang, subway | Honorifik, partikel, listening | Tidak memakai mitos sekolah secara grafis |
| `ar` | Khan el-Khalili, Kairo | **الحرف الذي لا يُنطق** / *Huruf yang Tak Terucap* | Gulungan kaligrafi tua kehilangan satu huruf; malam-malam huruf itu muncul di etalase | Kaligrafi, lentera Ramadan, ahwa, souk | RTL, huruf & bunyi, kosakata pasar | Tidak mencampur ajaran agama dengan horor; review budaya/agama |
| `hi` | Jaipur | **मानसून से पहले आया खत** / *Surat Sebelum Monsun* | Surat datang untuk haveli yang sudah dibongkar; penjual chai ingat pengirimnya | Monsun, chai, Diwali, block printing, kereta | Devanagari, gender, past tense | Tidak memakai chudail secara sensasional; fokus memori |
| `de` | Dresden | **Die dreizehnte Semmel** / *Roti Ketiga Belas* | Setiap salju pertama, toko roti menerima pesanan 13 roti; sosok berkerudung merah menunggu di luar tetapi tak pernah masuk | Brötchen, pasar Natal, Elbe, Pfand, dongeng musim dingin | Kasus, urutan kata, deskripsi | Referensi dongeng publik, bukan salinan |
| `fr` | Lyon | **La Chambre Zéro** / *Kamar Nol* | Surat dialamatkan ke kamar 0; kucing toko buku menolak ruang belakang; ada tamu yang tak pernah check-out | Toko buku, traboules, Fête des Lumières, bouchon | Passé composé, preposisi, dialog | Tidak memakai katakombe nyata sebagai atraksi horor |
| `pt` | Lisbon | **O Fado que Ninguém Canta** | Apartemen kosong menyenandungkan bait fado; foto penyanyi kehilangan satu orang | Fado, azulejos, pastel de nata, Santos Populares | Ser/estar, imperfeito, kosakata musik | Hormati fado sebagai warisan, bukan lelucon |
| `it` | Bologna | **Il Pane della Terza Panetteria** | Roti dari toko saingan berisi pesan; pukul tengah malam bayangan pembuat roti datang | Tortellini, portico, espresso, sagra | Passato prossimo, artikel, deskripsi | Tidak menyalin legenda lokal berhak cipta |
| `nl` | Utrecht | **De Fiets van Middernacht** | Lonceng sepeda berbunyi tengah malam tanpa pengendara; sepeda sahabat yang hilang muncul terkunci di depan rumah Noor | Fiets, kanal, King’s Day, hagelslag, Witte Wieven | Urutan kata, preposisi, dialog | Tidak memakai “Witte Wieven” sebagai karikatur |

**Aturan pemetaan level:**
- Season 1 memakai tier pertama setiap bahasa; Berkas tier lain menyusul pada gate berikutnya.
- `ja`: N5–N1; furigana dan romaji default untuk T1–T2.
- `zh`: HSK 1–2 → T1, HSK 3 → T2, HSK 4 → T3, HSK 5 → T4, HSK 6 → T5; pinyin default.
- 11 bahasa lain: CEFR A1–C1.
- Setiap Berkas memiliki 1–2 target grammar, 12–20 kosakata inti, 2–4 listening, dan 1 culture note.
- Berkas T1 tidak boleh memakai kosakata/aksara T3+; whitelist level divalidasi otomatis.

### 6.5 Contoh Berkas: Jepang N5 — “Tamu Jam Tiga”

**Logline:** Selama seminggu, Aoi menjaga kedai neneknya sendirian. Setiap pukul 03.03, bel pintu berbunyi, pesanan “itsumo no” muncul di buku catatan merah, tetapi tidak ada siapa pun di depan konter.

**Bab 1 — Pintu yang Terbuka**
- Adegan 1: Aoi menutup kedai; hujan; suara bel.
- Adegan 2: Konter kosong; pesanan tertulis; Aoi memeriksa rekaman kamera.
- Adegan 3: Aoi menemukan halaman buku catatan bertanggal 1994.

**Bab 2 — Pesanan yang Tidak Ada**
- Adegan 4: Aoi bertanya kepada Sato tentang “itsumo no”.
- Adegan 5: Aoi belajar membuat pesanan yang sama; audio resep.
- Adegan 6: Nama pelanggan lama muncul di struk; Aoi menghubungi Tanaka.

**Bab 3 — Nama di Halaman Terakhir**
- Adegan 7: Aoi membuka kotak arsip; foto dan surat.
- Adegan 8: Kebenaran tentang pesanan dan janji lama.
- Adegan 9: Aoi memilih: menutup kedai lebih awal, atau menunggu pukul 03.03 sekali lagi.

**Papan Bukti:**
- Urutkan 3 bukti: bel → pesanan → foto 1994.
- Pilih 2 bukti yang mendukung kesimpulan.
- Pilih kesimpulan dalam bahasa Jepang: “この注文は、昔のお客さんのものです。”

**Latihan contoh (Adegan 1):**

| Tipe | Prompt | Pilihan/Jawaban | Fokus |
|---|---|---|---|
| MCQ | 店のドアは、どうなりましたか。 | A. 開きました / B. 閉まりました / C. 壊れました / D. 消えました | Past polite |
| Fill | 午前三時、店のドアが＿＿。 | 開きました | 〜ました |
| Ordering | お客さん / は / だれ / も / いません | お客さんはだれもいません。 | Existential |
| Inference | Mengapa Aoi merasa aneh? | Pintu terbuka, tetapi tidak ada pelanggan | Reading/inference |

> **Catatan:** semua kalimat, soal, dan audio contoh di atas adalah draft original untuk PRD; belum boleh dipublikasikan sebelum review native dan pedagogi.

### 6.6 Aturan orisinalitas dan folklor

1. **Motif boleh, ekspresi tidak.** Motif seperti “pasar yang muncul sebelum subuh” atau “lampu mercusuar yang menyala sendiri” adalah folklor; plot, karakter, dialog, dan ending harus original.
2. **Bukan salinan karya modern.** Tidak menyalin film, novel, podcast, creepypasta, atau game yang masih berhak cipta.
3. **Bukan berita nyata.** Tidak memakai nama korban, orang hilang, atau tragedi nyata sebagai bahan hiburan.
4. **Tempat nyata dengan hormat.** Lokasi sensitif (rumah ibadah, makam, situs bencana) tidak dijadikan atraksi horor.
5. **Budaya bukan kostum.** Setiap detail budaya punya sumber dan reviewer; tidak ada “orang lokal mistis” yang hanya menjelaskan budaya.
6. **AI bukan penulis akhir.** AI hanya draft; manusia menulis ulang, memverifikasi, dan menyetujui.
7. **Plagiarisme dan kemiripan.** Semua naskah melewati pemeriksaan kemiripan dan review legal sebelum publish.
8. **Label fiksi.** Setiap Berkas menampilkan “Fiksi · terinspirasi folklor urban” dan disclaimer bahwa tidak ada klaim faktual.

### 6.7 Keamanan konten dan rating

| Kategori | Aturan |
|---|---|
| Rating | 13+; suspense ringan, bukan horor grafis |
| Kekerasan | Tidak ada gore, mutilasi, atau penyiksaan; kekerasan hanya implisit |
| Seks | Tidak ada konten seksual; romansa ringan boleh |
| Mental health | Tidak ada self-harm, bunuh diri, atau glamorisasi gangguan mental |
| Agama & ritual | Tidak menampilkan ritual sakral sebagai tontonan; tidak menghina keyakinan |
| Anak | Anak tidak ditempatkan dalam bahaya eksploitatif |
| Tragedi nyata | Tidak memakai bencana, terorisme, atau korban nyata |
| Jumpscare | Tidak ada jumpscare wajib; audio sting dapat dimatikan |
| Content warning | Setiap Berkas punya label (mis. kesedihan, kehilangan, suasana gelap) |
| Mode Siang | Mengganti art gelap, mematikan sting, dan menurunkan intensitas suara |
| Skip | Learner dapat melewati Adegan yang menakutkan dengan ringkasan; progres tetap |

---

## 7. Sistem Gamifikasi

### 7.1 Prinsip ekonomi

1. **Belajar adalah satu-satunya sumber XP dan Permata.** Tidak ada pembelian XP dengan uang.
2. **Hadiah pertama bermakna; pengulangan tidak bisa di-farm.** XP ulang dibatasi.
3. **Setiap hadiah punya batas harian.** Tidak ada inflasi tanpa akhir.
4. **Tidak ada loot box.** Peti punya isi deterministik yang ditampilkan sebelum dibuka.
5. **Tidak ada pay-to-continue.** Hearts habis selalu punya jalan keluar gratis.
6. **Kosmetik tidak memengaruhi belajar.** Boost hanya menghemat waktu, bukan membeli jawaban.

### 7.2 XP dan level

| Aksi | XP | Batas |
|---|---:|---|
| Jawaban benar pertama | 10 | Maks. 6 soal/Adegan |
| Jawaban benar ulang | 2 | Tidak masuk skor liga |
| Menyelesaikan Adegan | 20 | Sekali per Adegan |
| Menyelesaikan Bab | 30 | Sekali per Bab |
| Menyelesaikan Berkas | 80 | Sekali per Berkas |
| Bab sempurna (tanpa salah) | +20 | Sekali per Bab |
| Deduksi benar percobaan pertama | +40 | Sekali per Berkas |
| Jejak Harian | 15–30 | 3 quest/hari |
| Review SRS | 5/kartu | Maks. 50/hari |
| Review selesai harian | +25 | Sekali/hari |
| Rantai Jejak harian | 10 | Sekali/hari/teman |
| Cap XP harian | — | **500 XP** |
| Cap XP liga | — | **300 XP/hari** |

**Level global:** `level = floor(sqrt(totalXp / 100)) + 1`, ditampilkan sebagai “Tingkat Penjelajah”. Level tidak membuka konten; konten dibuka oleh progres Berkas.

**Level per bahasa:** “Kedalaman Arsip” 1–10, dihitung dari Berkas selesai + mastery, bukan XP. Ini mencegah learner yang grinding satu bahasa terlihat “lebih tinggi” di bahasa lain.

### 7.3 Streak

- **Syarat hari aktif:** 1 Adegan selesai, 10 kartu review, atau 5 menit belajar aktif.
- **Satu hari, satu increment.** Dihitung berdasarkan zona waktu profil; default `Asia/Jakarta`.
- **Freeze:** maksimal 2; diperoleh dari streak 7 hari (1) dan toko (50 Permata). Freeze otomatis dipakai jika hari terlewat, dengan notifikasi.
- **Repair:** dalam 48 jam, 80 Permata; hanya untuk satu hari terakhir.
- **Tidak ada streak shaming.** Copy fokus pada kesempatan, bukan rasa bersalah.
- **Streak global** lintas bahasa; “streak bahasa” tidak ditampilkan sebagai angka terpisah agar tidak memecah perhatian.

### 7.4 Hearts

- Maksimal 5; salah menjawab mengurangi 1.
- Regen 1 per 30 menit; maksimal 5.
- **Tidak ada pembelian hearts dengan uang.**
- **Habis → Latihan Tenang:** learner dapat melanjutkan Bab tanpa hearts, tanpa XP, dan tanpa skor liga; progres cerita tetap tersimpan.
- Review dan Latihan Tenang tidak menghabiskan hearts.
- Jika learner salah 3 kali berturut-turut, tawarkan “Latihan Tenang” atau “Lihat petunjuk”, bukan dead-end.
- Hearts tidak ditampilkan sebagai “nyawa” yang dramatis; ikon dan copy netral.

### 7.5 Jejak Harian (daily quests)

Tiga slot, digenerate deterministik per learner per hari:

| Slot | Contoh | Reward |
|---|---|---|
| **Belajar** | Selesaikan 1 Adegan; jawab 10 benar; baca 1 culture note | 20 XP + 5 Permata |
| **Review** | Review 8 kartu; selesaikan 1 sesi Brankas Kata | 15 XP + 5 Permata |
| **Jelajah/Sosial** | Kumpulkan 3 petunjuk; kirim Rantai Jejak; coba 1 Berkas baru | 30 XP + 10 Permata |

- Klaim otomatis saat selesai; learner melihat animasi singkat.
- Satu reroll gratis per hari; tidak ada iklan untuk reroll.
- Quest tidak pernah meminta learner menghabiskan uang atau menonton iklan.
- Quest review selalu ada, tetapi bisa diselesaikan dengan 5 menit.

### 7.6 Liga Jejak

**Tujuan:** kompetisi ringan untuk learner yang ingin tantangan, tanpa menekan learner yang tidak ingin.

| Atribut | Aturan |
|---|---|
| Partisipasi | **Opt-in**; default mati untuk akun baru |
| Cohort | 30 learner, dipisah berdasarkan tier liga, zona waktu, dan band XP mingguan |
| Durasi | Senin 04.00 UTC – Minggu 23.59 UTC |
| Skor | XP eligible liga; maksimal 300/hari; hanya first-attempt XP; tanpa XP ulang, toko, atau quest |
| Promosi | 10 teratas naik tier |
| Degradasi | 5 terbawah turun tier (kecuali tier terendah) |
| Identitas | Pseudonim + avatar; nama asli tidak wajib |
| Global all-time | **Tidak ada** |
| Hadiah | 20–100 Permata + badge musiman; tanpa uang |
| Anti-cheat | Deteksi anomali, validasi server, audit manual |

**Tier Liga:** Rintisan → Penjelajah → Penjaga → Pemburu → Ahli → Kurator → Legenda.

**Copy:** “Liga ini tempat latihan, bukan ujian. Kalau minggu ini sibuk, tidak apa-apa.”

### 7.7 Permata, peti, dan toko

**Sumber Permata:**

| Aksi | Permata |
|---|---:|
| Menyelesaikan Bab pertama kali | 10 |
| Menyelesaikan Berkas pertama kali | 25 |
| Jejak Harian | 5–10 |
| Achievement | 10–50 |
| Liga mingguan | 20–100 |
| Review 10 kartu | 1 (maks. 5/hari) |
| Season milestone | 15–50 |

**Pengeluaran:**

| Item | Harga | Efek |
|---|---:|---|
| Petunjuk | 15 | Membuka 1 petunjuk pada soal sulit |
| Streak Freeze | 50 | Melindungi 1 hari |
| Repair Streak | 80 | Memulihkan 1 hari dalam 48 jam |
| XP Boost | 40 | 2× XP selama 15 menit; 1×/hari |
| Kosmetik Arsip | 100–500 | Tema cover, frame avatar, tinta Papan Bukti |
| Peti Kosmetik | 150 | Isi deterministik; bukan gacha |

**Peti Bukti:** diberikan di akhir Bab; isi ditampilkan sebelum dibuka (Permata, lore card, kosmetik). Tidak ada duplikat; jika sudah punya, diganti 10 Permata.

**Toko:** hanya menjual kosmetik, boost waktu, dan item kenyamanan. Tidak menjual XP, jawaban, posisi liga, atau hearts dengan uang.

### 7.8 Arsip, Segel, dan achievement

**Segel Berkas:**
- 1 bintang: selesai.
- 2 bintang: akurasi ≥ 80% dan ≤ 2 hints.
- 3 bintang: akurasi ≥ 90%, tanpa hints, deduksi benar pertama.

**Arsip:** setiap Berkas menghasilkan 4–6 kartu bukti lore dan 1 halaman arsip. Koleksi dapat dilihat per bahasa, per tier, dan per musim.

**Achievement (contoh):**

| Badge | Syarat |
|---|---|
| Penjaga Baru | Selesaikan Berkas pertama |
| Telinga Malam | 100 soal listening benar |
| Ahli Aksara | 100 soal membaca/aksara benar |
| Saksi Bisu | Selesaikan 1 Berkas tanpa hints |
| Lentera | Streak 30 hari |
| Kolektor | Kumpulkan 25 kartu bukti |
| Kurator Muda | Selesaikan 3 Berkas di 3 bahasa berbeda |
| Detektif Musim | Selesaikan 1 Musim penuh |
| Teman Jejak | Rantai Jejak 7 hari |

Tidak ada badge untuk “belajar tengah malam” atau “menghabiskan banyak uang”.

### 7.9 Rantai Jejak (friend streak)

- Dua learner memilih untuk menautkan streak.
- Hari dianggap berhasil jika **keduanya** menyelesaikan minimal 1 Adegan/review pada hari itu.
- Hadiah: 10 XP/hari, 50 XP di hari ke-7, 200 XP di hari ke-30; badge.
- Bisa diputus kapan saja tanpa penalti.
- Tidak ada notifikasi yang mempermalukan jika pasangan tidak aktif.
- Batas 3 rantai aktif per learner untuk mencegah tekanan sosial.

### 7.10 Musim

- **Musim 1: “Kabut di Peron”** — 8 minggu, meta-misteri tentang kereta yang muncul di jam yang salah.
- Setiap minggu membuka 1 petunjuk global dan 1 Berkas lokal.
- Berkas musiman tetap tersedia setelah musim berakhir; tidak ada FOMO.
- Hadiah: badge, kosmetik, lore, dan 1 Berkas bonus.
- Tidak ada season pass berbayar di v1.

### 7.11 Notifikasi dan pengingat

- Default: hanya pengingat streak dan Berkas baru; opt-in.
- Maksimal 1 notifikasi/hari, kecuali learner memilih lebih.
- Quiet hours 21.00–08.00 waktu lokal; tidak ada notifikasi “kamu akan kehilangan streak” di tengah malam.
- Copy netral: “Berkas baru sudah terbuka. Mau lanjutkan?” bukan “Jangan putus streak-mu!”
- Setiap notifikasi punya preferensi granular dan tombol berhenti.

### 7.12 Personalisasi dan kesulitan

- **Adaptive practice:** soal dipilih dari kesalahan sebelumnya dan kosakata due.
- **Hint ladder:** glosarium → petunjuk konteks → terjemahan kalimat; setiap langkah mengurangi XP sedikit, bukan memblokir.
- **Support ladder:** furigana/romaji/pinyin/translation/audio speed per bahasa, tersimpan.
- **Pacing:** learner dapat memilih 10/15/20/30 menit/hari; sistem tidak memaksa sesi lebih panjang.
- **Mode Siang:** mengurangi intensitas horor.
- **Mode Fokus:** menyembunyikan XP/league selama sesi untuk learner yang mudah terdistraksi.

### 7.13 Anti-cheat dan keadilan

- Semua jawaban dinilai di server; answer key tidak dikirim ke client.
- `clientAttemptId` idempoten; submit ulang tidak menggandakan XP.
- XP liga hanya first attempt; cap harian.
- Deteksi anomali: waktu jawaban tidak wajar, pola jawaban identik, banyak akun satu perangkat, lonjakan XP.
- League cohort tidak menampilkan nama asli; report/block tersedia.
- Audit manual untuk 10 teratas liga jika ada flag.
- Tidak ada “XP multiplier” yang bisa dibeli dengan uang.

---

## 8. UX dan Information Architecture

### 8.1 Rute

| Rute | Isi | Auth |
|---|---|---|
| `/[lang]/jejak` | Hub Jejak Kota: Berkas aktif, Jejak Harian, liga, arsip | Ya |
| `/[lang]/jejak/berkas/[caseId]` | Intro Berkas + peta Bab | Ya |
| `/[lang]/jejak/berkas/[caseId]/[chapterId]` | Player Adegan/Bab | Ya |
| `/[lang]/jejak/berkas/[caseId]/bukti` | Papan Bukti + deduksi | Ya |
| `/[lang]/jejak/arsip` | Arsip Kota, Segel, koleksi | Ya |
| `/[lang]/jejak/liga` | Liga mingguan, opt-in, aturan | Ya |
| `/[lang]/jejak/musim` | Musim aktif, progress, hadiah | Ya |
| `/[lang]/jejak/teman` | Rantai Jejak | Ya |
| `/[lang]/jejak/toko` | Toko Permata | Ya |

`[lang]` adalah locale UI, bukan bahasa belajar. Bahasa konten mengikuti preferensi learner dan parameter `?language=`.

### 8.2 Layar utama

**Hub Jejak Kota**
- Hero: Berkas aktif, cuplikan atmosfer, “Lanjutkan Bab 2”.
- HUD: streak, XP, hearts, target harian.
- Tiga kartu Jejak Harian dengan progress.
- Peta Berkas: 5 tier, 2 Berkas per tier; node terbuka/terkunci.
- Kartu Liga Jejak (opt-in).
- Rak Arsip: 3 kartu terakhir.
- CTA “Berkas baru” dan “Review jatuh tempo”.

**Intro Berkas**
- Judul, logline, cover art, estimasi waktu, level, content warning.
- Tujuan belajar: 12–20 kosakata, 1–2 grammar, listening, culture note.
- “Buka Berkas” / “Baca ringkasan” / “Mode Siang”.

**Player**
- Header: keluar, progres Adegan, hearts, XP.
- Cerita: background art, dialog, audio, tap kata, toggle romanisasi/terjemahan.
- Latihan: 4–6 soal, feedback, penjelasan, petunjuk.
- Meter Petunjuk: 0–100%; tidak menghukum jika tidak penuh.
- Footer: “Lanjut” aktif setelah feedback; “Laporkan” di menu.

**Papan Bukti**
- 5–7 kartu bukti.
- Timeline drag-and-drop.
- Pilih 2 bukti pendukung.
- Pilih kesimpulan (MCQ/isi kalimat).
- Tidak ada timer; bisa kembali ke Adegan.

**Berkas Selesai**
- Animasi Segel (1–3 bintang).
- Ringkasan: akurasi, XP, Permata, waktu, kosakata baru.
- Kutipan penutup dari Kurator.
- CTA: “Berkas berikutnya”, “Lihat Arsip”, “Review kosakata”.

**Liga**
- Tier, cohort, sisa waktu, posisi, zona promosi/degradasi.
- Daftar 30 pseudonim; learner sendiri disorot.
- Toggle opt-in, aturan skor, tombol “Keluar liga”.
- Copy: “Liga ini opsional. Kamu tetap bisa belajar tanpa ikut.”

**Arsip**
- 13 album; progress per bahasa.
- Segel, kartu bukti, culture note.
- Filter: bahasa, tier, selesai/belum.
- Empty state jujur: “Arsip ini belum dibuka.”

### 8.3 Navigasi

- Sidebar Expedition: tambahkan **Jejak Kota** di atas **Cerita Interaktif**.
- Mobile: bottom nav 4 item: Peta, Jejak, Latihan, Arsip; Liga/Toko lewat “Lainnya”.
- HUD tetap dipertahankan; jangan menduplikasi streak/XP di dalam player.
- Saat di player, sidebar disembunyikan di mobile; desktop tetap terlihat.

### 8.4 Aturan interaksi

- Feedback benar: konfirmasi + 1 kalimat penguatan + XP.
- Feedback salah: jawaban learner, jawaban benar, penjelasan 1–3 kalimat, petunjuk konteks.
- Tidak ada auto-advance < 1 detik.
- Tidak ada suara negatif, getar menghukum, atau animasi “gagal”.
- Audio dapat diputar ulang; transkrip tersedia.
- `prefers-reduced-motion` menghormati animasi.
- Semua target sentuh ≥ 44×44 px.
- Keyboard: 1–4 untuk pilihan, Enter untuk lanjut, Esc untuk keluar dengan konfirmasi.

### 8.5 Microcopy

| Konteks | Gunakan | Hindari |
|---|---|---|
| Salah | “Belum tepat. Petunjuknya ada di kalimat kedua.” | “Salah!” |
| Hearts habis | “Nyawa habis. Kamu bisa lanjut di Latihan Tenang tanpa XP, atau istirahat sebentar.” | “Kamu gagal.” |
| Streak putus | “Streak-mu berhenti di 12 hari. Mulai lagi hari ini?” | “Kamu kehilangan semuanya.” |
| Liga | “Liga ini tempat latihan, bukan ujian.” | “Kamu tertinggal!” |
| Berkas terkunci | “Selesaikan Bab 2 untuk membuka Berkas ini.” | “Akses ditolak.” |
| Konten gelap | “Berkas ini punya suasana gelap. Kamu bisa mengaktifkan Mode Siang.” | “Siap-siap takut!” |
| Review | “Tiga kartu jatuh tempo. Lima menit saja.” | “Kamu lupa semuanya.” |

### 8.6 Desain visual

- Memakai token `--exp-*` yang ada; tidak ada palet paralel.
- Identitas Jejak Kota: **kertas arsip, tinta, segel lilin, peta kota, benang merah**—bukan hijau Duolingo.
- Warna aksen: `--exp-secondary` (amber) untuk petunjuk, `--exp-tertiary` (violet) untuk deduksi, `--exp-primary` (hijau) untuk aksi.
- Font: Plus Jakarta Sans untuk UI; Lora untuk naskah; font aksara per bahasa.
- Animasi: 150–250ms; segel “stamp” 400ms; tidak ada flash/strobe.
- Artwork: gunakan aset `public/images/stitch/**`; tambahan aset baru harus original/berlisensi dan punya provenance.
- Jangan meniru layout, ikon, atau karakter Duolingo.

### 8.7 Aksesibilitas

- WCAG 2.1 AA; kontras ≥ 4.5:1.
- Transkrip untuk semua audio; caption untuk video (jika ada).
- `aria-live` untuk feedback, XP, dan perubahan progres.
- Screen reader membaca urutan dialog, soal, pilihan, dan petunjuk.
- RTL untuk `ar`; angka LTR; layout mirror.
- Font CJK/Devanagari/Arabic; line-height 1.75 untuk CJK.
- Mode Siang; reduced motion; high contrast; ukuran teks 200%.
- Tidak ada konten yang hanya disampaikan lewat warna/audio.
- Keyboard-only untuk seluruh alur, termasuk Papan Bukti.

---

## 9. Functional Requirements

Prioritas: **P0** wajib untuk pilot/Season 1; **P1** untuk pengalaman lengkap; **P2** untuk skala.

### FR-01 — Hub Jejak Kota (P0)

- Menampilkan Berkas aktif, Bab berikutnya, streak, XP, hearts, target harian.
- Menampilkan 3 Jejak Harian dan status klaim.
- Menampilkan peta Berkas per tier dan status terkunci/terbuka.
- Menampilkan tautan ke Arsip, Liga, Toko, dan Review.
- Loading skeleton, empty state, error state dengan retry.

**Acceptance:** learner dapat membuka Bab berikutnya ≤ 2 klik dari hub; hub memuat data nyata, bukan mock.

### FR-02 — Peta Berkas dan unlock (P0)

- Satu tier memiliki 2 Berkas; Berkas kedua terbuka setelah Berkas pertama selesai.
- Bab berikutnya terbuka setelah Bab sebelumnya selesai.
- Learner dapat memilih tier mana pun; urutan direkomendasikan, bukan dikunci.
- Tidak ada unlock yang bisa dibeli dengan uang.

**Acceptance:** refresh tidak mengubah status unlock; deep link ke Bab terkunci menampilkan penjelasan, bukan 404.

### FR-03 — Player Adegan (P0)

- Menampilkan cerita, audio, romanisasi/terjemahan, dan 4–6 latihan.
- Mendukung minimal: MCQ, fill blank, ordering, matching, listening, reading/inference.
- Menyimpan posisi terakhir; resume setelah refresh.
- Jawaban dinilai server; answer key tidak dikirim ke client.
- Feedback tidak hilang otomatis.

**Acceptance:** learner menyelesaikan 1 Adegan di mobile 360px dan desktop; refresh mengembalikan posisi terakhir.

### FR-04 — Meter Petunjuk dan Papan Bukti (P0)

- Jawaban benar menambah fragmen petunjuk; jawaban salah memberi petunjuk konteks, bukan memblokir.
- Setelah 3 Adegan, learner dapat membuka Papan Bukti.
- Papan Bukti meminta urutan bukti, pilihan bukti pendukung, dan kesimpulan.
- Deduksi dinilai server; hasil memberi XP dan Segel.

**Acceptance:** learner dapat menyelesaikan deduksi tanpa timer; deduksi ulang tidak menggandakan XP.

### FR-05 — XP, level, dan progres (P0)

- XP diberikan idempoten lewat `XpEvent`.
- XP harian dibatasi 500; XP liga 300/hari.
- Level global dihitung dari XP; Kedalaman Arsip dihitung dari Berkas + mastery.
- Progres per bahasa terpisah; streak global.

**Acceptance:** submit ulang tidak menggandakan XP; ganti bahasa tidak menghapus progres.

### FR-06 — Streak (P0)

- Satu increment per hari berdasarkan zona waktu profil.
- Freeze maksimal 2; auto-use; repair 48 jam.
- Hari aktif: 1 Adegan, 10 review, atau 5 menit.
- Tidak ada copy yang mempermalukan.

**Acceptance:** perubahan zona waktu tidak memungkinkan double increment; freeze mengurangi 1 dan melindungi hari yang terlewat.

### FR-07 — Hearts dan Latihan Tenang (P0)

- 5 hearts; salah -1; regen 30 menit.
- 0 hearts → tawarkan Latihan Tenang (tanpa hearts, tanpa XP, progres cerita tetap).
- Review tidak menghabiskan hearts.
- Tidak ada pembelian hearts dengan uang.

**Acceptance:** learner dapat menyelesaikan Bab dengan 0 hearts lewat Latihan Tenang; progres tersimpan.

### FR-08 — Jejak Harian (P0)

- 3 quest deterministik per learner per hari.
- Klaim otomatis; satu reroll gratis.
- Quest review selalu tersedia.
- Tidak ada quest yang meminta uang/iklan.

**Acceptance:** quest tidak berubah setelah refresh; klaim tidak ganda; reroll hanya sekali.

### FR-09 — Arsip dan Segel (P0)

- Setiap Berkas selesai menghasilkan Segel 1–3 bintang dan 4–6 kartu bukti.
- Arsip dapat difilter per bahasa/tier/status.
- Koleksi persisten; tidak hilang saat ganti bahasa.

**Acceptance:** Segel dan kartu bertahan setelah logout/login; tidak ada duplikat.

### FR-10 — Hadiah dan Peti (P0)

- Peti akhir Bab menampilkan isi sebelum dibuka.
- Isi deterministik; duplikat diganti Permata.
- Tidak ada gacha/loot box.

**Acceptance:** dua learner dengan kondisi sama mendapat isi yang sama; tidak ada pembayaran untuk membuka peti.

### FR-11 — Toko Permata (P0)

- Menjual hint, freeze, repair, boost, kosmetik.
- Tidak menjual XP, jawaban, posisi liga, atau hearts dengan uang.
- Saldo dan riwayat transaksi terlihat.

**Acceptance:** pembelian idempoten; saldo tidak negatif; item langsung tersedia.

### FR-12 — Liga Jejak (P1)

- Opt-in; cohort 30; promosi/degradasi; skor dibatasi.
- Tidak ada global all-time.
- Report/block; pseudonim.
- Countdown dan aturan jelas.

**Acceptance:** learner dapat keluar liga kapan saja; XP ulang tidak masuk skor; cohort tidak menampilkan nama asli.

### FR-13 — Rantai Jejak (P1)

- Undang teman; kedua pihak harus aktif di hari yang sama.
- Maksimal 3 rantai; bisa diputus tanpa penalti.
- Hadiah 7/30 hari.

**Acceptance:** rantai tidak increment jika salah satu tidak aktif; tidak ada notifikasi mempermalukan.

### FR-14 — Musim (P1)

- 8 minggu; 1 meta-misteri; 1 Berkas lokal per minggu.
- Konten tetap tersedia setelah musim.
- Hadiah kosmetik/badge; tanpa season pass berbayar.

**Acceptance:** learner yang bergabung terlambat tetap bisa menyelesaikan Berkas; tidak ada konten hilang.

### FR-15 — Notifikasi dan preferensi (P1)

- Opt-in; maksimal 1/hari; quiet hours.
- Preferensi granular; unsubscribe mudah.
- Tidak ada copy yang menakut-nakuti.

**Acceptance:** notifikasi tidak terkirim di quiet hours; opt-out langsung berlaku.

### FR-16 — Review dan mastery (P0)

- Kosakata yang di-tap masuk SRS.
- Review memakai kalimat dari Berkas, bukan kalimat lepas.
- “Dikuasai” jika review tertunda 7 hari benar ≥ 80%.
- Review tidak menghabiskan hearts.

**Acceptance:** item due muncul di hub; review selesai memberi XP sekali per hari.

### FR-17 — Aksesibilitas (P0)

- WCAG 2.1 AA; keyboard; screen reader; RTL; transcript; reduced motion.
- Mode Siang; content warning; skip Adegan menakutkan.
- Font aksara per bahasa.

**Acceptance:** axe tidak menemukan violation kritis; keyboard-only menyelesaikan 1 Bab `ja` dan 1 Bab `ar`.

### FR-18 — Analytics (P0)

- Event inti: `jejak_hub_viewed`, `case_started`, `scene_started`, `exercise_answered`, `clue_collected`, `chapter_completed`, `deduction_completed`, `case_completed`, `quest_claimed`, `league_joined`, `streak_freeze_used`, `heart_depleted`, `mode_siang_enabled`.
- Properti: `languageCode`, `tier`, `caseId`, `chapterId`, `sceneId`, `exerciseType`, `correct`, `attemptNo`, `hintUsed`, `latencyMs`, `source`.
- Tidak ada PII di event.

**Acceptance:** dashboard dapat menjawab “berapa learner `ja` yang menyelesaikan Bab 2 minggu ini?” dan “di Adegan mana drop-off tertinggi?”.

---

## 10. Data dan API

### 10.1 Prinsip

1. **Reuse engine cerita.** Berkas adalah `StoryArc` bertipe `case`; Adegan memakai `StorySceneMeta`, `StoryLine`, `StoryMaterial`, dan `StoryChoice`.
2. **Progres baru terpisah.** `CaseProgress` menyimpan status Berkas, Bab, petunjuk, bukti, dan Segel; posisi Adegan tetap di `StorySceneProgress` agar reader dan player memakai sumber kebenaran yang sama.
3. **XP idempoten.** Semua hadiah lewat `XpEvent` dengan `idempotencyKey`.
4. **Answer key server-only.** DTO tidak pernah mengirim kunci sebelum submit.
5. **Konten berversi.** Berkas published immutable; koreksi membuat versi baru.

### 10.2 Entitas konseptual

**Dipakai ulang:**
`User`, `UserStats`, `XpEvent`, `DailyActivity`, `LanguageDailyActivity`, `UserLanguageStats`, `StoryWorld`, `StoryArcMeta`, `StoryEpisodeMeta`, `StorySceneMeta`, `StoryLine`, `StoryMaterial`, `StoryChoice`, `StorySceneProgress`, `ExerciseAttempt`, `SpacedReviewItem`, `StoryReview`.

**Baru:**
| Entitas | Fungsi |
|---|---|
| `CaseMeta` | Metadata Berkas: `arcId`, tier, judul, logline, content warning, status, versi |
| `CaseEvidence` | Kartu bukti yang terhubung ke Adegan; `isKey`, `label`, `body` |
| `CaseProgress` | Status learner per Berkas: Bab/Adegan terakhir, petunjuk, bukti, bintang, completedAt |
| `CaseDeductionAttempt` | Jawaban Papan Bukti; dinilai server; idempoten |
| `QuestDefinition` | Template quest; tipe, target, reward, eligibility |
| `QuestAssignment` | Quest harian per learner; unik `(userId, date, slot)` |
| `LeagueSeason` | Musim liga; mulai/selesai |
| `LeagueCohort` | Cohort 30; tier, zona waktu, band XP |
| `LeagueMembership` | Keanggotaan learner; opt-in, skor, rank snapshot |
| `CurrencyLedger` | Mutasi Permata; unik `idempotencyKey` |
| `InventoryItem` | Boost, freeze, kosmetik yang dimiliki |
| `StreakFreeze` | Freeze aktif/terpakai |
| `FriendStreak` | Rantai Jejak; pasangan unik, count, lastQualifiedDate |
| `SeasonProgress` | Progres Musim; petunjuk global, hadiah |
| `NotificationLog` | Throttle dan audit notifikasi |

**Perubahan `UserStats` (usulan):**
- `gems Int @default(0)`
- `timezone String @default("Asia/Jakarta")`
- `leaderboardOptIn Boolean @default(false)`
- `streakFreezes Int @default(0)`
- `lastFreezeUsedAt DateTime?`

**Catatan:** `hearts` dan `dailyXp` sudah ada; jangan menduplikasi. Semua perubahan skema harus diperbarui di `context/architecture-context.md` sebelum migrasi.

### 10.3 API surface

| Method | Endpoint | Kegunaan |
|---|---|---|
| GET | `/api/v1/jejak/hub?language=` | Hub: Berkas aktif, quest, streak, hearts, liga |
| GET | `/api/v1/jejak/cases?language=&tier=` | Daftar Berkas + status |
| GET | `/api/v1/jejak/cases/:id` | Detail Berkas + Bab (tanpa answer key) |
| GET | `/api/v1/jejak/chapters/:id` | Adegan + soal (tanpa answer key) |
| POST | `/api/v1/jejak/attempts` | Submit jawaban; idempoten |
| POST | `/api/v1/jejak/chapters/:id/complete` | Selesaikan Bab; XP + hadiah |
| POST | `/api/v1/jejak/cases/:id/deduction` | Submit Papan Bukti; Segel |
| GET | `/api/v1/jejak/archive?language=` | Arsip + koleksi |
| GET | `/api/v1/jejak/quests/today` | Quest hari ini |
| POST | `/api/v1/jejak/quests/:id/claim` | Klaim quest; idempoten |
| GET | `/api/v1/jejak/league` | Liga saat ini + rank |
| POST | `/api/v1/jejak/league/join` | Opt-in/out |
| GET | `/api/v1/jejak/shop` | Katalog item |
| POST | `/api/v1/jejak/shop/purchase` | Beli item; idempoten |
| GET | `/api/v1/jejak/friends/streak` | Rantai Jejak |
| POST | `/api/v1/jejak/friends/streak/invite` | Undang teman |
| GET | `/api/v1/jejak/season` | Musim aktif |

### 10.4 Invariant kontrak

1. Answer key, `isCorrect`, dan penjelasan tidak dikirim sebelum submit.
2. Submit duplikat mengembalikan hasil sama; XP/hadiah tidak ganda.
3. `CaseProgress`, `XpEvent`, `DailyActivity`, dan `CurrencyLedger` ditulis dalam satu transaksi.
4. Berkas `retired` tidak muncul untuk learner baru; progres lama tetap.
5. Ganti bahasa tidak menghapus progres/arsip.
6. Liga tidak pernah memakai XP dari replay/toko/quest.
7. Semua respons menyertakan `requestId`.

---

## 11. Metrik dan Analitik

### 11.1 North Star

**Weekly Case Learners (WCL):** jumlah learner aktif mingguan yang menyelesaikan minimal 1 Bab Berkas per minggu.

### 11.2 Funnel

`jejak_hub_viewed → case_started → scene_started → chapter_completed → case_completed → next_case_started → D7 return`

### 11.3 Target

| Dimensi | Metrik | Target |
|---|---|---:|
| Aktivasi | Learner baru membuka Berkas dalam 24 jam | ≥ 60% |
| Aktivasi | Menyelesaikan Bab pertama dalam 7 hari | ≥ 45% |
| Engagement | Sesi belajar/minggu | ≥ 3,0 |
| Engagement | Waktu belajar/minggu | ≥ 35 menit |
| Engagement | Penyelesaian Berkas pertama | ≥ 50% |
| Retensi | D7 learner aktif | +15 pp vs baseline |
| Retensi | D30 learner aktif | +10 pp vs baseline |
| Streak | Learner dengan streak 7 hari | ≥ 25% WAU |
| Streak | Learner dengan streak 30 hari | ≥ 8% WAU |
| Quest | Penyelesaian Jejak Harian | ≥ 40% hari aktif |
| Liga | Opt-in dari WAU | ≥ 35% |
| Liga | Partisipasi mingguan dari opt-in | ≥ 60% |
| Learning | Akurasi latihan setelah 4 minggu | +10 pp |
| Learning | Retensi kosakata 30 hari | +8 pp |
| Learning | Checkpoint tier | +8 pp |
| Guardrail | Opt-out notifikasi | < 5% |
| Guardrail | Laporan konten | < 1% |
| Guardrail | Sesi tengah malam (00.00–05.00) | Tidak naik > 5% |
| Guardrail | Learner yang merasa tertekan (survei) | < 15% |
| Guardrail | Report/jam konten | < 2 |

### 11.4 Dashboard

- Funnel per bahasa/tier.
- Drop-off per Adegan.
- Item health: p-value, flag, hint rate.
- League fairness: distribusi XP, anomali, churn tier.
- Heart depletion dan Latihan Tenang.
- Content review backlog dan defect rate.

### 11.5 Eksperimen

| Eksperimen | Hipotesis | Guardrail |
|---|---|---|
| Hearts ON vs OFF | Hearts meningkatkan fokus, tetapi tidak menaikkan churn | Churn, completion |
| Liga opt-in default ON vs OFF | Opt-in default meningkatkan partisipasi | Stress survey, opt-out |
| Panjang Bab 3 vs 4 Adegan | 3 Adegan lebih baik untuk sesi harian | Completion, retention |
| Quest review vs quest eksplorasi | Quest review meningkatkan retensi | Learning outcome |
| Notifikasi pagi vs sore | Sore lebih baik untuk commuter | Opt-out, quiet hours |
| Harga kosmetik | Tidak memengaruhi belajar | Conversion, fairness |

**Aturan:** holdout 10%; sequential testing; tidak ada eksperimen yang mengorbankan safety/accessibility; hentikan jika guardrail dilanggar.

---

## 12. Non-Functional Requirements

### 12.1 Performance

| Metrik | Target |
|---|---|
| p95 hub (server) | ≤ 300 ms |
| LCP player (mobile 4G) | ≤ 2,5 s |
| Audio start | ≤ 1 s |
| Submit attempt p95 | ≤ 500 ms |
| Payload Adegan | ≤ 250 KB gzip |
| League refresh | ≤ 60 s eventual consistency |

### 12.2 Skala

- 13 bahasa; 130 Berkas; 1.170 Adegan; 5.850 latihan.
- Target 10.000 DAU awal; 2.000 concurrent learner.
- League cohort: 30 × ribuan cohort; cache ranking di Redis sorted set, snapshot ke DB.

### 12.3 Keamanan dan privasi

- Semua endpoint auth + ownership.
- Rate limit submit/claim/league.
- Answer key server-only; audit DTO.
- Tidak ada PII di analytics; pseudonim liga.
- Data belajar dapat diekspor/dihapus.
- Retensi log ≤ 90 hari; event agregat ≤ 24 bulan.
- Perlindungan untuk 13–17: tidak ada nama asli di liga, tidak ada DM terbuka, report/block.

### 12.4 Aksesibilitas

- WCAG 2.1 AA.
- Keyboard-only; focus visible; target 44 px.
- Screen reader untuk seluruh alur.
- `prefers-reduced-motion`, high contrast, 200% text.
- Audio transcript; visual cue untuk sound.
- RTL dan font aksara diuji.

### 12.5 i18n dan konten

- UI `en`, `id`, `ja` penuh; locale lain fallback `en` + badge.
- Konten mengikuti bahasa belajar, bukan locale UI.
- Romanisasi: `ja` (Hepburn), `zh` (pinyin), opsional `ko`/`ar`/`hi`.
- Semua budaya punya sumber dan reviewer.

---

## 13. Content Operations

### 13.1 Peran

| Peran | Tanggung jawab |
|---|---|
| Product Lead | Arah, prioritas, metrik |
| Narrative Lead | Story bible, canon, tone, originalitas |
| Language Lead | Level, kosakata, grammar, akurasi bahasa |
| Native Reviewer | Review bahasa dan audio |
| Cultural Reviewer | Akurasi, stereotip, sensitivitas |
| Pedagogy Reviewer | Beban kognitif, latihan, asesmen |
| Legal | IP, plagiarisme, disclaimer |
| Trust & Safety | Rating, content warning, moderasi |
| Audio Producer | Casting, rekaman, loudness, transkrip |
| Content QA | Automated QA, sampling, defect |

### 13.2 Pipeline

```text
Blueprint Berkas
  → AI draft offline (prompt versioned)
  → Automated QA (schema, level, romanisasi, duplicate, sensitivity)
  → Native review
  → Cultural review
  → Pedagogy review
  → Legal/plagiarism check
  → Import staging
  → Publish release
  → Monitor
  → Correct / retire
```

### 13.3 Gate kualitas

- 0 placeholder; 100% soal punya penjelasan `id` + `en`.
- 100% listening punya audio + transkrip.
- 100% Berkas punya content warning dan sumber budaya.
- 100% Berkas lolos review native + budaya + pedagogi.
- Duplikat fingerprint 0; near-duplicate < 0,5%.
- Answer-key audit ≥ 98%; jawaban salah diketahui 0.
- Defect rate sampel ≤ 2%; jika > 2%, review 100% Berkas.
- Tidak ada konten yang menyalin karya berhak cipta.
- Tidak ada klaim faktual yang tidak diverifikasi.

### 13.4 Ritme rilis

| Ritme | Isi |
|---|---|
| Mingguan | Patch typo, audio, penjelasan |
| Dua mingguan | 1 Berkas baru per bahasa prioritas |
| Bulanan | Release konten + laporan kualitas |
| Kuartalan | Audit 13 bahasa + review kebijakan |

### 13.5 Insiden konten

| Severity | Contoh | SLA |
|---|---|---|
| S1 | Konten sensitif/berbahaya, jawaban salah masif, audio rusak | Tarik ≤ 24 jam; komunikasi |
| S2 | Penjelasan membingungkan, typo berulang, budaya tidak akurat | Perbaiki ≤ 7 hari |
| S3 | Saran gaya | Backlog |

---

## 14. Roadmap dan Tim

### 14.1 Fase

| Fase | Durasi | Deliverable | Exit criteria |
|---|---:|---|---|
| **0 — Discovery** | 2 minggu | Prototipe hub/player, story bible 4 bahasa, technical spike | 5 usability test; arsitektur disetujui |
| **1 — Pilot** | 8 minggu | 4 bahasa × 2 Berkas; hub, player, XP, streak, hearts, quest, arsip | 500 beta learner; 0 answer-key leak; D7 ≥ baseline |
| **2 — Season 1** | 10 minggu | 13 bahasa × 1 Berkas; liga opt-in, toko, notifikasi, musim | 13 Berkas published; review sign-off; crash-free ≥ 99,5% |
| **3 — Scale** | 8 minggu | Tier lengkap 5×1 Berkas; 65 Berkas; accessibility audit | 65 Berkas; WCAG AA; 13 bahasa live |
| **4 — Full library** | 9–12 bulan | 130 Berkas; 10/bahasa; season berulang | 130 Berkas reviewed; retensi target |

### 14.2 Tim minimum

- 1 Product Lead
- 1 Product Designer
- 2 Full-stack Engineer
- 1 Narrative Lead
- 1 Content Ops Lead
- 13 Native/Cultural Reviewer (part-time, per bahasa)
- 1 Audio Producer
- 1 Data Analyst
- 1 Legal/Trust & Safety (part-time)
- 1 QA/Accessibility

### 14.3 Dependensi

- Story content engine dan `StorySceneMeta`.
- Audio pipeline (voice actor/TTS) dan transkrip.
- Analytics event pipeline.
- Moderation/report tooling.
- i18n UI dan font aksara.
- Prisma migration + `architecture-context.md`.

### 14.4 Biaya (indikatif)

Biaya utama: review native/budaya (bottleneck), audio, seni, dan engineering. Jangan mengunci angka sebelum pilot; ukur **biaya per Berkas published** dan **biaya per learner aktif**. Target indikatif: biaya review + budaya ≤ 40% biaya produksi Berkas.

---

## 15. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Stereotip budaya | Kehilangan kepercayaan; viral backlash | Reviewer budaya punya veto; sumber; uji dengan native |
| Plagiarisme/IP | Takedown, hukum | Originalitas; scan kemiripan; legal review |
| Horor berlebihan | Distress, rating/app store | 13+; tanpa gore; Mode Siang; content warning |
| Gamifikasi menekan | Churn, burnout | Tanpa pay-to-continue; hearts lunak; streak repair; opt-in liga |
| Konten kurang | Learner bosan | Season 1 fokus; rilis bertahap; review bottleneck dihormati |
| Kualitas bahasa | Kepercayaan turun | Native review; level whitelist; audio review |
| Liga tidak fair | Frustrasi | Cohort kecil; cap XP; anti-cheat; opt-in |
| Notifikasi berlebihan | Opt-out, uninstall | Maks. 1/hari; quiet hours; copy netral |
| Performa | Drop-off | Cache konten; server component; audio CDN |
| Privasi anak | Risiko hukum | 13+; pseudonim; tanpa DM; report/block |

---

## 16. Acceptance Criteria

- [ ] Learner dapat memilih bahasa, membuka Berkas, dan menyelesaikan Bab pertama.
- [ ] Hub menampilkan data nyata: streak, XP, hearts, quest, Berkas aktif.
- [ ] Player mendukung minimal MCQ, fill, ordering, matching, listening, inference.
- [ ] Answer key tidak pernah ada di client sebelum submit.
- [ ] Submit duplikat tidak menggandakan XP/Permata.
- [ ] XP harian dibatasi 500; XP liga 300/hari.
- [ ] Streak increment sekali per hari; freeze/repair bekerja.
- [ ] Hearts habis menawarkan Latihan Tenang; progres tetap.
- [ ] 3 Jejak Harian deterministik; klaim idempoten.
- [ ] Papan Bukti dapat diselesaikan tanpa timer; Segel 1–3 bintang.
- [ ] Arsip menyimpan Segel/kartu bukti lintas bahasa.
- [ ] Peti deterministik; tidak ada gacha.
- [ ] Toko tidak menjual XP/jawaban/posisi liga.
- [ ] Liga opt-in, cohort 30, pseudonim, tanpa global all-time.
- [ ] Rantai Jejak tidak increment jika salah satu tidak aktif.
- [ ] Musim tidak menghilangkan konten setelah berakhir.
- [ ] Notifikasi opt-in, quiet hours, mudah dimatikan.
- [ ] Mode Siang dan content warning tersedia.
- [ ] Keyboard-only menyelesaikan 1 Bab `ja` dan 1 Bab `ar`.
- [ ] Screen reader membaca dialog, soal, pilihan, feedback.
- [ ] Semua audio punya transkrip.
- [ ] 13 Berkas Season 1 lolos review native/budaya/pedagogi.
- [ ] Tidak ada konten yang menyalin Duolingo/karya berhak cipta.
- [ ] p95 hub ≤ 300 ms; LCP ≤ 2,5 s.
- [ ] Analytics event inti terkirim tanpa PII.
- [ ] `npx tsc --noEmit` dan `npm run build` lulus.

---

## 17. Pertanyaan Terbuka

1. Apakah Jejak Kota **menggantikan** atau **melengkapi** story-first? Rekomendasi: melengkapi sebagai sisi malam.
2. Apakah rating 13+ dapat diterima untuk semua pasar, atau perlu versi 16+ terpisah?
3. Empat bahasa pilot: `ja`, `zh`, `en`, `id`—atau ganti `zh` dengan `es` untuk pasar yang lebih luas?
4. Apakah liga opt-in default **OFF** untuk semua akun, atau ON untuk learner dewasa?
5. Apakah hearts harus diterapkan di semua modul, atau hanya Jejak Kota?
6. Nama mata uang “Permata” atau nama khas Lango lain?
7. Audio: voice actor untuk pilot, TTS untuk skala—berapa ambang kualitas?
8. Apakah kosmetik boleh dijual dengan uang setelah v1, atau tetap hanya Permata?
9. Apakah Rantai Jejak perlu persetujuan parental untuk akun 13–17?
10. Apakah 130 Berkas cukup, atau perlu 15 Berkas/bahasa untuk full library?
11. Bagaimana menangani learner yang sudah punya streak/XP lama—migrasi atau mulai baru?
12. Apakah leaderboard global yang ada di `/[lang]/leaderboard` akan dihapus, diganti liga, atau dipertahankan sebagai “statistik komunitas” non-kompetitif?

---

## 18. Dampak ke Dokumen Lain

Jika disetujui:

1. **`docs/PRD-story-first-curriculum.md`** — revisi non-goal: “tidak ada leaderboard global” tetap; “liga mingguan opt-in” dikecualikan. Tambahkan catatan bahwa Jejak Kota adalah lapisan pengalaman, bukan pengganti kurikulum.
2. **`context/ui-context.md`** — tambahkan permukaan Jejak Kota, aturan Papan Bukti, Mode Siang, dan larangan meniru visual Duolingo.
3. **`context/architecture-context.md`** — tambahkan `CaseMeta`, `CaseProgress`, `QuestAssignment`, `LeagueCohort`, `CurrencyLedger`, dan perubahan `UserStats`.
4. **`context/progress-tracker.md`** — catat PRD dibuat dan keputusan terbuka.
5. **`context/feature-specs/10-jejak-kota.md`** — spec teknis setelah JK-01–JK-18 disetujui.

---

## Lampiran A — Duolingo Parity dan Diferensiasi

| Kapabilitas | Duolingo | Jejak Kota | Catatan |
|---|---|---|---|
| Pelajaran pendek | Ya | Ya (5–7 menit) | Sama-sama bite-sized |
| Path/quest map | Ya | Ya (peta Berkas) | Original |
| Streak | Ya | Ya (global, freeze/repair) | Tanpa shaming |
| XP/level | Ya | Ya | Level tidak mengunci konten |
| Hearts | Ya | Ya (soft fail) | Latihan Tenang |
| Gems/shop | Ya | Ya (Permata) | Tanpa jual XP/nyawa |
| Daily quests | Ya | Ya (3 Jejak) | Satu selalu review |
| Leagues | Ya | Ya (opt-in, 30 cohort) | Tanpa global all-time |
| Chests | Ya | Ya (deterministik) | Tanpa loot box |
| Friend streak | Ya | Ya (Rantai Jejak) | Maks. 3 |
| Stories | Ya | Ya (urban legend) | Diferensiasi utama |
| Karakter | Ya | Ya (Kurator + tokoh lokal) | Original |
| Speaking | Ya | P1 | Tidak wajib pilot |
| AI roleplay | Ya (Max) | Tidak | Future |
| Global leaderboard | Ya | Tidak | Sengaja |
| Pay-to-continue | Ya (hearts) | Tidak | Etika |
| Loot box | Tidak | Tidak | Etika |
| Iklan | Ya | Tidak di v1 | Fokus belajar |

---

## Lampiran B — Tabel Hadiah Ringkas

| Sumber | XP | Permata | Catatan |
|---|---:|---:|---|
| Adegan selesai | 20 | — | Sekali |
| Bab selesai | 30 | 10 | Sekali |
| Berkas selesai | 80 | 25 | Sekali |
| Bab sempurna | +20 | — | Sekali |
| Deduksi pertama | 40 | — | Sekali |
| Jejak Harian | 15–30 | 5–10 | 3/hari |
| Review | 5/kartu | 1/10 kartu | Cap 5 Permata/hari |
| Liga | — | 20–100 | Mingguan |
| Achievement | — | 10–50 | Sekali |
| Rantai Jejak | 10/hari | — | 7/30 hari bonus |

**Sink:** hint 15, freeze 50, repair 80, boost 40, kosmetik 100–500.

---

## Lampiran C — Contoh Jejak Harian dan Copy

**Contoh Jejak Harian:**
1. “Selesaikan 1 Adegan di Berkas aktif.” — 20 XP + 5 Permata.
2. “Review 8 kartu dari Brankas Kata.” — 15 XP + 5 Permata.
3. “Kumpulkan 3 petunjuk baru.” — 30 XP + 10 Permata.

**Copy onboarding:**
> “Setiap kota punya cerita yang tidak masuk berita. Kamu akan membuka Berkas, mengumpulkan petunjuk, dan menyimpulkan sendiri. Bahasa target adalah alat utamamu.”

**Copy Berkas terkunci:**
> “Berkas ini masih disegel. Selesaikan Bab 3 di Berkas sebelumnya untuk membukanya.”

**Copy hearts habis:**
> “Nyawa habis. Kamu bisa lanjut di Latihan Tenang—progres cerita tetap tersimpan, tetapi tidak ada XP atau poin liga. Atau istirahat sebentar; nyawa pulih 1 tiap 30 menit.”

**Copy liga:**
> “Liga Jejak adalah latihan mingguan, bukan ujian. Kamu bisa keluar kapan saja tanpa kehilangan progres.”

---

## Lampiran D — Template Story Bible Berkas

| Field | Isi |
|---|---|
| ID & bahasa | `jk-{lang}-{tier}-{caseNo}` |
| Judul native + English | 1 judul pendek, mudah diingat |
| Logline | 1–2 kalimat: misteri + taruhan emosional |
| Motif folklor | 1–3 motif; sumber; status public domain |
| Lokasi | Kota/daerah fiktif atau nyata; musim; waktu |
| Tokoh | Nama, usia, keinginan, rahasia, cara bicara |
| Bahasa | Level, 12–20 kosakata, 1–2 grammar, 2–4 listening |
| Struktur | 3 Bab × 3 Adegan; hook, komplikasi, turn, cliffhanger |
| Bukti | 5–7 kartu; 2 bukti kunci; kesimpulan |
| Culture note | 1–2 catatan dengan sumber |
| Content warning | Kesedihan, kehilangan, suasana gelap, dll. |
| Ending | Rasional, ambigu, atau magical realism; tanpa klise |
| Sensitivitas | Daftar hal yang dihindari; reviewer |
| Canon | Nama tempat, tanggal, aturan dunia |
| Review | Native, budaya, pedagogi, legal; status |

---

## Lampiran E — Checklist Kesiapan Pilot

- [ ] Story bible 4 bahasa disetujui.
- [ ] 8 Berkas, 72 Adegan, 360–432 latihan selesai.
- [ ] 100% audio + transkrip untuk listening.
- [ ] 100% soal punya penjelasan `id` + `en`.
- [ ] Review native/budaya/pedagogi tercatat.
- [ ] Answer key tidak bocor di client.
- [ ] XP/streak/hearts/quest idempoten.
- [ ] Liga opt-in berjalan di staging.
- [ ] Mode Siang dan content warning tersedia.
- [ ] Keyboard/screen reader diuji.
- [ ] Analytics event tervalidasi.
- [ ] 500 beta learner diberi akses.
- [ ] Rollback content release diuji.
- [ ] Tidak ada konten yang menyalin Duolingo/karya berhak cipta.

---

**Definisi akhir:** Jejak Kota berhasil jika learner kembali bukan karena takut kehilangan streak, tetapi karena **ingin tahu apa yang terjadi di kota itu malam berikutnya**—dan menyadari bahwa mereka memahami bahasanya sedikit lebih baik untuk mengetahuinya.
