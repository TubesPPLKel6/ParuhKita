# PBI TUB-176 — Rating & Catatan Kinerja Mahasiswa Pasca-Kerja

| Atribut | Nilai |
| --- | --- |
| **ID** | TUB-176 |
| **Tipe** | Story |
| **Prioritas** | Medium |
| **Sprint** | TUB Sprint 2 |
| **Reporter** | Syakira Al Aafiyah |
| **Assignee** | Farisya Lucy Aulia |
| **Status** | Diimplementasikan pada ParuhKita |

## Judul

Sebagai merchant, saya ingin memberikan dan mengelola rating serta catatan kinerja mahasiswa setelah pekerjaan selesai agar riwayat performa kerja mahasiswa dapat terdokumentasi dan menjadi bahan evaluasi.

## Deskripsi

Fitur ini menambahkan halaman **Riwayat Pekerja** untuk merchant dan **Riwayat Kinerja** untuk mahasiswa. Merchant dapat menandai masa kerja mahasiswa sebagai selesai, mengisi rating serta catatan evaluasi, menyimpannya sebagai draf, mempublikasikannya, mengubahnya dalam batas waktu, dan menghapus draf. Penilaian yang sudah dipublikasikan bersifat permanen dan hanya dapat dibaca oleh mahasiswa.

Alur lama (lamaran, kandidat, logbook, dan status lamaran) tidak diubah. Penambahan dilakukan secara aditif melalui kolom, tabel, endpoint, route, dan halaman baru.

## Acceptance Criteria

1. Merchant dapat melihat daftar mahasiswa yang telah menyelesaikan masa kerja pada halaman **Riwayat Pekerja**.
2. Merchant dapat membuka formulir evaluasi kinerja hanya untuk mahasiswa yang pekerjaannya telah ditandai selesai.
3. Merchant dapat mengisi rating (1–5) dan catatan evaluasi kinerja secara rinci.
4. Merchant dapat menyimpan penilaian sebagai **draf** atau langsung **mempublikasikannya**.
5. Merchant dapat melihat seluruh riwayat rating dan catatan kinerja yang pernah diberikan.
6. Merchant dapat mengubah rating/catatan yang telah dipublikasikan selama masih dalam batas waktu **7 hari**.
7. Merchant hanya dapat menghapus penilaian yang masih berstatus **draf**.
8. Sistem memvalidasi rating dan catatan wajib diisi sebelum draf/publikasi disimpan.
9. Sistem menampilkan notifikasi keberhasilan atau kegagalan pada setiap proses simpan, ubah, publikasi, dan hapus.
10. Penilaian yang telah dipublikasikan terkunci permanen (tidak dapat dihapus), hanya dapat dibaca pada halaman riwayat kinerja mahasiswa setelah batas waktu perubahan berakhir.

## Aturan Bisnis

- Mahasiswa dianggap menyelesaikan pekerjaan jika `job_applications.completed_at` terisi atau status lamaran bernilai `completed` (kompatibilitas data lama).
- Merchant hanya dapat menandai selesai dan menilai lamaran yang statusnya `accepted` atau `completed`.
- Satu lamaran hanya memiliki satu penilaian (`unique job_application_id`).
- Draf dapat diubah dan dihapus kapan saja.
- Penilaian terpublikasi dapat diubah maksimal 7 hari setelah `published_at`.
- Setelah 7 hari, penilaian terpublikasi terkunci, tidak dapat diubah maupun dihapus.
- Mahasiswa hanya dapat melihat penilaian berstatus `published`; draf tidak ditampilkan.
- Merchant hanya dapat mengakses data miliknya sendiri, dan fitur merchant mensyaratkan usaha terverifikasi.

## Implementasi Backend

### Data model

- Kolom baru `job_applications.completed_at` (nullable timestamp, additive).
- Tabel `performance_evaluations`
  - `id`, `merchant_profile_id`, `job_application_id` (unik), `student_user_id`
  - `rating` (1–5), `note`, `status` (`draft`/`published`), `published_at`, `timestamps`

