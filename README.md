# ParuhKita
Tugas Besar PPL Projek ParuhKita

## Menjalankan aplikasi lokal

Jalankan setiap bagian berikut di terminal terpisah. Perintah ini menjaga frontend tetap di port `5173`, sesuai konfigurasi CORS dan Reverb lokal.

### Backend API

```powershell
Set-Location .\paruhkita-api
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Saat setup pertama, buat `APP_KEY` jika belum ada, lalu jalankan migrasi dan API:

```powershell
if (Select-String -Path .env -Pattern '^APP_KEY=$' -Quiet) { php artisan key:generate }
php artisan migrate
php artisan serve --host 127.0.0.1 --port 8000
```

### Worker dan WebSocket

Di terminal backend lain:
```powershell
Set-Location .\paruhkita-api
composer dev:messaging
```

Jika Reverb sudah berjalan, cukup jalankan worker agar tidak terjadi bentrok port:

```powershell
Set-Location .\paruhkita-api
php artisan queue:listen --tries=1 --timeout=0
```

### Ekspor laporan audit

Ekspor laporan audit admin dikelola langsung dari halaman **Laporan & Audit** (`/admin/laporan-audit`) dan mendukung CSV, Excel (`.xlsx`), serta PDF. Admin dapat memfilter periode dan kategori aktivitas, memantau status, mengubah permintaan yang masih menunggu, melihat detail, mengunduh hasil, dan menghapus riwayat ekspor. Hasil akan otomatis diunduh setelah worker menyelesaikan proses. Pastikan worker pada bagian **Worker dan WebSocket** aktif. Di XAMPP, aktifkan extension `gd` dan `zip` di `C:\xampp\php\php.ini` sebelum menjalankan `composer install`.

Filter tambahan mencakup jenis aksi (`create`, `update`, `delete`) dan role pelaku.

### Frontend

```powershell
Set-Location .\paruhkita-fe
npm install
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev -- --host 127.0.0.1
```

Buka frontend di `http://127.0.0.1:5173`. Jika backend memakai kredensial Reverb lokal yang berbeda dari contoh, samakan `VITE_REVERB_APP_KEY` di `paruhkita-fe/.env.local` dengan `REVERB_APP_KEY` di `paruhkita-api/.env`, lalu mulai ulang Vite. Ganti kredensial contoh sebelum deployment.
