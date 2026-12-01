<?php

namespace Database\Seeders;

use App\Models\Community;
use App\Models\CommunityMember;
use App\Models\CommunityPost;
use App\Models\CommunityPostComment;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class CommunitySeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::firstOrCreate(
            ['email' => 'mahasiswa@paruhkita.test'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password123'),
                'role' => 'mahasiswa',
            ]
        );

        $peer = User::firstOrCreate(
            ['email' => 'nadia.komunitas@paruhkita.test'],
            [
                'name' => 'Nadia Putri',
                'password' => Hash::make('password123'),
                'role' => 'mahasiswa',
            ]
        );

        $communitiesData = [
            [
                'slug' => 'komunitas-barista-fnb-mahasiswa',
                'name' => 'Komunitas Barista & F&B Mahasiswa Indonesia',
                'category' => 'F&B & Barista',
                'scope_region' => 'Nasional',
                'description' => 'Ruang berbagi info shift kafe, tips pelatihan barista pemula, serta review tempat kerja F&B yang ramah jadwal kuliah.',
                'rules' => "1. Gunakan bahasa yang sopan dan saling menghargai.\n2. Berikan ulasan tempat kerja secara objektif berdasarkan pengalaman nyata.\n3. Dilarang membagikan lowongan yang memungut biaya pendaftaran.",
                'creator_user_id' => $owner->id,
                'auto_join_other' => true,
            ],
            [
                'slug' => 'kreatif-desain-it-part-time',
                'name' => 'Mahasiswa Part-Time Kreatif, Desain & IT',
                'category' => 'Kreatif & Digital',
                'scope_region' => 'Nasional',
                'description' => 'Diskusi seputar kerja remote/part-time desain grafis, social media admin, dan web development bagi mahasiswa aktif.',
                'rules' => "1. Sertakan kisaran waktu kerja atau estimasi upah saat berbagi info lowongan.\n2. Dilarang spam tautan eksternal yang tidak relevan.",
                'creator_user_id' => $peer->id,
                'auto_join_other' => true,
            ],
            [
                'slug' => 'crew-event-bazar-mahasiswa',
                'name' => 'Crew Event, EO & Bazar Kampus Nusantara',
                'category' => 'Event & Kampus',
                'scope_region' => 'Nasional',
                'description' => 'Info cepat kebutuhan crew akhir pekan, usher pameran, fotografer acara, dan tips koordinasi lapangan.',
                'rules' => "1. Pastikan informasi event mencantumkan tanggal dan kota pelaksanaan.\n2. Saling bantu verifikasi penyelenggara sebelum melamar.",
                'creator_user_id' => $peer->id,
                // Sengaja tidak auto-join $owner agar akun default mahasiswa bisa langsung
                // menguji tampilan non-anggota (hanya lihat postingan publik, tidak bisa komen)
                'auto_join_other' => false,
            ],
        ];

        $seededCommunities = [];
        foreach ($communitiesData as $data) {
            $autoJoinOther = $data['auto_join_other'];
            unset($data['auto_join_other']);

            $community = Community::updateOrCreate(
                ['slug' => $data['slug']],
                array_merge($data, ['is_active' => true])
            );

            CommunityMember::firstOrCreate(
                ['community_id' => $community->id, 'user_id' => $data['creator_user_id']],
                ['role' => 'owner', 'joined_at' => now()->subDays(10)]
            );

            $otherUserId = $data['creator_user_id'] === $owner->id ? $peer->id : $owner->id;
            if ($autoJoinOther) {
                CommunityMember::firstOrCreate(
                    ['community_id' => $community->id, 'user_id' => $otherUserId],
                    ['role' => 'member', 'joined_at' => now()->subDays(5)]
                );
            } else {
                // Pastikan $otherUserId tidak terdaftar sebagai member di komunitas ke-3 saat re-seed
                CommunityMember::where('community_id', $community->id)
                    ->where('user_id', $otherUserId)
                    ->where('role', '!=', 'owner')
                    ->delete();
            }

            $seededCommunities[$data['slug']] = $community;
        }

        $barista = $seededCommunities['komunitas-barista-fnb-mahasiswa'];
        $kreatif = $seededCommunities['kreatif-desain-it-part-time'];
        $event = $seededCommunities['crew-event-bazar-mahasiswa'];

        // 1. Komunitas Barista & F&B (1 Public + 1 Private)
        $post1 = CommunityPost::updateOrCreate(
            ['title' => 'Tips Mengatur Jadwal Shift Kafe Saat Minggu UTS'],
            [
                'community_id' => $barista->id,
                'user_id' => $owner->id,
                'topic' => 'Pengalaman Kerja Pertama',
                'visibility' => 'public',
                'content' => "Halo teman-teman! Mau berbagi cara yang berhasil di aku selama 2 semester jadi barista part-time: komunikasikan jadwal ujian ke manajer minimal 2 minggu sebelumnya, lalu tawarkan opsi tukar shift dengan rekan satu tim. Biasanya pemilik usaha jauh lebih kooperatif kalau kita proaktif dan jujur di awal.",
                'is_pinned' => true,
            ]
        );

        CommunityPostComment::firstOrCreate(
            ['post_id' => $post1->id, 'user_id' => $peer->id],
            ['content' => 'Setuju banget! Dulu aku juga kirim foto jadwal UTS ke grup tim 10 hari sebelumnya dan langsung diizinkan tukar shift.']
        );

        CommunityPost::updateOrCreate(
            ['title' => '[Khusus Anggota] Daftar Kisaran Upah & Tip Shift Weekend Kafe'],
            [
                'community_id' => $barista->id,
                'user_id' => $owner->id,
                'topic' => 'Diskusi Upah & Hak Pekerja',
                'visibility' => 'private',
                'content' => "Khusus buat anggota komunitas Barista & F&B: ini rangkuman catatan internal kisaran upah per shift weekend dan kebijakan uang makan dari diskusi anggota bulan ini. Jangan disebar di luar komunitas ya agar privasi rekan tetap terjaga.",
                'is_pinned' => false,
            ]
        );

        // 2. Komunitas Kreatif, Desain & IT (1 Public + 1 Private)
        CommunityPost::updateOrCreate(
            ['title' => 'Pengalaman Wawancara Social Media Admin Part-Time (Remote)'],
            [
                'community_id' => $kreatif->id,
                'user_id' => $peer->id,
                'topic' => 'Tips Wawancara & CV',
                'visibility' => 'public',
                'content' => "Kemarin baru selesai wawancara part-time Social Media Admin. Ternyata mereka sangat memperhatikan 3 hal: kerapian portofolio konten (bisa pakai karya organisasi kampus), kecepatan respon chat, dan pemahaman target audiens UMKM. Jangan lupa pastikan link portofolio bisa dibuka tanpa izin akses ya!",
                'is_pinned' => false,
            ]
        );

        CommunityPost::updateOrCreate(
            ['title' => '[Khusus Anggota] Template Rate Card Freelance Desain Mahasiswa'],
            [
                'community_id' => $kreatif->id,
                'user_id' => $peer->id,
                'topic' => 'Diskusi Upah & Hak Pekerja',
                'visibility' => 'private',
                'content' => "Halo anggota Kreatif & IT! Di sini aku bagikan panduan perhitungan rate card desain feed Instagram, poster, dan landing page sederhana khusus anggota supaya tidak underprice saat ditawari proyek UMKM.",
                'is_pinned' => false,
            ]
        );

        // 3. Komunitas Crew Event, EO & Bazar Kampus (1 Public + 1 Private)
        CommunityPost::updateOrCreate(
            ['title' => 'Panduan Persiapan Menjadi Crew Event & Usher Pameran Kampus'],
            [
                'community_id' => $event->id,
                'user_id' => $peer->id,
                'topic' => 'Pengalaman Kerja Pertama',
                'visibility' => 'public',
                'content' => "Buat teman-teman yang tertarik ikut part-time crew event akhir pekan, siapkan sepatu nyaman, powerbank, dan selalu baca rundown H-1. Postingan ini bersifat publik agar mahasiswa lain juga bisa belajar sebelum bergabung ke komunitas.",
                'is_pinned' => true,
            ]
        );

        CommunityPost::updateOrCreate(
            ['title' => '[Khusus Anggota] Info Cepat Crew Bazar Akhir Pekan (Kontak Koordinator)'],
            [
                'community_id' => $event->id,
                'user_id' => $peer->id,
                'topic' => 'Info Lowongan dari Teman',
                'visibility' => 'private',
                'content' => "Info internal khusus anggota komunitas Crew Event: dibutuhkan 6 mahasiswa untuk membantu registrasi peserta bazar Sabtu-Minggu depan, fee harian + konsumsi. Hubungi koordinator di grup setelah bergabung.",
                'is_pinned' => false,
            ]
        );

        // 4. Forum Umum (Public)
        CommunityPost::updateOrCreate(
            ['title' => 'Hal yang Wajib Ditanyakan Tentang Upah & Jam Lembur Sebelum Mulai Shift'],
            [
                'community_id' => null,
                'user_id' => $peer->id,
                'topic' => 'Diskusi Upah & Hak Pekerja',
                'visibility' => 'public',
                'content' => "Buat teman-teman yang baru pertama kali ambil kerja part-time, jangan ragu bertanya secara sopan di akhir wawancara: apakah upah dihitung per jam atau per shift, kapan tanggal pembayarannya, dan bagaimana mekanisme kompensasi bila toko tutup lebih malam dari jadwal.",
                'is_pinned' => false,
            ]
        );

        $this->command?->info('CommunitySeeder: 3 komunitas (masing-masing punya postingan publik & private) berhasil disiapkan.');
    }
}