Migrasi: `paruhkita-api/database/migrations/2026_12_04_000002_create_performance_evaluations_table.php`

### Endpoint

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/v1/merchant/work-history` | Daftar pekerja aktif, pekerja selesai, ringkasan, dan riwayat penilaian |
| POST | `/api/v1/merchant/work-history/{jobApplication}/complete` | Menandai masa kerja selesai |
| POST | `/api/v1/merchant/work-history/{jobApplication}/evaluation` | Membuat draf atau mempublikasikan penilaian |
| PUT | `/api/v1/merchant/performance-evaluations/{evaluation}` | Mengubah rating/catatan atau mempublikasikan draf |
| DELETE | `/api/v1/merchant/performance-evaluations/{evaluation}` | Menghapus draf penilaian |
| GET | `/api/v1/student/performance-history` | Riwayat kinerja mahasiswa (hanya published, read-only) |

Filter `work-history`: `status` (`all`, `completed`, `active`), `evaluation_status` (`all`, `none`, `draft`, `published`), `q`.

### Berkas utama

- `app/Http/Controllers/Api/WorkPerformanceController.php`
- `app/Models/PerformanceEvaluation.php`
- `app/Models/JobApplication.php` (relasi + `completed_at`)
- `app/Models/MerchantProfile.php` (relasi)
- `app/Models/User.php` (relasi)

## Implementasi Frontend

| Route | Halaman |
| --- | --- |
| `/merchant/work-history` | Riwayat Pekerja: daftar pekerja, tandai selesai, form penilaian, riwayat rating/catatan |
| `/riwayat-kinerja` | Riwayat Kinerja mahasiswa: rating & catatan published, read-only |

Menu baru:
- Merchant: **Riwayat Pekerja**
- Mahasiswa: **Riwayat kinerja**

Berkas utama:

- `src/pages/merchant/MerchantWorkHistory.jsx`
- `src/pages/student/RiwayatKinerja.jsx`
- `src/components/merchant/performance/EvaluationModal.jsx`
- `src/components/merchant/performance/RatingStars.jsx`

## Validasi & Notifikasi

- Rating wajib dipilih (1–5).
- Catatan wajib diisi, minimal 10 karakter, maksimal 5.000 karakter.
- Seluruh kolom wajib terisi baik untuk simpan draf maupun publikasi.
- Tombol publikasi disertai peringatan bahwa data tidak dapat dihapus dan hanya dapat diubah dalam 7 hari.
- Toast sukses/gagal ditampilkan pada aksi tandai selesai, simpan draf, publikasi, ubah, dan hapus.
- Modal konfirmasi sebelum menandai pekerjaan selesai dan sebelum menghapus draf.

## Pengujian

Feature test: `paruhkita-api/tests/Feature/WorkPerformanceTest.php`

Mencakup:

- daftar pekerja dan penandaan pekerjaan selesai;
- validasi rating/catatan/aksi;
- simpan draf, publikasi, dan riwayat mahasiswa;
- larangan penilaian ganda dan penghapusan data terpublikasi;
- penguncian setelah batas 7 hari;
- hanya draf yang dapat dihapus dan hanya pekerjaan selesai yang dapat dinilai;
- pembatasan akses antar-merchant dan akses mahasiswa.

Hasil: **5 test, 49 assertion lulus**. Full suite: **74/75 lulus** (1 kegagalan lama pada `MessageConversationTest` terkait konfigurasi broadcast lokal, di luar fitur ini).

## Catatan Kompatibilitas

- Tidak ada halaman atau alur lama yang diubah perilakunya.
- Perubahan pada berkas lama bersifat aditif: kolom `completed_at`, relasi model, import route, entri navigasi, dan definisi route baru.
- Data lama tetap valid; lamaran dengan status `accepted` muncul sebagai pekerja aktif dan dapat ditandai selesai.
