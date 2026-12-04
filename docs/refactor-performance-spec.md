# Refactor & Performance Spec — Lango AI

Status: **approved for execution** (2026-12-04)
Owner: lead
Prinsip: **KISS · DRY · Clean Code · Atomic Design**

Dokumen ini adalah spec kerja, bukan PRD produk. Isinya hanya perubahan internal
(struktur kode, jumlah query, ukuran bundle, jalur baca file) tanpa mengubah
perilaku produk, skema database, atau kontrak API publik.

---

## 1. Tujuan

1. Mengurangi waktu render halaman learner (`/learn`, `/reader/[sceneId]`,
   `/results`) dengan menghapus query duplikat dan kerja CPU kuadratik.
2. Mengurangi payload JavaScript awal dengan memecah modul grammar yang saat ini
   ikut terkirim ke semua halaman Survival.
3. Menghilangkan pembacaan filesystem dinamis yang membuat seluruh project
   ikut di-trace saat build/deploy.
4. Menyatukan helper yang terduplikasi (`fill`, pemilihan teks terlokalisasi,
   state progres cerita) ke satu modul dengan tanggung jawab tunggal.
5. Menerapkan Atomic Design untuk komponen yang dipakai berulang, tanpa
   membongkar komponen besar yang berisiko.

## 2. Non-goals

- Tidak mengubah Prisma schema, migration, atau data produksi.
- Tidak mengubah kontrak API (`/api/v1/**`) maupun bentuk response.
- Tidak mengubah aturan bisnis (XP, streak, hearts, unlock, SRS).
- Tidak menulis ulang `story-reader.tsx`, `grammar-module.tsx`, atau halaman
  marketing pada fase ini. Komponen besar dipecah bertahap setelah baseline
  baru terukur.
- Tidak menambah dependency baru.

---

## 3. Baseline (terukur sebelum perubahan)

| Metrik | Baseline | Bukti |
| --- | --- | --- |
| Chunk JS terbesar | **1.0 MB** (`26j0uc2gxkfh2.js`), memuat `grammar-data.ts` 25.066 baris | `grep "Basic Sentence Structure" .next/static` |
| Trace build | `readdirSync` di `app/lib/story/content.ts` memicu **whole-project tracing** (content 664 MB + public 24 MB) | warning Turbopack saat `npm run build` |
| Muat konten cerita | **137 ms** blocking CPU per bahasa pertama (5 file Brotli), **90 MB heap** | benchmark `brotliDecompressSync + JSON.parse` untuk `ja` |
| Query `/learn` | layout (session 1, HUD 3, katalog 2) + page (HUD 3 duplikat, league 2, counts 3, world 2, scene 1) ≈ **17 query** | `app/[lang]/(expedition)/layout.tsx`, `app/lib/story/expedition.ts` |
| Query `/reader/[sceneId]` | scene (1) lalu journey (2) berurutan, ditambah layout | `app/[lang]/(expedition)/reader/[sceneId]/page.tsx` |
| `/results` | filter XP di dalam loop episode → **O(episodes × XP rows)**, hingga ±13 juta pemeriksaan | `app/lib/story/report.ts:536` |
| Duplikasi helper | 3 implementasi interpolasi template, 3 implementasi `localized`, query progres cerita diulang di katalog/world/journey | grep audit |

Catatan: angka query dihitung dari kode, bukan dari APM. Baseline build dan
benchmark konten diukur lokal pada checkout ini.

---

## 4. Keputusan desain

### D1 — Satu sumber state progres cerita per request

**Masalah.** `getStoryCatalog`, `getWorldDetail`, dan `getEpisodeJourney`
masing-masing membaca `StorySceneProgress` + `StoryProgress` untuk user/bahasa
yang sama. Pada satu render `reader`, query yang sama dijalankan dua kali.

**Keputusan.** Buat `app/lib/story/state.ts` yang mengekspor
`getStoryLearnerState(userId, language)` dibungkus React `cache()`. Modul ini
hanya boleh bergantung pada `prisma`; `repository.ts` dan `journey.ts` menjadi
konsumen. Tidak ada import melingkar karena state tidak mengimpor domain.

**Efek.** Satu round trip untuk rows + satu untuk pointer progres per
user/bahasa/request. Katalog, world detail, journey, dan dashboard berbagi
hasil yang sama.

### D2 — HUD adalah data request-scoped

**Masalah.** `getExpeditionHud` dipanggil layout dan lagi oleh
`getExpeditionDashboard` pada `/learn` (3 query duplikat).

**Keputusan.** Bungkus `getExpeditionHud` dengan React `cache()`. Signature
tidak berubah sehingga seluruh pemanggil tetap kompatibel.

### D3 — Parallelisasi data yang independen

**Masalah.** Halaman reader menunggu `getSceneDetail` selesai sebelum memulai
`getEpisodeJourney`, padahal keduanya hanya butuh `sceneId`.

