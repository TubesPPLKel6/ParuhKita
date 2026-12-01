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
                'estimated_minutes' => 6,
                'summary' => 'Panduan menyusun urutan bagian CV agar mudah dibaca pemilik usaha maupun sistem seleksi awal.',
                'content' => "Membuat CV pertama sebagai mahasiswa tidak harus menunggu punya pengalaman kerja penuh waktu.\n\n1. Header Kontak Jelas: Cantumkan nama lengkap, nomor WhatsApp aktif, email profesional, dan kota domisili.\n2. Ringkasan Singkat (Bio): Tulis 2-3 kalimat yang menonjolkan kesiapan shift, karakter kerja, dan minat bidang.\n3. Pendidikan & Jadwal Tersedia: Sertakan kampus, jurusan, semester/tahun masuk, dan ketersediaan waktu paruh waktu.\n4. Pengalaman Organisasi & Kepanitiaan: Ubah peran panitia menjadi poin pencapaian yang terukur (misal: mengelola 120 peserta acara).\n5. Keahlian Relevan: Pisahkan soft skill (komunikasi, manajemen waktu) dan hard skill (POS kasir, Canva, Excel, barista dasar).",
                'resource_url' => null,
                'key_takeaways' => [
                    'Gunakan 1 halaman ringkas dengan urutan kronologis terbalik',
                    'Tonjolkan pengalaman organisasi dan proyek kuliah bila belum pernah bekerja',
                    'Pastikan nomor WhatsApp dan email aktif serta profesional',
                ],
            ],
            [
                'slug' => 'menulis-pencapaian-pengalaman-cv',
                'title' => 'Checklist Menulis Poin Pengalaman yang Menarik di Mata Merchant',
                'category' => 'pembuatan_cv',
                'format' => 'checklist',
                'level' => 'menengah',
                'estimated_minutes' => 5,
                'summary' => 'Rumus sederhana mengubah deskripsi tugas harian menjadi poin pencapaian yang konkret dan meyakinkan.',
                'content' => "Merchant paruh waktu menyukai kandidat yang cekatan dan paham tanggung jawab nyata.\n\nGunakan pola: [Kata Kerja Aktif] + [Tugas Spesifik] + [Hasil/Skala].\n\nContoh kurang kuat: \"Menjaga kasir toko.\"\nContoh lebih kuat: \"Melayani rata-rata 60+ transaksi POS per shift dengan akurasi kas harian 100%.\"\n\nChecklist sebelum mengunduh CV:\n- Tidak ada salah ketik (typo) pada nama kampus dan posisi.\n- Setiap pengalaman punya rentang bulan & tahun.\n- Keterampilan sesuai dengan lowongan yang dituju.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Awali poin deskripsi dengan kata kerja aktif seperti Melayani, Mengelola, Menyusun',
                    'Tambahkan angka atau skala kerja agar kontribusi mudah dibayangkan',
                    'Sesuaikan daftar skill dengan posisi paruh waktu yang dilamar',
                ],
            ],

            // 2. Pengembangan Portofolio
            [
                'slug' => 'menyusun-portofolio-mahasiswa-it-dan-non-it',
                'title' => 'Menyusun Showcase Portofolio untuk Mahasiswa IT maupun Non-IT',
                'category' => 'pengembangan_portofolio',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 8,
                'summary' => 'Cara memilih 3-5 karya terbaik dari tugas kuliah, kepanitiaan, atau proyek mandiri agar portofolio bernilai jual.',
                'content' => "Portofolio bukan hanya milik desainer atau programmer. Mahasiswa jurusan apa pun bisa membuat portofolio karya!\n\n- Bidang Desain/Konten: Poster acara kampus, feed Instagram organisasi, foto produk UMKM.\n- Bidang IT/Admin: Dashboard spreadsheet kas keuangan, website tugas akhir, skrip otomasi.\n- Bidang F&B/Event: Dokumentasi penyelenggaraan bazar, laporan penjualan tenant, SOP pelayanan.\n\nUntuk setiap karya, sertakan 3 hal: (1) Tujuan proyek, (2) Peran dan alat yang digunakan, (3) Dampak atau hasil akhirnya.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Pilih 3-5 karya terbaik daripada menumpuk banyak karya yang kurang rapi',
                    'Jelaskan peran spesifik kamu di proyek tim secara jujur',
                    'Lampirkan tautan publik (Google Drive, Figma, GitHub, atau dokumentasi foto)',
                ],
            ],
            [
                'slug' => 'checklist-audit-portofolio-sebelum-melamar',
                'title' => 'Checklist Audit Portofolio Sebelum Mengirim Lamaran Kerja',
                'category' => 'pengembangan_portofolio',
                'format' => 'checklist',
                'level' => 'menengah',
                'estimated_minutes' => 4,
                'summary' => 'Pastikan seluruh tautan karya dapat diakses publik, ringkas, dan relevan dengan bidang usaha yang dilamar.',
                'content' => "Banyak pelamar gagal di tahap seleksi berkas karena tautan portofolio terkunci (meminta akses Google Drive) atau tidak memiliki konteks.\n\nPeriksa hal berikut sebelum melamar:\n1. Uji seluruh link di jendela Incognito browser.\n2. Beri judul karya yang langsung menjelaskan jenis pekerjaannya.\n3. Pastikan visual atau deskripsi mudah dipahami dalam waktu kurang dari 30 detik.\n4. Perbarui daftar karya secara berkala di halaman Profil ParuhKita agar PDF Portofolio selalu mutakhir.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Selalu uji link portofolio menggunakan mode Incognito',
                    'Tulis deskripsi singkat yang fokus pada masalah dan solusi',
                    'Sinkronkan karya terbaru di profil agar otomatis masuk ke PDF portofolio',
                ],
            ],

            // 3. Wawancara Kerja
            [
                'slug' => '10-pertanyaan-wawancara-part-time-mahasiswa',
                'title' => '10 Pertanyaan Wawancara Kerja Paruh Waktu & Cara Menjawabnya',
                'category' => 'wawancara',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 10,
                'summary' => 'Daftar pertanyaan paling sering ditanyakan pemilik usaha saat wawancara mahasiswa beserta strategi jawaban jujur.',
                'content' => "Wawancara kerja paruh waktu berfokus pada keandalan jadwal, sikap kerja, dan kemauan belajar cepat.\n\nPertanyaan utama yang wajib disiapkan:\n1. \"Bagaimana kamu membagi waktu antara kuliah dan jadwal shift?\"\n   -> Tunjukkan jadwal kuliahmu dengan jelas dan hari/jam kosong yang konsisten.\n2. \"Kenapa tertarik bekerja paruh waktu di tempat kami?\"\n   -> Sebutkan hal spesifik tentang produk/layanan usaha mereka.\n3. \"Bagaimana sikapmu saat suasana toko sedang sangat ramai atau ada pelanggan komplain?\"\n   -> Tekankan ketenangan, mendengarkan pelanggan, dan koordinasi cepat dengan tim.\n4. \"Apakah bersedia bekerja di akhir pekan atau masa libur semester?\"\n   -> Jawab realistis sesuai komitmen yang sanggup kamu tepati.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Bawa jadwal kuliah mingguan agar mudah mendiskusikan pembagian shift',
                    'Pelajari profil merchant dan jenis usahanya sebelum wawancara',
                    'Siapkan 1-2 pertanyaan balik tentang alur kerja dan masa orientasi',
                ],
            ],
            [
                'slug' => 'simulasi-metode-star-wawancara',
                'title' => 'Panduan Latihan Metode STAR untuk Menjawab Pertanyaan Pengalaman',
                'category' => 'wawancara',
                'format' => 'video',
                'level' => 'menengah',
                'estimated_minutes' => 7,
                'summary' => 'Gunakan kerangka Situation, Task, Action, Result agar jawaban wawancara terstruktur dan tidak bertele-tele.',
                'content' => "Saat pewawancara bertanya \"Ceritakan pengalaman saat kamu menghadapi situasi sulit di tim\", gunakan kerangka STAR:\n\n- Situation (Situasi): Jelaskan konteks singkatnya (misal: panitia bazar kampus saat hujan deras).\n- Task (Tugas): Apa tanggung jawabmu saat itu (mengatur relokasi 15 tenant dalam 20 menit).\n- Action (Aksi): Langkah nyata yang kamu ambil (berkoordinasi dengan divisi logistik dan memandu tenant satu per satu).\n- Result (Hasil): Dampak positifnya (acara tetap berjalan tepat waktu dan tenant merasa terbantu).\n\nLatih jawaban maksimal 1,5 - 2 menit per pertanyaan.",
                'resource_url' => 'https://www.youtube.com/results?search_query=metode+star+wawancara+kerja+mahasiswa',
                'key_takeaways' => [
                    'Situation dan Task cukup 20% durasi, fokuskan 60% pada Action',
                    'Akhiri cerita dengan Result yang jelas dan pelajaran yang dipetik',
                    'Latih pengucapan di depan cermin atau bersama teman sebelum hari-H',
                ],
            ],

            // 4. Komunikasi Profesional
            [
                'slug' => 'etika-chat-whatsapp-dan-email-ke-merchant',
                'title' => 'Etika Chat WhatsApp & Email Profesional ke HRD / Pemilik Usaha',
                'category' => 'komunikasi_profesional',
                'format' => 'checklist',
                'level' => 'pemula',
                'estimated_minutes' => 5,
                'summary' => 'Template dan aturan sopan santun menghubungi perekrut saat konfirmasi wawancara, izin jadwal, atau follow-up lamaran.',
                'content' => "Kesan pertama sering terbentuk dari pesan WhatsApp pertama kamu.\n\nAturan dasar:\n1. Kirim pesan di jam kerja (08.00 - 17.00 WIB), hindari larut malam.\n2. Awali dengan salam, perkenalan nama lengkap, dan posisi yang dilamar.\n3. Sampaikan maksud pesan dalam 1 paragraf ringkas (jangan memecah chat menjadi 6 pesan pendek seperti \"Halo\", \"Kak\", \"Permisi\").\n4. Hindari singkatan informal berlebihan (yg, dgn, bgt, sy) dan ucapkan terima kasih di akhir pesan.\n\nContoh:\n\"Selamat pagi Bapak/Ibu, perkenalkan saya Nadia Putri, pelamar posisi Crew Kasir di ParuhKita. Saya ingin mengonfirmasi kehadiran wawancara pada Kamis, 10 Desember pukul 14.00 WIB. Terima kasih atas kesempatannya.\"",
                'resource_url' => null,
                'key_takeaways' => [
                    'Tulis pesan utuh dalam satu gelembung chat yang sopan dan jelas',
                    'Perhatikan jam kirim pesan agar menghormati waktu operasional usaha',
                    'Konfirmasi cepat bila ada kendala jadwal atau perubahan kehadiran',
                ],
            ],
            [
                'slug' => 'komunikasi-tim-dan-pelayanan-pelanggan',
                'title' => 'Komunikasi Efektif di Tempat Kerja & Menghadapi Pelanggan',
                'category' => 'komunikasi_profesional',
                'format' => 'artikel',
                'level' => 'menengah',
                'estimated_minutes' => 7,
                'summary' => 'Teknik komunikasi asertif dengan rekan shift, supervisor, serta cara menangani keluhan pelanggan dengan tenang.',
                'content' => "Bekerja paruh waktu menuntut koordinasi cepat antar shift.\n\n1. Handover Shift yang Jelas: Catat stok yang menipis, pesanan tertunda, atau kendala alat sebelum berganti shift.\n2. Berani Bertanya di Awal: Lebih baik memastikan SOP kepada supervisor daripada menebak dan menimbulkan kesalahan.\n3. Rumus 3L untuk Keluhan Pelanggan:\n   - Listen (Dengarkan tanpa memotong),\n   - Lower tension (Minta maaf dengan empati atas ketidaknyamanan),\n   - Lead to solution (Tawarkan solusi sesuai wewenang atau panggil penanggung jawab).",
                'resource_url' => null,
                'key_takeaways' => [
                    'Biasakan serah terima informasi penting setiap pergantian shift',
                    'Sampaikan kendala secara proaktif disertai usulan solusi',
                    'Gunakan nada suara ramah dan tenang saat menghadapi pelanggan komplain',
                ],
            ],

            // 5. Hak Pekerja
            [
                'slug' => 'mengenal-hak-upah-jam-kerja-pekerja-paruh-waktu',
                'title' => 'Mengenal Hak Upah, Jam Kerja & Perjanjian Kerja Paruh Waktu',
                'category' => 'hak_pekerja',
                'format' => 'artikel',
                'level' => 'pemula',
                'estimated_minutes' => 9,
                'summary' => 'Pahami hak dasar pekerja paruh waktu di Indonesia: kejelasan upah per jam/shift, batas jam kerja, waktu istirahat, dan transparansi perjanjian.',
                'content' => "Meskipun berstatus mahasiswa pekerja paruh waktu, kamu tetap memiliki hak ketenagakerjaan yang patut dihormati.\n\nHal penting yang wajib disepakati secara tertulis sebelum hari pertama kerja:\n1. Besaran & Jadwal Pembayaran Upah: Pastikan jelas apakah dihitung per jam, per shift, atau bulanan, serta tanggal pembayarannya.\n2. Durasi Shift & Waktu Istirahat: Sepakati jam masuk, jam pulang, dan hak waktu istirahat/ibadah.\n3. Ketentuan Lembur & Tukar Shift: Pahami bagaimana kompensasi jika diminta bekerja melebihi jam shift dan prosedur izin saat ujian kampus.\n4. Lingkungan Kerja Aman: Pekerja berhak atas lingkungan kerja yang bebas pelecehan, intimidasi, dan penahanan ijazah/dokumen pribadi secara tidak sah.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Minta rincian tertulis mengenai upah, jam shift, dan tanggal gajian sebelum mulai bekerja',
                    'Pahami batas jam kerja agar tidak mengganggu kesehatan dan jadwal akademik',
                    'Jangan pernah menyerahkan dokumen asli (KTP/KTM/Ijazah) untuk ditahan tanpa dasar hukum',
                ],
            ],
            [
                'slug' => 'checklist-keamanan-anti-penipuan-lowongan',
                'title' => 'Checklist Mengenali Lowongan Penipuan & Melindungi Data Pribadi',
                'category' => 'hak_pekerja',
                'format' => 'checklist',
                'level' => 'pemula',
                'estimated_minutes' => 5,
                'summary' => 'Tanda bahaya (red flags) lowongan kerja fiktif serta langkah pelaporan jika menemukan pelanggaran di platform.',
                'content' => "Waspadai ciri-ciri lowongan kerja bermasalah:\n\n1. Meminta Transfer Uang di Awal: Rekrutmen sah tidak pernah meminta biaya administrasi, biaya seragam transfer pribadi, atau deposit sebelum bekerja.\n2. Meminta Kode OTP / Akses Rekening / Pinjol: Tolak tegas permintaan foto KTP sambil memegang kertas untuk pendaftaran aplikasi pinjaman.\n3. Lokasi Wawancara Tidak Jelas: Verifikasi alamat outlet di peta dan utamakan merchant dengan lencana 'Terverifikasi' di ParuhKita.\n4. Segera Gunakan Fitur Lapor Masalah: Jika menemukan indikasi penipuan atau perlakuan tidak layak, laporkan melalui menu Lapor Masalah di ParuhKita.",
                'resource_url' => null,
                'key_takeaways' => [
                    'Tolak segala bentuk pungutan biaya rekrutmen atau deposit di awal',
                    'Prioritaskan melamar ke merchant yang memiliki status verifikasi resmi',
                    'Simpan bukti chat dan gunakan menu Lapor Masalah bila menemukan pelanggaran',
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

        $this->command?->info('EducationMaterialSeeder: 10 materi edukasi resmi berhasil disiapkan.');
    }
}
