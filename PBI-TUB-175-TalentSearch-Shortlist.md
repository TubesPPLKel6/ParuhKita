# PBI TUB-175 — Pencarian Kandidat & Pengelolaan Shortlist

| Atribut | Nilai |
| --- | --- |
| **ID** | TUB-175 |
| **Tipe** | Story |
| **Prioritas** | Medium |
| **Sprint** | TUB Sprint 2 |
| **Reporter** | Syakira Al Aafiyah |
| **Assignee** | Farisya Lucy Aulia |
| **Status** | Diimplementasikan pada ParuhKita |

## Judul

Sebagai merchant, saya ingin mencari dan mengelola daftar kandidat berdasarkan keterampilan, pengalaman, portofolio, dan ketersediaan waktu agar dapat menemukan mahasiswa yang sesuai dengan kebutuhan pekerjaan.

## Deskripsi

Merchant membutuhkan pusat pencarian talenta (Talent Search) yang memungkinkan penelusuran profil mahasiswa berdasarkan kriteria rekrutmen, melihat detail profil kandidat, lalu menyimpan kandidat pilihan ke dalam daftar shortlist beserta catatan evaluasi. Fitur ini melengkapi halaman **Kandidat** yang sudah ada (pengelolaan pelamar lowongan) tanpa mengubah alur tersebut.

## Acceptance Criteria

1. Merchant dapat mengakses halaman **Cari Talenta** untuk mencari dan menyaring profil mahasiswa berdasarkan:
   - keterampilan (*skills*),
   - pengalaman kerja,
   - portofolio,
   - ketersediaan waktu (*availability*).
2. Merchant dapat membuka halaman detail profil mahasiswa yang menampilkan riwayat pengalaman, daftar keterampilan, portofolio, pendidikan, dan ketersediaan waktu.
3. Merchant dapat membuat daftar *shortlist* baru dan menamainya sesuai kebutuhan posisi rekrutmen.
4. Merchant dapat menambahkan kandidat ke daftar *shortlist* tertentu serta menyisipkan catatan evaluasi pada kandidat tersebut.
5. Merchant dapat memperbarui informasi daftar *shortlist* (mengubah nama/deskripsi) dan mengedit catatan kandidat kapan saja.
6. Merchant dapat menghapus kandidat dari daftar *shortlist* maupun menghapus daftar *shortlist* yang tidak diperlukan.
7. Sistem memvalidasi bahwa nama daftar *shortlist* tidak boleh kosong sebelum daftar dibuat atau diperbarui.
8. Sistem menampilkan notifikasi keberhasilan atau kegagalan setiap proses penyimpanan, pembaruan, dan penghapusan data shortlist.

## Implementasi Backend

### Data model

- `candidate_shortlists`
  - `id`, `merchant_profile_id`, `name`, `description`, `timestamps`
- `candidate_shortlist_items`
  - `id`, `candidate_shortlist_id`, `student_user_id`, `note`, `timestamps`
  - unik per pasangan (`candidate_shortlist_id`, `student_user_id`)

Migrasi: `paruhkita-api/database/migrations/2026_12_04_000001_create_candidate_shortlists_tables.php`

### Endpoint

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/v1/merchant/talent-search` | Pencarian & filter kandidat (paginasi) |
| GET | `/api/v1/merchant/talent-search/{student}` | Detail profil kandidat |
| GET | `/api/v1/merchant/shortlists` | Daftar shortlist milik merchant |
| POST | `/api/v1/merchant/shortlists` | Membuat shortlist baru |
| GET | `/api/v1/merchant/shortlists/{shortlist}` | Detail shortlist beserta kandidat |
| PUT | `/api/v1/merchant/shortlists/{shortlist}` | Mengubah nama/deskripsi shortlist |
| DELETE | `/api/v1/merchant/shortlists/{shortlist}` | Menghapus shortlist |
| POST | `/api/v1/merchant/shortlists/{shortlist}/items` | Menambah kandidat + catatan |
| PUT | `/api/v1/merchant/shortlists/{shortlist}/items/{item}` | Mengubah catatan kandidat |
| DELETE | `/api/v1/merchant/shortlists/{shortlist}/items/{item}` | Menghapus kandidat dari shortlist |

Filter Talent Search: `q`, `skills`, `day`, `min_hours`, `has_portfolio`, `has_experience`, `sort`, `page`, `per_page`.

Endpoint hanya dapat diakses merchant pemilik data. Profil mahasiswa yang privat atau akun nonaktif tidak ditampilkan. Setiap perubahan dicatat melalui `ActivityLogService`.

### Berkas utama

- `app/Http/Controllers/Api/TalentSearchController.php`
- `app/Http/Controllers/Api/CandidateShortlistController.php`
- `app/Services/TalentProfileService.php`
- `app/Models/CandidateShortlist.php`
- `app/Models/CandidateShortlistItem.php`

## Implementasi Frontend

| Route | Halaman |
| --- | --- |
| `/merchant/talent-search` | Pencarian talenta + filter + kartu kandidat |
| `/merchant/talent-search/:studentId` | Detail profil kandidat |
| `/merchant/shortlists` | Pengelolaan daftar shortlist & catatan |

Navigasi baru **Cari Talenta** ditambahkan pada sidebar, navigasi mobile, dan navigasi atas merchant. Menu serta halaman lama tidak diubah.

Berkas utama:

- `src/pages/merchant/MerchantTalentSearch.jsx`
- `src/pages/merchant/MerchantTalentDetail.jsx`
- `src/pages/merchant/MerchantShortlists.jsx`
- `src/components/merchant/talent/CandidateCard.jsx`
- `src/components/merchant/talent/AddToShortlistModal.jsx`
- `src/components/merchant/talent/candidateUtils.js`

## Validasi & Notifikasi

- Nama shortlist wajib diisi (validasi klien dan server).
- Catatan evaluasi maksimal 1.000 karakter.
- Kandidat yang sudah ada pada shortlist yang sama tidak dapat ditambahkan dua kali.
- Notifikasi sukses/gagal ditampilkan sebagai toast pada halaman pencarian, detail, dan shortlist.
- Modal konfirmasi ditampilkan sebelum menghapus shortlist atau kandidat.

## Pengujian

Feature test: `paruhkita-api/tests/Feature/TalentSearchTest.php`

Mencakup:

- pencarian dan filter berdasarkan keterampilan, pengalaman, portofolio, hari, dan minimal jam;
- detail kandidat beserta keanggotaan shortlist;
- CRUD shortlist dan catatan kandidat;
- validasi nama kosong dan duplikasi kandidat;
- pembatasan akses antar-merchant serta penolakan akses mahasiswa;
- penyembunyian profil privat/akun nonaktif.

Hasil: **5 test, 60 assertion lulus**.

## Catatan Kompatibilitas

- Fitur lama (halaman Kandidat, pelamar lowongan, verifikasi merchant, dan lain-lain) tidak diubah perilakunya.
- Perubahan pada berkas lama bersifat aditif: relasi model, import route, entri navigasi, dan definisi route baru.
