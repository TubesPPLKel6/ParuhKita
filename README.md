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

### Frontend

```powershell
Set-Location .\paruhkita-fe
npm install
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev -- --host 127.0.0.1
```

Buka frontend di `http://127.0.0.1:5173`. Jika backend memakai kredensial Reverb lokal yang berbeda dari contoh, samakan `VITE_REVERB_APP_KEY` di `paruhkita-fe/.env.local` dengan `REVERB_APP_KEY` di `paruhkita-api/.env`, lalu mulai ulang Vite. Ganti kredensial contoh sebelum deployment.