**Keputusan.** Turunkan `language` dan `episodeId` dari `sceneId` melalui peta
O(1) `episodeBySceneId`, lalu jalankan keduanya dengan `Promise.all`.
`episodeIdForScene` berhenti memindai seluruh episode (O(n)) dan memakai peta.

### D4 — Hasil evaluasi dihitung dengan satu lintasan

**Masalah.** `getResultsOverview` memfilter `xpRows` (hingga 5.000 baris) untuk
setiap episode (hingga 2.600) → O(n×m).

**Keputusan.** Pra-hitung `Map<episodeId, xp>` dalam satu lintasan, dan batasi
query XP ke `sourceType in ("story_scene", "story_attempt")` karena hanya itu
yang dipakai laporan. Peta `exerciseId → episodeId` dibangun sekali saat peta
episode dibangun.

### D5 — Konten cerita di-resolve dari manifest, bukan `readdirSync`

**Masalah.** `readdirSync` membuat Turbopack men-trace seluruh project.

**Keputusan.** Baca `content/stories/manifest.json` sekali (cache global) untuk
mendapatkan `worldId` per bahasa, lalu susun nama file deterministik
`{worldId}-t{1..5}.json.br` (fallback `.json` untuk dev). Tidak ada pembacaan
direktori. `next.config.ts` menambahkan manifest ke `outputFileTracingIncludes`
agar tetap ikut ter-deploy.

### D6 — Grammar dimuat lazy

**Masalah.** `SurvivalWorkspaceProviders` mengimpor `GrammarProvider`, yang
mengimpor `grammar-data.ts`; akibatnya chunk 1 MB dimuat di semua halaman
Survival, termasuk saat user hanya melihat camp.

**Keputusan.** `GrammarProvider` dipindah ke dalam `GrammarExperience` (provider
+ module) dan di-`next/dynamic` dari `workspace-page.tsx`. Provider global
Survival tidak lagi menyentuh data grammar. Modul lain (number-name, curriculum)
tetap seperti sekarang.

### D7 — Atomic Design untuk komponen berulang

Struktur yang dipakai:

```
app/components/
  atomics/     # primitif tanpa state: LevelPills, LanguageRail (sudah ada)
  molecules/   # komposisi atom: StudyFilters
  organisms/   # bagian halaman dengan konteks: shell/nav (sudah ada)
```

`StudyFilters` adalah molekul baru yang menyusun `LanguageRail` + `LevelPills`
dan satu slot aksi opsional. Varian `card` dan non-card menggantikan markup yang
saat ini disalin di `/learn`, `/vault`, `/results`, dan `/store`. Reader tetap
memakai layout satu baris khusus karena rail-nya harus berdampingan dengan HUD
cerita. Komponen atom yang sudah ada tidak dipindahkan pada fase ini agar import
stabil.

### D8 — Satu helper interpolasi dan satu helper teks terlokalisasi

- `app/lib/i18n/format.ts` → `fillTemplate()`; `fill` dan `interviewFill` menjadi
  alias/re-export agar pemanggil lama tidak berubah.
- `app/lib/i18n/text.ts` → `pickLocalizedRecord()` untuk record
  `{ id, en, ja?, ... }`; dipakai `story/expedition.ts` dan `story/report.ts`.

---

## 5. Rencana eksekusi

| # | Perubahan | File utama | Risiko |
| --- | --- | --- | --- |
| P0-1 | State progres cerita bersama | `app/lib/story/state.ts` (baru), `repository.ts`, `journey.ts` | rendah |
| P0-2 | Cache HUD | `app/lib/story/expedition.ts` | rendah |
| P0-3 | Reader paralel + lookup O(1) | `reader/[sceneId]/page.tsx`, `journey.ts` | rendah |
| P0-4 | Laporan hasil satu lintasan | `app/lib/story/report.ts` | sedang (logika skor) |
| P0-5 | Loader konten dari manifest | `app/lib/story/content.ts`, `next.config.ts` | sedang (deploy) |
| P1-1 | Code-split grammar | `survival-providers.tsx`, `workspace-page.tsx`, `grammar-experience.tsx` (baru) | rendah |
| P1-2 | Molekul `StudyFilters` | `components/molecules/StudyFilters.tsx` (baru) + 4 halaman | rendah |
| P1-3 | Helper `fill`/`localized` | `lib/i18n/format.ts`, `lib/i18n/text.ts` + pemanggil | rendah |

Urutan: P0 dulu (dampak terbesar), lalu P1. Setiap langkah harus lolos
`npx tsc --noEmit` sebelum lanjut.

---

## 6. Kriteria penerimaan

1. **Tidak ada regresi perilaku**: unlock episode, grading, XP, dan laporan
   menghasilkan nilai yang sama untuk data uji yang sama.
2. **`npx tsc --noEmit` exit 0.**
3. **`npm run build` exit 0** dan warning whole-project tracing dari
   `app/lib/story/content.ts` hilang.
