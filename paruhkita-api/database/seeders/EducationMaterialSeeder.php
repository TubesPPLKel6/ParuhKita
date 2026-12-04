<?php

namespace Database\Seeders;

use App\Models\EducationMaterial;
use Illuminate\Database\Seeder;

class EducationMaterialSeeder extends Seeder
{
    public function run(): void
    {
        $materials = [
            // 1. Pembuatan CV
            [
                'slug' => 'struktur-cv-ats-friendly-mahasiswa',
                'title' => 'Struktur CV ATS-Friendly untuk Mahasiswa Tanpa Pengalaman',
                'category' => 'pembuatan_cv',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 10,
                'passing_score' => 70,
                'summary' => 'Panduan menyusun urutan bagian CV agar mudah dibaca pemilik usaha maupun sistem seleksi awal.',
                'content' => "Membuat CV pertama sebagai mahasiswa tidak harus menunggu punya pengalaman kerja penuh waktu.\n\n1. Header Kontak Jelas: Cantumkan nama lengkap, nomor WhatsApp aktif, email profesional, dan kota domisili.\n2. Ringkasan Singkat (Bio): Tulis 2-3 kalimat yang menonjolkan kesiapan shift, karakter kerja, dan minat bidang.\n3. Pendidikan & Jadwal Tersedia: Sertakan kampus, jurusan, semester/tahun masuk, dan ketersediaan waktu paruh waktu.\n4. Pengalaman Organisasi & Kepanitiaan: Ubah peran panitia menjadi poin pencapaian yang terukur (misal: mengelola 120 peserta acara).\n5. Keahlian Relevan: Pisahkan soft skill (komunikasi, manajemen waktu) dan hard skill (POS kasir, Canva, Excel, barista dasar).",
                'resource_url' => null,
                'key_takeaways' => [
                    'Gunakan 1 halaman ringkas dengan urutan kronologis terbalik',
                    'Tonjolkan pengalaman organisasi dan proyek kuliah bila belum pernah bekerja',
                    'Pastikan nomor WhatsApp dan email aktif serta profesional',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Anatomi CV ATS-Friendly (1 Halaman)',
                        'duration' => '3 mnt',
                        'body' => "ATS (Applicant Tracking System) maupun pemilik UMKM menyukai CV yang bersih, satu kolom, tanpa grafik berlebihan.\n\nUrutan terbaik untuk mahasiswa:\n• Header (Nama Lengkap, Kota, WhatsApp aktif, Email profesional)\n• Tentang Saya (2-3 kalimat padat tentang kesiapan kerja paruh waktu)\n• Pendidikan (Universitas, Jurusan, Semester/Tahun Masuk)\n• Pengalaman Organisasi / Kepanitiaan / Proyek Kuliah\n• Keahlian (Hard Skill & Soft Skill)",
                    ],
                    [
                        'title' => 'Modul 2: Mengisi Pengalaman Jika Belum Pernah Bekerja',
                        'duration' => '4 mnt',
                        'body' => "Belum pernah bekerja formal bukan penghalang. Merchant paruh waktu melihat kedisiplinan dan kerja tim dari pengalaman kampus.\n\nYang bisa dimasukkan:\n• Panitia acara kampus (bendahara, konsumsi, logistik, humas)\n• Tugas proyek kelompok dengan peran spesifik\n• Pengalaman membantu usaha keluarga atau freelance kecil\n• Ketersediaan jadwal shift yang jelas (misal: Senin-Rabu sore & akhir pekan).",
                    ],
                    [
                        'title' => 'Modul 3: Kesalahan Umum yang Membuat CV Langsung Ditolak',
                        'duration' => '3 mnt',
                        'body' => "Hindari hal berikut agar CV lolos seleksi awal:\n• Menggunakan alamat email tidak profesional (misal: anakgaul99@...)\n• Memasang foto selfie kasual atau berlatar belakang ramai\n• Menulis paragraf terlalu panjang tanpa poin (bullet points)\n• Lupa mencantumkan kota domisili dan kontak WhatsApp yang aktif.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Berapa jumlah halaman ideal untuk CV mahasiswa yang melamar kerja paruh waktu?',
                        'options' => [
                            '1 halaman ringkas dan terstruktur',
                            '3-4 halaman lengkap dengan semua sertifikat SD hingga kuliah',
                            'Minimal 2 halaman agar terlihat berpengalaman',
                            'Bebas, semakin panjang semakin disukai merchant',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'CV 1 halaman memudahkan pemilik usaha atau sistem ATS memindai informasi penting dalam hitungan detik.',
                    ],
                    [
                        'question' => 'Jika mahasiswa belum memiliki pengalaman kerja formal, bagian apa yang paling tepat ditonjolkan di CV?',
                        'options' => [
                            'Daftar hobi dan film favorit secara detail',
                            'Pengalaman organisasi, kepanitiaan, dan proyek kuliah yang relevan',
                            'Riwayat pendidikan dari TK hingga SMA secara lengkap',
                            'Mengosongkan bagian pengalaman sama sekali',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Organisasi, kepanitiaan, dan proyek kuliah membuktikan kemampuan kerja tim, tanggung jawab, dan manajemen waktu.',
                    ],
                    [
                        'question' => 'Informasi kontak apa yang wajib dicantumkan di bagian header CV mahasiswa?',
                        'options' => [
                            'Nama lengkap, nomor WhatsApp aktif, email profesional, dan kota domisili',
                            'NIK KTP, nama orang tua, dan alamat lengkap RT/RW',
                            'Username media sosial pribadi dan tinggi badan',
                            'Nomor rekening bank untuk keperluan transfer gaji',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Header cukup memuat identitas profesional dan kontak aktif agar perekrut mudah menghubungi tanpa membocorkan data sensitif.',
                    ],
                    [
                        'question' => 'Mengapa format satu kolom dengan heading jelas lebih disarankan untuk CV ATS-Friendly?',
                        'options' => [
                            'Agar ukuran file PDF menjadi lebih besar',
                            'Agar mudah dibaca oleh sistem pemindai otomatis (ATS) maupun perekrut secara cepat',
                            'Karena format dua kolom dilarang oleh kampus',
                            'Supaya pelamar tidak perlu menulis bagian keahlian',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Tata letak satu kolom dan heading standar mencegah teks teracak saat dipindai sistem ATS dan nyaman dibaca mata.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Update Profil & Buat CV ATS-Friendly di ParuhKita',
                    'description' => 'Terapkan struktur CV ATS-Friendly langsung pada akun ParuhKita kamu. Lengkapi bio "Tentang Saya", data akademik, keahlian, lalu buat atau perbarui CV utama di halaman Kelola CV.',
                    'action_label' => 'Buka Halaman Kelola CV',
                    'action_route' => '/cv',
                    'secondary_label' => 'Lengkapi Profil Dulu',
                    'secondary_route' => '/profil',
                    'requirements' => [
                        'Data kontak, kampus, jurusan, dan bio singkat "Tentang Saya" (2-3 kalimat) sudah terisi di Profil.',
                        'Minimal 3 keahlian relevan (hard skill & soft skill) telah ditambahkan.',
                        'Minimal 1 CV ATS-Friendly sudah dibuat atau diunggah di menu Kelola CV dan ditetapkan sebagai CV Utama.',
                    ],
                ],
            ],
            [
                'slug' => 'menulis-pencapaian-pengalaman-cv',
                'title' => 'Checklist Menulis Poin Pengalaman yang Menarik di Mata Merchant',
                'category' => 'pembuatan_cv',
                'format' => 'checklist',
                'level' => 'menengah',
                'estimated_minutes' => 8,
                'passing_score' => 70,
                'summary' => 'Rumus sederhana mengubah deskripsi tugas harian menjadi poin pencapaian yang konkret dan meyakinkan.',
                'content' => "Merchant paruh waktu menyukai kandidat yang cekatan dan paham tanggung jawab nyata.\n\nGunakan pola: [Kata Kerja Aktif] + [Tugas Spesifik] + [Hasil/Skala].\n\nContoh kurang kuat: \"Menjaga kasir toko.\"\nContoh lebih kuat: \"Melayani rata-rata 60+ transaksi POS per shift dengan akurasi kas harian 100%.\"\n\nChecklist sebelum mengunduh CV:\n- Tidak ada salah ketik (typo) pada nama kampus dan posisi.\n- Setiap pengalaman punya rentang bulan & tahun.\n- Keterampilan sesuai dengan posisi paruh waktu yang dilamar.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Awali poin deskripsi dengan kata kerja aktif seperti Melayani, Mengelola, Menyusun',
                    'Tambahkan angka atau skala kerja agar kontribusi mudah dibayangkan',
                    'Sesuaikan daftar skill dengan posisi paruh waktu yang dilamar',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Rumus Kata Kerja Aktif + Tugas + Hasil/Skala',
                        'duration' => '3 mnt',
                        'body' => "Bedakan antara sekadar menulis daftar tugas dengan menuliskan dampak kerja.\n\n• Lemah: \"Membantu jualan di bazar.\"\n• Kuat: \"Mengelola transaksi 80+ pembeli per hari di bazar kampus menggunakan QRIS dengan catatan kas nol selisih.\"\n\nGunakan kata kerja aktif: Melayani, Mengelola, Mengoordinasikan, Menyusun, Meningkatkan, Merapikan.",
                    ],
                    [
                        'title' => 'Modul 2: Menyesuaikan Poin CV dengan Posisi Lowongan',
                        'duration' => '3 mnt',
                        'body' => "Setiap jenis usaha mencari kekuatan berbeda:\n• F&B / Kafe: kecepatan layanan, kebersihan, kerja tim saat jam ramai, ketelitian POS.\n• Admin / Sosmed: kerapian data Excel/Spreadsheet, jadwal konten Canva, respons chat ramah.\n• Retail / Event: komunikasi persuasif, stok opname, stamina berdiri/shift.",
                    ],
                    [
                        'title' => 'Modul 3: Audit Akhir (Proofreading) Sebelum Submit',
                        'duration' => '2 mnt',
                        'body' => "Sebelum mengunduh PDF CV:\n1. Baca ulang keras-keras untuk mendeteksi typo.\n2. Cek konsistensi penulisan bulan & tahun (misal: Agu 2025 – Des 2025).\n3. Pastikan nama file PDF profesional, misal: CV_NamaLengkap_Posisi.pdf.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Pola penulisan poin pengalaman yang paling kuat dan terukur pada CV adalah...',
                        'options' => [
                            'Kata sifat + Harapan gaji + Alasan melamar',
                            'Kata Kerja Aktif + Tugas Spesifik + Hasil/Skala',
                            'Paragraf cerita panjang tanpa angka',
                            'Menyebutkan nama posisi saja tanpa deskripsi',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Pola Kata Kerja Aktif + Tugas Spesifik + Hasil/Skala membuat kontribusi kandidat langsung terbayang oleh merchant.',
                    ],
                    [
                        'question' => 'Manakah contoh penulisan poin pengalaman yang paling meyakinkan untuk posisi kasir/crew?',
                        'options' => [
                            'Menjaga kasir toko setiap sore.',
                            'Bekerja dengan rajin dan jujur di toko.',
                            'Melayani 60+ transaksi POS per shift dengan akurasi laporan kas harian 100%.',
                            'Membantu bos saat toko sedang ramai.',
                        ],
                        'correct_index' => 2,
                        'explanation' => 'Poin tersebut diawali kata kerja aktif ("Melayani"), menyebut alat (POS), serta angka konkret (60+ transaksi, 100% akurasi).',
                    ],
                    [
                        'question' => 'Apa tujuan menyesuaikan daftar keahlian (skills) di CV dengan lowongan yang dilamar?',
                        'options' => [
                            'Agar CV terlihat relevan dengan kebutuhan operasional merchant tersebut',
                            'Agar bisa menuliskan keahlian yang sebenarnya tidak dikuasai',
                            'Supaya jumlah halaman CV bertambah banyak',
                            'Tidak ada pengaruhnya terhadap seleksi berkas',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Menyesuaikan skill yang benar-benar dikuasai dengan kebutuhan posisi menunjukkan kesiapan kerja yang tepat sasaran.',
                    ],
                    [
                        'question' => 'Manakah format penamaan file PDF CV yang paling profesional saat diunggah?',
                        'options' => [
                            'cv_final_bgt_revisi3.pdf',
                            'document(1).pdf',
                            'CV_NadiaPutri_CrewKasir.pdf',
                            'ini_cv_saya.pdf',
                        ],
                        'correct_index' => 2,
                        'explanation' => 'Penamaan file yang mencantumkan nama lengkap dan posisi memudahkan perekrut menemukan berkasmu.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Revisi Deskripsi Pengalaman di CV Builder',
                    'description' => 'Buka halaman Kelola CV kamu dan perbarui minimal 2 poin pengalaman organisasi/kerja menggunakan rumus [Kata Kerja Aktif] + [Tugas Spesifik] + [Hasil/Skala].',
                    'action_label' => 'Perbarui CV Sekarang',
                    'action_route' => '/cv',
                    'requirements' => [
                        'Minimal 2 poin pengalaman menggunakan kata kerja aktif di awal kalimat.',
                        'Setiap poin pengalaman mencantumkan rentang bulan & tahun yang jelas.',
                        'Tidak ada salah ketik (typo) pada nama kampus, posisi, maupun deskripsi.',
                    ],
                ],
            ],

            // 2. Pengembangan Portofolio
            [
                'slug' => 'menyusun-portofolio-mahasiswa-it-dan-non-it',
                'title' => 'Menyusun Showcase Portofolio untuk Mahasiswa IT maupun Non-IT',
                'category' => 'pengembangan_portofolio',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 10,
                'passing_score' => 70,
                'summary' => 'Cara memilih 3-5 karya terbaik dari tugas kuliah, kepanitiaan, atau proyek mandiri agar portofolio bernilai jual.',
                'content' => "Portofolio bukan hanya milik desainer atau programmer. Mahasiswa jurusan apa pun bisa membuat portofolio karya!\n\n- Bidang Desain/Konten: Poster acara kampus, feed Instagram organisasi, foto produk UMKM.\n- Bidang IT/Admin: Dashboard spreadsheet kas keuangan, website tugas akhir, skrip otomasi.\n- Bidang F&B/Event: Dokumentasi penyelenggaraan bazar, laporan penjualan tenant, SOP pelayanan.\n\nUntuk setiap karya, sertakan 3 hal: (1) Tujuan proyek, (2) Peran dan alat yang digunakan, (3) Dampak atau hasil akhirnya.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Pilih 3-5 karya terbaik daripada menumpuk banyak karya yang kurang rapi',
                    'Jelaskan peran spesifik kamu di proyek tim secara jujur',
                    'Lampirkan tautan publik (Google Drive, Figma, GitHub, atau dokumentasi foto)',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Portofolio untuk Semua Jurusan (IT & Non-IT)',
                        'duration' => '3 mnt',
                        'body' => "Portofolio adalah bukti nyata hasil kerjamu. Tidak harus proyek komersial besar:\n• Desain & Sosmed: konten Reels/feed organisasi, poster acara, katalog produk.\n• Administrasi & Keuangan: template pencatatan kas Excel, notulensi rapat terstruktur.\n• IT & Data: web sederhana, aplikasi tugas kuliah, analisis data spreadsheet.\n• Event & Operasional: rundown bazar, dokumentasi booth, laporan evaluasi acara.",
                    ],
                    [
                        'title' => 'Modul 2: Struktur 3 Bagian Setiap Kartu Karya',
                        'duration' => '4 mnt',
                        'body' => "Agar perekrut langsung paham nilai karyamu dalam 30 detik, tulis deskripsi dengan 3 elemen:\n1. Konteks & Tujuan: Masalah apa yang ingin diselesaikan?\n2. Peran & Alat: Apa kontribusi spesifikmu (misal: Canva, Excel, Laravel, Fotografi)?\n3. Hasil / Dampak: Apa hasilnya (misal: jangkauan naik 2x, 150 peserta hadir, laporan selesai tepat waktu)?",
                    ],
                    [
                        'title' => 'Modul 3: Kurasi Kualitas vs Kuantitas',
                        'duration' => '3 mnt',
                        'body' => "Tampilkan 3 hingga 5 karya terbaik yang paling relevan dengan target pekerjaan paruh waktu. Lebih baik 3 karya yang rapi dan jelas perannya daripada 15 karya tanpa penjelasan.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Berapa jumlah karya terbaik yang ideal ditampilkan pada portofolio mahasiswa?',
                        'options' => [
                            '3 hingga 5 karya terbaik yang paling relevan dan rapi',
                            'Minimal 25 karya termasuk tugas yang belum selesai',
                            'Hanya 1 karya saja tanpa deskripsi',
                            'Semua file mentah di laptop tanpa dikurasi',
                        ],
                        'correct_index' => 0,
                        'explanation' => '3-5 karya terkurasi menunjukkan kualitas terbaik tanpa membuat perekrut kewalahan.',
                    ],
                    [
                        'question' => 'Tiga elemen penting yang sebaiknya dijelaskan pada setiap karya portofolio adalah...',
                        'options' => [
                            'Harga laptop, nama dosen, dan nilai mata kuliah',
                            'Tujuan proyek, peran & alat yang digunakan, serta hasil/dampaknya',
                            'Tanggal lahir, alamat kampus, dan daftar teman kelompok',
                            'Judul karya saja tanpa penjelasan tambahan',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Menjelaskan tujuan, peran/alat, dan hasil membantu perekrut menilai kompetensi nyatamu.',
                    ],
                    [
                        'question' => 'Manakah contoh karya portofolio yang tepat untuk mahasiswa Non-IT yang melamar posisi Admin/Event?',
                        'options' => [
                            'Screenshot chat grup kelas',
                            'Template laporan kas Excel, rundown bazar kampus, atau katalog produk UMKM',
                            'Daftar nilai rapor SMA',
                            'Foto selfie di depan kampus',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Karya operasional seperti laporan kas, rundown acara, atau katalog produk adalah bukti konkret kemampuan Non-IT.',
                    ],
                    [
                        'question' => 'Jika sebuah karya dikerjakan secara berkelompok, hal apa yang wajib ditulis di deskripsi portofolio?',
                        'options' => [
                            'Mengklaim seluruh pekerjaan dikerjakan sendirian',
                            'Menjelaskan secara jujur peran dan bagian spesifik yang kamu kerjakan',
                            'Tidak perlu menyebutkan kontribusi siapa pun',
                            'Menghapus karya tersebut karena bukan kerja individu',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Kejujuran mengenai peran spesifik dalam tim menunjukkan integritas sekaligus keahlian nyatamu.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Unggah 1 Karya Showcase di Menu Portofolio',
                    'description' => 'Pilih satu karya terbaik dari tugas kuliah, organisasi, atau proyek mandirimu, lalu tambahkan ke halaman Portofolio ParuhKita dengan format Tujuan, Peran/Alat, dan Hasil.',
                    'action_label' => 'Buka Halaman Portofolio',
                    'action_route' => '/portofolio',
                    'requirements' => [
                        'Tambahkan minimal 1 karya baru dengan judul yang spesifik.',
                        'Deskripsi memuat tujuan proyek, peran/alat yang dipakai, dan hasil akhirnya.',
                        'Sertakan tautan publik (Google Drive, Figma, GitHub, atau dokumen) yang bisa dibuka.',
                    ],
                ],
            ],
            [
                'slug' => 'checklist-audit-portofolio-sebelum-melamar',
                'title' => 'Checklist Audit Portofolio Sebelum Mengirim Lamaran Kerja',
                'category' => 'pengembangan_portofolio',
                'format' => 'checklist',
                'level' => 'menengah',
                'estimated_minutes' => 7,
                'passing_score' => 70,
                'summary' => 'Pastikan seluruh tautan karya dapat diakses publik, ringkas, dan relevan dengan bidang usaha yang dilamar.',
                'content' => "Banyak pelamar gagal di tahap seleksi berkas karena tautan portofolio terkunci (meminta akses Google Drive) atau tidak memiliki konteks.\n\nPeriksa hal berikut sebelum melamar:\n1. Uji seluruh link di jendela Incognito browser.\n2. Beri judul karya yang langsung menjelaskan jenis pekerjaannya.\n3. Pastikan visual atau deskripsi mudah dipahami dalam waktu kurang dari 30 detik.\n4. Perbarui daftar karya secara berkala di halaman Portofolio ParuhKita agar selalu mutakhir.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Selalu uji link portofolio menggunakan mode Incognito',
                    'Tulis deskripsi singkat yang fokus pada masalah dan solusi',
                    'Sinkronkan karya terbaru di profil agar otomatis masuk ke daftar portofolio',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Uji Aksesibilitas Link (Mode Incognito)',
                        'duration' => '2 mnt',
                        'body' => "Kesalahan paling fatal pada portofolio digital adalah tautan Google Drive/Notion/Figma yang masih berstatus 'Restricted / Terbatas'.\n\nSolusi: Ubah pengaturan berbagi menjadi 'Anyone with the link can view', lalu buka link tersebut di jendela Incognito/Private Browser untuk memastikan perekrut bisa membukanya tanpa login.",
                    ],
                    [
                        'title' => 'Modul 2: Tes Pemahaman 30 Detik',
                        'duration' => '3 mnt',
                        'body' => "Perekrut sering meninjau puluhan pelamar dalam waktu singkat. Pastikan setiap item portofolio punya:\n• Judul deskriptif (contoh: 'Desain Feed Instagram Bazar Kampus' bukan 'Tugas 1').\n• Ringkasan singkat 2-3 kalimat.\n• Thumbnail atau tautan langsung ke hasil akhir.",
                    ],
                    [
                        'title' => 'Modul 3: Pembaruan Berkala',
                        'duration' => '2 mnt',
                        'body' => "Arsipkan karya lama yang sudah tidak mencerminkan kualitasmu saat ini, dan tambahkan proyek terbaru setiap selesai semester atau kepanitiaan.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Cara paling efektif untuk memastikan link Google Drive portofolio tidak terkunci bagi perekrut adalah...',
                        'options' => [
                            'Menguji tautan tersebut di jendela Incognito / Private Browser',
                            'Menanyakan langsung ke perekrut setelah ditolak',
                            'Mengirimkan password akun Google pribadi ke perekrut',
                            'Membukanya sendiri saat sudah login akun Google pribadi',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Mode Incognito mensimulasikan sudut pandang perekrut yang tidak login ke akunmu.',
                    ],
                    [
                        'question' => 'Pengaturan izin (permission) Google Drive yang tepat untuk tautan portofolio adalah...',
                        'options' => [
                            'Restricted (Hanya saya)',
                            'Anyone with the link – Viewer (Siapa saja yang memiliki link dapat melihat)',
                            'Anyone with the link – Editor (Siapa saja boleh menghapus)',
                            'Tidak perlu dibagikan sama sekali',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Akses Viewer memungkinkan perekrut melihat karya tanpa risiko file terubah atau terhapus.',
                    ],
                    [
                        'question' => 'Manakah judul karya portofolio yang paling mudah dipahami dalam waktu kurang dari 30 detik?',
                        'options' => [
                            'Project_Final_V2',
                            'Tugas Semester 4',
                            'Desain Katalog Produk & Konten Instagram UMKM Kopi Lokal',
                            'Karya Saya',
                        ],
                        'correct_index' => 2,
                        'explanation' => 'Judul yang spesifik langsung menjelaskan jenis karya dan konteks bidang usahanya.',
                    ],
                    [
                        'question' => 'Mengapa daftar portofolio perlu diaudit secara berkala?',
                        'options' => [
                            'Agar tautan yang rusak/kedaluwarsa dapat diperbaiki dan karya terbaru selalu tampil',
                            'Agar jumlah karya selalu berkurang menjadi nol',
                            'Karena portofolio hanya berlaku satu minggu',
                            'Supaya akun ParuhKita tidak terhapus',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Audit berkala mencegah link mati (broken link) dan menjaga portofolio tetap mencerminkan kemampuan terkini.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Audit Semua Tautan di Halaman Portofolio',
                    'description' => 'Buka halaman Portofolio ParuhKita, uji setiap tautan karyamu menggunakan mode Incognito, dan rapikan judul yang masih terlalu umum.',
                    'action_label' => 'Audit Portofolio Sekarang',
                    'action_route' => '/portofolio',
                    'requirements' => [
                        'Seluruh tautan portofolio sudah diuji dan dapat diakses publik tanpa meminta izin akses.',
                        'Setiap karya memiliki judul yang langsung menggambarkan hasil kerjanya.',
                        'Karya yang paling relevan dengan target kerja paruh waktu sudah diperbarui.',
                    ],
                ],
            ],

            // 3. Wawancara Kerja
            [
                'slug' => '10-pertanyaan-wawancara-part-time-mahasiswa',
                'title' => '10 Pertanyaan Wawancara Kerja Paruh Waktu & Cara Menjawabnya',
                'category' => 'wawancara',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 12,
                'passing_score' => 70,
                'summary' => 'Daftar pertanyaan paling sering ditanyakan pemilik usaha saat wawancara mahasiswa beserta strategi jawaban jujur.',
                'content' => "Wawancara kerja paruh waktu berfokus pada keandalan jadwal, sikap kerja, dan kemauan belajar cepat.\n\nPertanyaan utama yang wajib disiapkan:\n1. \"Bagaimana kamu membagi waktu antara kuliah dan jadwal shift?\"\n   -> Tunjukkan jadwal kuliahmu dengan jelas dan hari/jam kosong yang konsisten.\n2. \"Kenapa tertarik bekerja paruh waktu di tempat kami?\"\n   -> Sebutkan hal spesifik tentang produk/layanan usaha mereka.\n3. \"Bagaimana sikapmu saat suasana toko sedang sangat ramai atau ada pelanggan komplain?\"\n   -> Tekankan ketenangan, mendengarkan pelanggan, dan koordinasi cepat dengan tim.\n4. \"Apakah bersedia bekerja di akhir pekan atau masa libur semester?\"\n   -> Jawab realistis sesuai komitmen yang sanggup kamu tepati.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Bawa jadwal kuliah mingguan agar mudah mendiskusikan pembagian shift',
                    'Pelajari profil merchant dan jenis usahanya sebelum wawancara',
                    'Siapkan 1-2 pertanyaan balik tentang alur kerja dan masa orientasi',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Pertanyaan Seputar Jadwal Kuliah & Komitmen Shift',
                        'duration' => '4 mnt',
                        'body' => "Kekhawatiran terbesar merchant saat merekrut mahasiswa adalah bentrok jadwal kuliah atau mendadak izin saat ujian.\n\nStrategi menjawab:\n• Bawa catatan jadwal kuliah mingguan (KRS).\n• Sebutkan hari dan jam kosong yang pasti bisa diisi.\n• Jelaskan cara kamu berkomunikasi jauh-jauh hari bila ada jadwal UTS/UAS.",
                    ],
                    [
                        'title' => 'Modul 2: Pertanyaan Motivasi, Situasi Ramai, & Kerja Tim',
                        'duration' => '4 mnt',
                        'body' => "Tunjukkan bahwa kamu sudah riset singkat tentang usaha mereka.\n• Hindari jawaban generik: \"Karena butuh uang saja.\"\n• Lebih kuat: \"Saya sering melihat layanan [Nama Usaha] yang rapi dan ramai; saya ingin belajar operasional langsung sambil membiayai kebutuhan kuliah secara mandiri.\"",
                    ],
                    [
                        'title' => 'Modul 3: Pertanyaan Balik yang Membuatmu Terlihat Profesional',
                        'duration' => '4 mnt',
                        'body' => "Di akhir wawancara, selalu siapkan 1-2 pertanyaan cerdas:\n• \"Bagaimana alur masa orientasi/training di minggu pertama untuk crew baru?\"\n• \"Bagaimana koordinasi jadwal shift mingguan biasanya dilakukan di tim ini?\"",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Hal apa yang paling tepat disiapkan mahasiswa sebelum menjawab pertanyaan soal pembagian waktu kuliah dan shift?',
                        'options' => [
                            'Berjanji bisa masuk setiap hari meski jadwal kuliah bentrok',
                            'Membawa jadwal kuliah mingguan dan menyebutkan slot waktu kosong yang realistis',
                            'Menjawab akan bolos kuliah setiap kali diminta shift',
                            'Meminta merchant menyesuaikan semua jam buka toko dengan jadwal kuliah',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Kejujuran dan kejelasan jadwal kuliah menunjukkan komitmen yang realistis dan dapat dipercaya merchant.',
                    ],
                    [
                        'question' => 'Saat ditanya "Kenapa tertarik bekerja paruh waktu di tempat kami?", jawaban yang paling meyakinkan adalah...',
                        'options' => [
                            'Karena dekat kosan dan sedang bosan saja',
                            'Menyebutkan hal spesifik tentang usaha/produk mereka serta nilai yang ingin kamu kontribusikan',
                            'Karena semua tempat lain menolak lamaran saya',
                            'Tidak tahu, saya hanya asal melamar',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Menyebutkan detail spesifik membuktikan kamu benar-benar tertarik dan mempersiapkan diri.',
                    ],
                    [
                        'question' => 'Sikap terbaik yang perlu ditonjolkan ketika ditanya cara menghadapi jam operasional yang sangat ramai adalah...',
                        'options' => [
                            'Panik dan memilih istirahat sebentar',
                            'Tetap tenang, memprioritaskan antrean, dan berkoordinasi cepat dengan rekan shift',
                            'Menyalahkan pelanggan karena datang bersamaan',
                            'Bekerja sendiri tanpa berkomunikasi dengan tim',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Ketenangan, prioritas, dan koordinasi tim adalah kunci utama operasional kerja paruh waktu.',
                    ],
                    [
                        'question' => 'Manakah contoh pertanyaan balik yang tepat diajukan kandidat di akhir wawancara?',
                        'options' => [
                            'Kapan saya boleh mulai ambil cuti panjang?',
                            'Bagaimana alur training minggu pertama dan sistem pembagian jadwal shift di sini?',
                            'Apakah boleh main HP selama shift berlangsung?',
                            'Tidak ada pertanyaan sama sekali karena ingin cepat pulang',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Menanyakan alur training dan koordinasi shift menunjukkan antusiasme serta kesiapan beradaptasi.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Sinkronkan Jadwal Ketersediaan Shift di Profil',
                    'description' => 'Sebelum menghadapi wawancara, pastikan jadwal ketersediaan shift mingguanmu sudah tercatat rapi di Profil ParuhKita agar selaras dengan jadwal kuliahmu.',
                    'action_label' => 'Atur Jadwal di Profil',
                    'action_route' => '/profil',
                    'requirements' => [
                        'Perbarui ketersediaan hari/jam shift di halaman Profil Mahasiswa.',
                        'Tuliskan draf jawaban singkat untuk pertanyaan pembagian waktu kuliah & shift di kotak catatan tugas.',
                    ],
                ],
            ],
            [
                'slug' => 'simulasi-metode-star-wawancara',
                'title' => 'Panduan Latihan Metode STAR untuk Menjawab Pertanyaan Pengalaman',
                'category' => 'wawancara',
                'format' => 'video',
                'level' => 'menengah',
                'estimated_minutes' => 9,
                'passing_score' => 70,
                'summary' => 'Gunakan kerangka Situation, Task, Action, Result agar jawaban wawancara terstruktur dan tidak bertele-tele.',
                'content' => "Saat pewawancara bertanya \"Ceritakan pengalaman saat kamu menghadapi situasi sulit di tim\", gunakan kerangka STAR:\n\n- Situation (Situasi): Jelaskan konteks singkatnya (misal: panitia bazar kampus saat hujan deras).\n- Task (Tugas): Apa tanggung jawabmu saat itu (mengatur relokasi 15 tenant dalam 20 menit).\n- Action (Aksi): Langkah nyata yang kamu ambil (berkoordinasi dengan divisi logistik dan memandu tenant satu per satu).\n- Result (Hasil): Dampak positifnya (acara tetap berjalan tepat waktu dan tenant merasa terbantu).\n\nLatih jawaban maksimal 1,5 - 2 menit per pertanyaan.",
                'resource_url' => 'https://www.youtube.com/results?search_query=metode+star+wawancara+kerja+mahasiswa',
                'key_takeaways' => [
                    'Situation dan Task cukup 20% durasi, fokuskan 60% pada Action',
                    'Akhiri cerita dengan Result yang jelas dan pelajaran yang dipetik',
                    'Latih pengucapan di depan cermin atau bersama teman sebelum hari-H',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Memahami 4 Komponen STAR',
                        'duration' => '3 mnt',
                        'body' => "STAR adalah singkatan dari:\n• S — Situation: Konteks singkat kejadian.\n• T — Task: Peran atau target yang menjadi tanggung jawabmu.\n• A — Action: Langkah konkret yang KAMU lakukan (gunakan kata 'Saya', bukan hanya 'Kami').\n• R — Result: Hasil terukur atau pelajaran positif di akhir kejadian.",
                    ],
                    [
                        'title' => 'Modul 2: Proporsi Waktu Ideal (Aturan 20-60-20)',
                        'duration' => '3 mnt',
                        'body' => "Banyak kandidat terjebak bercerita terlalu panjang di bagian Situation sehingga kehabisan waktu saat menjelaskan Action.\n\nGunakan proporsi:\n• 20% Situation & Task (cukup 2-3 kalimat pembuka)\n• 60% Action (inti penilaian pewawancara)\n• 20% Result (dampak konkret & pembelajaran).",
                    ],
                    [
                        'title' => 'Modul 3: Contoh Jawaban STAR untuk Mahasiswa',
                        'duration' => '3 mnt',
                        'body' => "Contoh pertanyaan: \"Ceritakan saat kamu harus bekerja di bawah tekanan waktu.\"\n• S: Saat menjadi panitia konsumsi seminar 200 peserta, vendor snack terlambat 30 menit.\n• T: Saya bertanggung jawab memastikan peserta tetap mendapat konsumsi saat jeda sesi.\n• A: Saya menghubungi vendor untuk estimasi pasti, meminta bantuan 3 panitia menyiapkan air mineral terlebih dahulu, dan mengatur jalur distribusi dua sisi agar tidak menumpuk.\n• R: Seluruh 200 peserta terlayani dalam 10 menit begitu snack tiba tanpa menunda sesi berikutnya.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Apa kepanjangan dari metode STAR dalam wawancara kerja?',
                        'options' => [
                            'Skill, Talent, Attitude, Readiness',
                            'Situation, Task, Action, Result',
                            'Start, Target, Apply, Review',
                            'Story, Time, Answer, Response',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'STAR berarti Situation, Task, Action, Result untuk menyusun jawaban berbasis pengalaman secara runtut.',
                    ],
                    [
                        'question' => 'Bagian manakah dari metode STAR yang sebaiknya mendapatkan porsi cerita paling besar (~60%)?',
                        'options' => [
                            'Situation (latar belakang panjang)',
                            'Action (langkah konkret yang kamu lakukan)',
                            'Nama seluruh anggota tim',
                            'Keluhan terhadap kondisi saat itu',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Pewawancara ingin melihat cara berpikir dan tindakan nyata (Action) yang kamu ambil dalam menyelesaikan masalah.',
                    ],
                    [
                        'question' => 'Berapa durasi ideal untuk satu jawaban wawancara menggunakan kerangka STAR?',
                        'options' => [
                            '10 detik saja',
                            '1,5 hingga 2 menit agar jelas namun tidak bertele-tele',
                            '8 hingga 10 menit per pertanyaan',
                            'Selama mungkin hingga pewawancara memotong',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Durasi 1,5-2 menit cukup untuk menyampaikan konteks, aksi, dan hasil secara padat dan menarik.',
                    ],
                    [
                        'question' => 'Mengapa pada tahap Action disarankan lebih sering menggunakan kata "Saya" dibanding hanya "Kami"?',
                        'options' => [
                            'Untuk merendahkan anggota tim lain',
                            'Agar pewawancara tahu kontribusi spesifik yang benar-benar kamu kerjakan',
                            'Karena kerja tim tidak disukai perusahaan',
                            'Agar cerita terdengar lebih panjang',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Pewawancara merekrut dirimu secara individu, sehingga perlu tahu peran spesifikmu di dalam tim.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Tulis 1 Cerita Pengalaman Format STAR',
                    'description' => 'Susun 1 contoh jawaban pengalamanmu (organisasi, proyek kuliah, atau kerja sebelumnya) dengan format S-T-A-R pada kolom pengumpulan tugas di bawah, lalu latih secara lisan selama 1-2 menit.',
                    'action_label' => 'Cari Lowongan untuk Dilamar',
                    'action_route' => '/lowongan',
                    'requirements' => [
                        'Memuat 4 bagian lengkap: Situation, Task, Action, dan Result.',
                        'Bagian Action menjelaskan langkah spesifik yang kamu lakukan sendiri.',
                        'Bagian Result mencantumkan hasil nyata atau pelajaran yang didapat.',
                    ],
                ],
            ],

            // 4. Komunikasi Profesional
            [
                'slug' => 'etika-chat-whatsapp-dan-email-ke-merchant',
                'title' => 'Etika Chat WhatsApp & Email Profesional ke HRD / Pemilik Usaha',
                'category' => 'komunikasi_profesional',
                'format' => 'checklist',
                'level' => 'pemula',
                'estimated_minutes' => 7,
                'passing_score' => 70,
                'summary' => 'Template dan aturan sopan santun menghubungi perekrut saat konfirmasi wawancara, izin jadwal, atau follow-up lamaran.',
                'content' => "Kesan pertama sering terbentuk dari pesan WhatsApp pertama kamu.\n\nAturan dasar:\n1. Kirim pesan di jam kerja (08.00 - 17.00 WIB), hindari larut malam.\n2. Awali dengan salam, perkenalan nama lengkap, dan posisi yang dilamar.\n3. Sampaikan maksud pesan dalam 1 paragraf ringkas (jangan memecah chat menjadi 6 pesan pendek seperti \"Halo\", \"Kak\", \"Permisi\").\n4. Hindari singkatan informal berlebihan (yg, dgn, bgt, sy) dan ucapkan terima kasih di akhir pesan.\n\nContoh:\n\"Selamat pagi Bapak/Ibu, perkenalkan saya Nadia Putri, pelamar posisi Crew Kasir di ParuhKita. Saya ingin mengonfirmasi kehadiran wawancara pada Kamis, 10 Desember pukul 14.00 WIB. Terima kasih atas kesempatannya.\"",
                'resource_url' => null,
                'key_takeaways' => [
                    'Tulis pesan utuh dalam satu gelembung chat yang sopan dan jelas',
                    'Perhatikan jam kirim pesan agar menghormati waktu operasional usaha',
                    'Konfirmasi cepat bila ada kendala jadwal atau perubahan kehadiran',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Struktur 4 Bagian Pesan Profesional',
                        'duration' => '2 mnt',
                        'body' => "Setiap pesan ke perekrut atau pemilik usaha cukup memuat 4 bagian dalam satu bubble chat:\n1. Salam & Sapaan sopan (Selamat pagi/siang Bapak/Ibu)\n2. Identitas (Nama lengkap + posisi yang dilamar)\n3. Maksud utama (Konfirmasi hadir / follow-up / izin jadwal)\n4. Penutup & Terima kasih.",
                    ],
                    [
                        'title' => 'Modul 2: Jam Kirim & Bahasa yang Tepat',
                        'duration' => '3 mnt',
                        'body' => "• Kirim pada jam kerja (08.00–17.00 WIB) kecuali ada instruksi khusus.\n• Hindari singkatan tidak baku (yg, bgt, sy, gk, p).\n• Hindari spam chat 'P' atau memecah 1 kalimat menjadi 5 bubble terpisah.",
                    ],
                    [
                        'title' => 'Modul 3: Template Follow-Up & Izin Reschedule',
                        'duration' => '2 mnt',
                        'body' => "Jika mendadak bentrok jadwal kuliah, segera kabari minimal H-1 dengan sopan dan ajukan opsi waktu pengganti agar merchant tetap menghargai profesionalitasmu.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Bagaimana cara terbaik mengirimkan pesan pembuka via WhatsApp kepada pemilik usaha / HRD?',
                        'options' => [
                            'Mengirim "P" terlebih dahulu lalu menunggu dibalas',
                            'Memecah menjadi 5 chat terpisah: Halo, Kak, Permisi, Saya pelamar, Mau tanya',
                            'Menulis salam, identitas, posisi, maksud pesan, dan terima kasih dalam satu pesan utuh',
                            'Langsung mengirim stiker lucu agar akrab',
                        ],
                        'correct_index' => 2,
                        'explanation' => 'Satu pesan utuh yang sopan menghargai waktu perekrut dan langsung jelas konteksnya.',
                    ],
                    [
                        'question' => 'Rentang waktu terbaik untuk menghubungi HRD atau pemilik usaha terkait lamaran adalah...',
                        'options' => [
                            'Pukul 23.00 WIB agar terbaca pagi hari',
                            'Jam kerja operasional (sekitar 08.00 – 17.00 WIB)',
                            'Tengah malam saat jalanan sepi',
                            'Kapan saja tanpa memperhatikan waktu',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Menghubungi di jam kerja menunjukkan etika dan rasa hormat terhadap waktu istirahat perekrut.',
                    ],
                    [
                        'question' => 'Jika kamu berhalangan hadir wawancara karena jadwal ujian mendadak, langkah paling profesional adalah...',
                        'options' => [
                            'Tidak hadir tanpa memberi kabar (ghosting)',
                            'Menghubungi secepat mungkin dengan sopan, meminta maaf, dan menawarkan opsi jadwal pengganti',
                            'Memblokir nomor perekrut',
                            'Baru mengabari 3 hari setelah jadwal wawancara lewat',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Komunikasi proaktif dan sopan menjaga reputasimu tetap baik di mata merchant.',
                    ],
                    [
                        'question' => 'Hal apa yang sebaiknya dihindari dalam chat profesional ke perekrut?',
                        'options' => [
                            'Menyebutkan nama lengkap dan posisi yang dilamar',
                            'Mengucapkan terima kasih di akhir pesan',
                            'Menggunakan singkatan informal berlebihan seperti "yg", "bgt", "gk", atau "sy"',
                            'Menuliskan tanggal dan jam wawancara yang dikonfirmasi',
                        ],
                        'correct_index' => 2,
                        'explanation' => 'Bahasa Indonesia yang rapi tanpa singkatan gaul mencerminkan keseriusan dan profesionalitas.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Susun Template Pesan Konfirmasi Wawancara',
                    'description' => 'Tuliskan 1 contoh pesan konfirmasi kehadiran wawancara menggunakan struktur 4 bagian (Salam, Identitas, Maksud, Penutup) di kotak catatan tugas di bawah.',
                    'action_label' => 'Buka Menu Pesan ParuhKita',
                    'action_route' => '/pesan',
                    'requirements' => [
                        'Pesan ditulis dalam 1 paragraf utuh tanpa singkatan informal.',
                        'Mencantumkan nama lengkap, posisi yang dilamar, dan waktu wawancara.',
                        'Diakhiri dengan ucapan terima kasih yang sopan.',
                    ],
                ],
            ],
            [
                'slug' => 'komunikasi-tim-dan-pelayanan-pelanggan',
                'title' => 'Komunikasi Efektif di Tempat Kerja & Menghadapi Pelanggan',
                'category' => 'komunikasi_profesional',
                'format' => 'artikel',
                'level' => 'menengah',
                'estimated_minutes' => 9,
                'passing_score' => 70,
                'summary' => 'Teknik komunikasi asertif dengan rekan shift, supervisor, serta cara menangani keluhan pelanggan dengan tenang.',
                'content' => "Bekerja paruh waktu menuntut koordinasi cepat antar shift.\n\n1. Handover Shift yang Jelas: Catat stok yang menipis, pesanan tertunda, atau kendala alat sebelum berganti shift.\n2. Berani Bertanya di Awal: Lebih baik memastikan SOP kepada supervisor daripada menebak dan menimbulkan kesalahan.\n3. Rumus 3L untuk Keluhan Pelanggan:\n   - Listen (Dengarkan tanpa memotong),\n   - Lower tension (Minta maaf dengan empati atas ketidaknyamanan),\n   - Lead to solution (Tawarkan solusi sesuai wewenang atau panggil penanggung jawab).",
                'resource_url' => null,
                'key_takeaways' => [
                    'Biasakan serah terima informasi penting setiap pergantian shift',
                    'Sampaikan kendala secara proaktif disertai usulan solusi',
                    'Gunakan nada suara ramah dan tenang saat menghadapi pelanggan komplain',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Handover Shift yang Rapi',
                        'duration' => '3 mnt',
                        'body' => "Saat berganti shift, luangkan 3 menit untuk menyampaikan 3 hal kepada rekan berikutnya:\n• Pesanan atau tugas yang masih berjalan\n• Stok bahan/barang yang menipis\n• Kendala alat atau catatan khusus dari pelanggan.",
                    ],
                    [
                        'title' => 'Modul 2: Bertanya SOP & Melapor Kendala Secara Proaktif',
                        'duration' => '3 mnt',
                        'body' => "Jika ragu dengan SOP atau terjadi kesalahan kecil, laporkan lebih awal daripada menutup-nutupinya. Sertakan fakta singkat dan usulan solusi agar supervisor mudah mengambil keputusan.",
                    ],
                    [
                        'title' => 'Modul 3: Rumus 3L Menghadapi Keluhan Pelanggan',
                        'duration' => '3 mnt',
                        'body' => "Saat pelanggan kecewa:\n1. Listen: Dengarkan sampai selesai tanpa memotong atau membela diri.\n2. Lower tension: Akui ketidaknyamanan dengan empati (\"Mohon maaf atas ketidaknyamanannya, Kak.\").\n3. Lead to solution: Berikan solusi sesuai wewenang atau eskalasi cepat ke supervisor.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Apa hal penting yang wajib disampaikan saat melakukan handover (pergantian shift) kepada rekan kerja?',
                        'options' => [
                            'Langsung pulang begitu jam shift habis tanpa bicara',
                            'Pesanan tertunda, stok menipis, dan kendala operasional selama shift',
                            'Gosip tentang pelanggan yang datang tadi',
                            'Jadwal mata kuliah minggu depan',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Handover yang jelas mencegah miskomunikasi dan menjaga kelancaran layanan antar shift.',
                    ],
                    [
                        'question' => 'Dalam rumus 3L menghadapi keluhan pelanggan, huruf "L" pertama (Listen) berarti...',
                        'options' => [
                            'Langsung memotong pembicaraan pelanggan untuk membela diri',
                            'Mendengarkan keluhan pelanggan dengan tenang tanpa memotong',
                            'Meninggalkan meja kasir saat pelanggan marah',
                            'Meminta pelanggan menulis surat resmi',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Mendengarkan tanpa memotong membantu meredakan emosi pelanggan dan memahami inti masalahnya.',
                    ],
                    [
                        'question' => 'Jika kamu belum yakin dengan suatu SOP di hari-hari awal kerja, sikap terbaik adalah...',
                        'options' => [
                            'Menebak sendiri meski berisiko salah',
                            'Bertanya langsung dan mencatat arahan supervisor sebelum bertindak',
                            'Menunda pekerjaan sampai shift selesai',
                            'Menyuruh rekan lain yang selalu mengerjakannya',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Bertanya di awal dan mencatat SOP mencegah kesalahan operasional yang merugikan tim.',
                    ],
                    [
                        'question' => 'Langkah "Lead to solution" saat pelanggan komplain di luar wewenangmu adalah...',
                        'options' => [
                            'Memarahi pelanggan balik',
                            'Mengabaikan pelanggan hingga pergi sendiri',
                            'Menjelaskan solusi sesuai SOP atau segera memanggil supervisor/penanggung jawab',
                            'Menjanjikan kompensasi di luar aturan tanpa izin',
                        ],
                        'correct_index' => 2,
                        'explanation' => 'Eskalasi cepat ke supervisor sesuai SOP menjaga kepuasan pelanggan tanpa melanggar aturan usaha.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Simulasi Respons 3L & Diskusi di Komunitas',
                    'description' => 'Tuliskan contoh respons 3L (Listen, Lower tension, Lead to solution) untuk kasus pelanggan yang menerima pesanan salah, atau diskusikan pengalaman kerjamu di Komunitas Mahasiswa.',
                    'action_label' => 'Buka Komunitas Mahasiswa',
                    'action_route' => '/komunitas',
                    'requirements' => [
                        'Menuliskan kalimat respons 3L yang sopan dan berorientasi solusi.',
                        'Menunjukkan sikap empati tanpa menyalahkan pelanggan.',
                    ],
                ],
            ],

            // 5. Hak Pekerja
            [
                'slug' => 'mengenal-hak-upah-jam-kerja-pekerja-paruh-waktu',
                'title' => 'Mengenal Hak Upah, Jam Kerja & Perjanjian Kerja Paruh Waktu',
                'category' => 'hak_pekerja',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 10,
                'passing_score' => 70,
                'summary' => 'Pahami hak dasar pekerja paruh waktu di Indonesia: kejelasan upah per jam/shift, batas jam kerja, waktu istirahat, dan transparansi perjanjian.',
                'content' => "Meskipun berstatus mahasiswa pekerja paruh waktu, kamu tetap memiliki hak ketenagakerjaan yang patut dihormati.\n\nHal penting yang wajib disepakati secara tertulis sebelum hari pertama kerja:\n1. Besaran & Jadwal Pembayaran Upah: Pastikan jelas apakah dihitung per jam, per shift, atau bulanan, serta tanggal pembayarannya.\n2. Durasi Shift & Waktu Istirahat: Sepakati jam masuk, jam pulang, dan hak waktu istirahat/ibadah.\n3. Ketentuan Lembur & Tukar Shift: Pahami bagaimana kompensasi jika diminta bekerja melebihi jam shift dan prosedur izin saat ujian kampus.\n4. Lingkungan Kerja Aman: Pekerja berhak atas lingkungan kerja yang bebas pelecehan, intimidasi, dan penahanan ijazah/dokumen pribadi secara tidak sah.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Minta rincian tertulis mengenai upah, jam shift, dan tanggal gajian sebelum mulai bekerja',
                    'Pahami batas jam kerja agar tidak mengganggu kesehatan dan jadwal akademik',
                    'Jangan pernah menyerahkan dokumen asli (KTP/KTM/Ijazah) untuk ditahan tanpa dasar hukum',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: Transparansi Upah & Perjanjian Kerja Tertulis',
                        'duration' => '4 mnt',
                        'body' => "Sebelum mulai hari pertama kerja, pastikan ada kesepakatan tertulis (kontrak sederhana atau chat resmi yang disepakati kedua pihak) mencakup:\n• Skema upah (per jam, per shift, atau bulanan) dan tanggal pembayaran\n• Tugas utama dan lokasi kerja\n• Masa percobaan/training (apakah tetap dibayar).",
                    ],
                    [
                        'title' => 'Modul 2: Jam Kerja, Istirahat, & Lembur',
                        'duration' => '3 mnt',
                        'body' => "Sebagai pekerja paruh waktu, kamu berhak mengetahui durasi shift secara pasti, mendapatkan waktu istirahat dan ibadah, serta kejelasan kompensasi apabila diminta lembur melebihi jam kesepakatan.",
                    ],
                    [
                        'title' => 'Modul 3: Perlindungan Dokumen Pribadi & Lingkungan Aman',
                        'duration' => '3 mnt',
                        'body' => "Jangan pernah menyerahkan KTP asli, KTM asli, atau Ijazah asli untuk ditahan secara sepihak. Kamu juga berhak bekerja di lingkungan yang aman, bebas pelecehan verbal maupun fisik.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Hal apa yang wajib dipastikan secara tertulis sebelum hari pertama mulai bekerja paruh waktu?',
                        'options' => [
                            'Besaran upah, jadwal pembayaran, durasi shift, dan rincian tugas',
                            'Hanya kesepakatan lisan tanpa catatan apa pun',
                            'Nominal upah baru dibicarakan setelah 1 bulan bekerja',
                            'Menyerahkan KTP asli sebagai jaminan',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Kesepakatan tertulis melindungi pekerja dan pemberi kerja dari kesalahpahaman soal upah dan jam kerja.',
                    ],
                    [
                        'question' => 'Bagaimana sikap yang benar jika pemberi kerja meminta menahan KTP atau Ijazah asli tanpa dasar hukum yang jelas?',
                        'options' => [
                            'Langsung menyerahkannya demi diterima kerja',
                            'Menolak dengan sopan dan hanya memberikan fotokopi/verifikasi dokumen sesuai kebutuhan wajar',
                            'Menyerahkan kartu ATM beserta PIN-nya sekalian',
                            'Tidak masalah karena itu hal wajib di semua kerja paruh waktu',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Penahanan dokumen identitas asli secara tidak sah berisiko tinggi terhadap penyalahgunaan data pribadi.',
                    ],
                    [
                        'question' => 'Selain upah, hak dasar apa yang tetap melekat pada mahasiswa pekerja paruh waktu?',
                        'options' => [
                            'Hak untuk datang terlambat setiap hari',
                            'Hak atas waktu istirahat/ibadah, kejelasan lembur, dan lingkungan kerja yang aman',
                            'Hak untuk tidak mengikuti SOP usaha',
                            'Tidak ada hak apa pun karena masih mahasiswa',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Setiap pekerja termasuk paruh waktu berhak atas waktu istirahat, kejelasan kompensasi, dan lingkungan kerja aman.',
                    ],
                    [
                        'question' => 'Mengapa penting menanyakan ketentuan masa training (orientasi) di awal?',
                        'options' => [
                            'Agar jelas durasi training dan apakah masa training tersebut dibayar sesuai kesepakatan',
                            'Supaya bisa menghindari masa training',
                            'Karena masa training selalu berlangsung 1 tahun',
                            'Tidak perlu ditanyakan karena tidak penting',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Kejelasan status dan upah masa training mencegah praktik eksploitasi kerja tidak dibayar.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Periksa Detail Upah & Shift di Lowongan ParuhKita',
                    'description' => 'Buka halaman Cari Lowongan, pilih 1 lowongan yang kamu minati, lalu periksa apakah informasi upah, jadwal shift, dan status verifikasi merchant sudah jelas sebelum melamar.',
                    'action_label' => 'Eksplorasi Lowongan Aman',
                    'action_route' => '/lowongan',
                    'requirements' => [
                        'Memeriksa kejelasan besaran upah dan jadwal shift pada detail lowongan.',
                        'Memastikan merchant memiliki profil usaha yang jelas dan terverifikasi.',
                    ],
                ],
            ],
            [
                'slug' => 'checklist-keamanan-anti-penipuan-lowongan',
                'title' => 'Checklist Mengenali Lowongan Penipuan & Melindungi Data Pribadi',
                'category' => 'hak_pekerja',
                'format' => 'checklist',
                'level' => 'pemula',
                'estimated_minutes' => 7,
                'passing_score' => 70,
                'summary' => 'Tanda bahaya (red flags) lowongan kerja fiktif serta langkah pelaporan jika menemukan pelanggaran di platform.',
                'content' => "Waspadai ciri-ciri lowongan kerja bermasalah:\n\n1. Meminta Transfer Uang di Awal: Rekrutmen sah tidak pernah meminta biaya administrasi, biaya seragam transfer pribadi, atau deposit sebelum bekerja.\n2. Meminta Kode OTP / Akses Rekening / Pinjol: Tolak tegas permintaan foto KTP sambil memegang kertas untuk pendaftaran aplikasi pinjaman.\n3. Lokasi Wawancara Tidak Jelas: Verifikasi alamat outlet di peta dan utamakan merchant dengan lencana 'Terverifikasi' di ParuhKita.\n4. Segera Gunakan Fitur Lapor Masalah: Jika menemukan indikasi penipuan atau perlakuan tidak layak, laporkan melalui menu Lapor Masalah di ParuhKita.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Tolak segala bentuk pungutan biaya rekrutmen atau deposit di awal',
                    'Prioritaskan melamar ke merchant yang memiliki status verifikasi resmi',
                    'Simpan bukti chat dan gunakan menu Lapor Masalah bila menemukan pelanggaran',
                ],
                'modules' => [
                    [
                        'title' => 'Modul 1: 4 Tanda Bahaya (Red Flags) Lowongan Penipuan',
                        'duration' => '3 mnt',
                        'body' => "Segera hentikan proses rekrutmen jika menemui:\n1. Permintaan transfer biaya administrasi, materai, seragam, atau deposit.\n2. Gaji terlalu tinggi dan tidak masuk akal untuk tugas yang sangat ringan.\n3. Permintaan foto selfie memegang KTP untuk daftar aplikasi pinjol/bank digital.\n4. Alamat usaha fiktif atau menolak wawancara di lokasi usaha resmi.",
                    ],
                    [
                        'title' => 'Modul 2: Cara Melindungi Data Pribadi Saat Melamar',
                        'duration' => '2 mnt',
                        'body' => "Jangan pernah membagikan kode OTP, PIN, password akun, atau foto KTP mentah tanpa watermark. Jika terpaksa mengirim salinan KTP setelah resmi diterima, tambahkan watermark bertuliskan 'Hanya untuk keperluan administrasi kerja [Nama Usaha] - [Tanggal]'.",
                    ],
                    [
                        'title' => 'Modul 3: Langkah Pelaporan di ParuhKita',
                        'duration' => '2 mnt',
                        'body' => "Jika menemukan lowongan mencurigakan atau pelanggaran dari merchant:\n1. Simpan tangkapan layar (screenshot) bukti chat atau tautan lowongan.\n2. Buka menu Lapor Masalah di ParuhKita.\n3. Kirimkan laporan lengkap agar tim admin segera menindaklanjuti.",
                    ],
                ],
                'quiz_questions' => [
                    [
                        'question' => 'Manakah tanda bahaya (red flag) paling jelas dari lowongan kerja penipuan?',
                        'options' => [
                            'Meminta kandidat membawa jadwal kuliah saat wawancara',
                            'Meminta transfer uang biaya administrasi atau deposit sebelum mulai bekerja',
                            'Menjelaskan jam shift dan lokasi outlet dengan jelas',
                            'Memiliki lencana Merchant Terverifikasi di ParuhKita',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Proses rekrutmen yang sah tidak pernah memungut biaya administrasi atau deposit dari pelamar.',
                    ],
                    [
                        'question' => 'Apa yang harus dilakukan jika oknum perekrut meminta kode OTP atau foto selfie KTP untuk pendaftaran aplikasi pinjaman?',
                        'options' => [
                            'Mengirimkannya segera agar cepat diterima',
                            'Menolak tegas, menghentikan komunikasi, dan melaporkannya melalui menu Lapor Masalah',
                            'Meminta teman yang mengirimkan KTP-nya',
                            'Mengirim kode OTP saja tanpa foto KTP',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Kode OTP dan selfie KTP sering disalahgunakan untuk penipuan pinjol atau pengambilalihan akun.',
                    ],
                    [
                        'question' => 'Langkah aman sebelum mendatangi lokasi wawancara kerja paruh waktu adalah...',
                        'options' => [
                            'Datang sendirian malam hari tanpa memberi tahu siapa pun',
                            'Memverifikasi alamat outlet di peta, mengecek status terverifikasi, dan memberi tahu teman/keluarga',
                            'Mentransfer uang transportasi dulu ke perekrut',
                            'Tidak perlu mengecek profil usahanya',
                        ],
                        'correct_index' => 1,
                        'explanation' => 'Verifikasi alamat dan memberi tahu orang terdekat menjaga keselamatan pribadimu.',
                    ],
                    [
                        'question' => 'Fitur apa di ParuhKita yang dapat digunakan jika menemukan indikasi penipuan atau pelanggaran rekrutmen?',
                        'options' => [
                            'Menu Lapor Masalah dengan melampirkan bukti pendukung',
                            'Menghapus akun sendiri tanpa melapor',
                            'Mengganti foto profil',
                            'Membiarkannya saja agar pelamar lain ikut tertipu',
                        ],
                        'correct_index' => 0,
                        'explanation' => 'Melapor melalui menu Lapor Masalah membantu admin memblokir pelaku dan melindungi mahasiswa lain.',
                    ],
                ],
                'practice_task' => [
                    'title' => 'Tugas Praktik: Kenali Alur Menu Lapor Masalah & Verifikasi Merchant',
                    'description' => 'Kunjungi halaman Lapor Masalah untuk memahami jenis pelanggaran yang dapat dilaporkan, sehingga kamu siap bertindak cepat jika suatu saat menemukan lowongan bermasalah.',
                    'action_label' => 'Lihat Halaman Lapor Masalah',
                    'action_route' => '/lapor-masalah',
                    'requirements' => [
                        'Memahami kategori laporan pelanggaran yang tersedia di ParuhKita.',
                        'Mengetahui bukti apa saja yang perlu disimpan (screenshot chat, detail lowongan).',
                    ],
                ],
            ],
        ];

        foreach ($materials as $item) {
            EducationMaterial::updateOrCreate(
                ['slug' => $item['slug']],
                array_merge($item, [
                    'created_by_user_id' => null,
                    'is_official' => true,
                    'is_published' => true,
                ])
            );
        }

        $this->command?->info('EducationMaterialSeeder: 10 materi edukasi resmi (dengan modul, latihan kuis > 70, & tugas praktik) berhasil disiapkan.');
    }
}