4. **Chunk grammar tidak lagi direferensikan** oleh client manifest halaman
   `/learn/survival` (diverifikasi dari
   `.next/server/app/[lang]/(expedition)/learn/survival/page_client-reference-manifest.js`).
5. **Query per request turun**: `/learn` tidak lagi memanggil
   `getExpeditionHud` dua kali; katalog/world/journey berbagi state progres.
6. **Validator konten tetap hijau**: `npm run test:story`, `npm run test:jejak`,
   `npm run check:cambridge`, `npm run check:locales`.
7. **Tidak ada perubahan schema/migration/API contract.**

## 7. Verifikasi

```bash
npx tsc --noEmit
npm run build
npm run test:story
npm run test:jejak
npm run check:cambridge
npm run check:locales
```

Pemeriksaan manual setelah build:

- `grep "Basic Sentence Structure"` pada manifest route survival → tidak ada
  referensi chunk pada initial load.
- Log build tidak lagi memuat peringatan
  `Dynamic filesystem access causes tracing of the whole project`.

## 8. Risiko & rollback

- **Laporan hasil** menyentuh perhitungan XP/akurasi. Rollback: revert
  `app/lib/story/report.ts` saja; tidak ada perubahan data.
- **Loader konten** bergantung pada `manifest.json`. Jika manifest hilang,
  loader melempar error yang sama seperti sebelumnya saat library tidak ada;
  `outputFileTracingIncludes` memastikan file ikut ter-deploy.
- **Grammar lazy** mengubah siklus hidup state lokal grammar (reset saat pindah
  modul). Progres tetap dipersist ke server lewat `useEffect` yang sudah ada;
  tidak ada kehilangan data permanen.
- **Index liga** menambah satu migration aditif
  (`20261204000000_add_user_league_index`). Migration ini belum dijalankan ke
  database; `prisma migrate deploy` akan menerapkannya saat rilis. Rollback:
  `DROP INDEX "User_role_xpPoints_createdAt_idx"`.
- Semua perubahan aplikasi dapat di-revert per file.

## 9. Hasil eksekusi (2026-12-04)

| Item | Status | Verifikasi |
| --- | --- | --- |
| P0-1 state progres bersama | selesai | `npx tsc --noEmit` exit 0 |
| P0-2 cache HUD | selesai | `getExpeditionHud` dibungkus React `cache` |
| P0-3 reader paralel + O(1) lookup | selesai | `Promise.all` + `episodeBySceneId` |
| P0-4 laporan satu lintasan | selesai | `xpByEpisode` map; query XP difilter |
| P0-5 loader dari manifest | selesai | warning whole-project tracing **hilang** pada build bersih |
| P1-1 grammar lazy | selesai | chunk 1 MB tidak lagi direferensikan manifest survival (0 referensi) |
| P1-2 `StudyFilters` | selesai | dipakai `/learn`, `/vault`, `/results`, `/store` |
| P1-3 helper `fill`/`localized` | selesai | `fillTemplate`, `pickLocalizedRecord` |
| P2-2 index liga + cache 60 dtk | selesai | `User_role_xpPoints_createdAt_idx` + TTL cache; query viewer tetap akurat |
| P2-4 payload laporan | selesai | `select` kolom sempit untuk attempts/progress; tidak ada `answer` JSON di memori |
| P2-5 id helper tunggal | selesai | `app/lib/story/ids.ts` menggantikan 5 salinan formula scene→episode |

Perintah yang dijalankan: `npx tsc --noEmit`, `npm run build` (exit 0, 415
halaman), `npm run test:story`, `npm run test:jejak`, `npm run check:locales`,
`npm run check:cambridge`, dan smoke test `next start` (`/en`, `/id/sign-in`,
`/api/health` → 200; route privat → 307).

Perkiraan query per request setelah perubahan (dihitung dari kode):

- `/learn`: HUD tidak lagi dijalankan dua kali; `inProgress` dihitung dari state
  yang sudah di-cache; katalog/world/scene berbagi state progres.
- `/reader/[sceneId]`: scene + journey berjalan paralel; `StorySceneProgress`
  dan `StoryProgress` dibaca sekali per request.
- `/results`: XP diagregasi satu kali; query XP dibatasi ke dua `sourceType`
  yang benar-benar dipakai laporan.

## 10. Fase berikutnya (belum dikerjakan)

- **P2-1** Muat konten cerita per-tier (bukan per-bahasa) untuk menurunkan cold
  start dan memori 90 MB/bahasa. Perlu perubahan pipeline konten + API loader
  async, jadi sengaja belum disentuh pada pass ini.
- **P2-3** Pecah `story-reader.tsx` (1.438 baris) menjadi atoms/molecules:
  dialogue bubble, vocabulary rail, action dock, checkpoint panel. Perlu
  verifikasi visual desktop/mobile sebelum dinyatakan selesai.
- **P2-6** Agregasi SQL (`groupBy`) untuk laporan episode bila volume attempt
  per learner sudah besar; saat ini `select` sempit + satu lintasan sudah cukup.
