<?php

namespace Database\Seeders;

use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\MerchantProfile;
use App\Models\User;
use App\Models\WorkLogbook;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class WorkLogbookSeeder extends Seeder
{
    public function run(): void
    {
        $budi = User::firstOrCreate(
            ['email' => 'mahasiswa@paruhkita.test'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password123'),
                'role' => 'mahasiswa',
            ]
        );

        $nadia = User::firstOrCreate(
            ['email' => 'nadia.komunitas@paruhkita.test'],
            [
                'name' => 'Nadia Putri',
                'password' => Hash::make('password123'),
                'role' => 'mahasiswa',
            ]
        );

        $merchantUser = User::firstOrCreate(
            ['email' => 'kopisela@paruhkita.test'],
            [
                'name' => 'Kopi Sela',
                'password' => Hash::make('password123'),
                'role' => 'merchant',
            ]
        );

        $profile = MerchantProfile::updateOrCreate(
            ['user_id' => $merchantUser->id],
            [
                'merchant_name' => 'Kopi Sela',
                'category' => 'Kafe & Coffee Shop',
                'description' => 'Kedai kopi lokal dengan suasana hangat dan pelayanan ramah untuk mahasiswa.',
                'phone' => '081234567892',
                'address' => 'Jl. Gejayan No. 21, Yogyakarta',
                'is_verified' => true,
                'verification_status' => 'approved',
                'verification_submitted_at' => now()->subDays(14),
                'verified_at' => now()->subDays(10),
            ]
        );

        $job = JobPost::updateOrCreate(
            [
                'merchant_profile_id' => $profile->id,
                'title' => 'Barista Part-Time',
            ],
            [
                'category' => 'Food & Beverage',
                'subcategory' => 'Barista',
                'schedule' => 'Senin, Rabu, Jumat · 16.00–20.00',
                'location' => 'Jl. Gejayan No. 21, Yogyakarta',
                'wage' => 'Rp25.000/jam',
                'quota' => 2,
                'description' => 'Menyiapkan minuman, melayani pelanggan, dan menjaga kebersihan area bar Kopi Sela.',
                'responsibilities' => 'Membuat minuman sesuai resep, mencatat pesanan, dan menjaga kebersihan area kerja.',
                'qualifications' => 'Ramah, teliti, dan bersedia bekerja pada shift sore.',
                'status' => 'active',
            ]
        );

        $budiApplication = JobApplication::updateOrCreate(
            [
                'job_post_id' => $job->id,
                'user_id' => $budi->id,
            ],
            [
                'status' => 'accepted',
                'merchant_note' => 'Selamat, kamu diterima sebagai barista part-time Kopi Sela.',
                'motivation' => 'Saya ingin menambah pengalaman kerja di bidang F&B sambil kuliah.',
            ]
        );

        $nadiaApplication = JobApplication::updateOrCreate(
            [
                'job_post_id' => $job->id,
                'user_id' => $nadia->id,
            ],
            [
                'status' => 'accepted',
                'merchant_note' => 'Selamat, kamu diterima sebagai barista part-time Kopi Sela.',
                'motivation' => 'Saya senang belajar meracik kopi dan melayani pelanggan.',
            ]
        );

        $nadiaEvidencePath = 'logbooks/seed/bukti-shift-nadia.pdf';
        Storage::disk('public')->put(
            $nadiaEvidencePath,
            $this->pdfContent('Bukti Shift Nadia Putri - Kopi Sela')
        );

        $logbooks = [
            [
                'user' => $budi,
                'application' => $budiApplication,
                'work_date' => '2026-11-24',
                'start_time' => '16:00',
                'end_time' => '20:00',
                'duration_hours' => 4,
                'activity_description' => 'Membuka shift sore, menyiapkan bahan bar, membuat minuman pesanan pelanggan, dan menutup area kerja.',
                'evidence_path' => null,
                'evidence_name' => null,
                'status' => 'pending',
                'merchant_note' => null,
                'verified_by' => null,
                'verified_at' => null,
            ],
            [
                'user' => $budi,
                'application' => $budiApplication,
                'work_date' => '2026-11-23',
                'start_time' => '16:00',
                'end_time' => '20:00',
                'duration_hours' => 4,
                'activity_description' => 'Menyiapkan bahan bar, membuat minuman pesanan pelanggan, dan membersihkan peralatan setelah shift.',
                'evidence_path' => null,
                'evidence_name' => null,
                'status' => 'verified',
                'merchant_note' => 'Aktivitas sesuai dengan pekerjaan pada shift ini.',
                'verified_by' => $merchantUser->id,
                'verified_at' => now()->subDays(2),
            ],
            [
                'user' => $nadia,
                'application' => $nadiaApplication,
                'work_date' => '2026-11-24',
                'start_time' => '08:00',
                'end_time' => '12:00',
                'duration_hours' => 4,
                'activity_description' => 'Membuka kedai pagi, menyiapkan area pelanggan, membuat minuman, dan merapikan meja setelah pelanggan pulang.',
                'evidence_path' => $nadiaEvidencePath,
                'evidence_name' => 'bukti-shift-nadia.pdf',
                'status' => 'pending',
                'merchant_note' => null,
                'verified_by' => null,
                'verified_at' => null,
            ],
        ];

        foreach ($logbooks as $logbook) {
            WorkLogbook::updateOrCreate(
                [
                    'user_id' => $logbook['user']->id,
                    'merchant_id' => $merchantUser->id,
                    'work_date' => $logbook['work_date'],
                    'start_time' => $logbook['start_time'],
                ],
                [
                    'job_application_id' => $logbook['application']->id,
                    'job_title' => $job->title,
                    'merchant_name' => $profile->merchant_name,
                    'merchant_location' => $job->location,
                    'end_time' => $logbook['end_time'],
                    'duration_hours' => $logbook['duration_hours'],
                    'activity_description' => $logbook['activity_description'],
                    'evidence_path' => $logbook['evidence_path'],
                    'evidence_name' => $logbook['evidence_name'],
                    'status' => $logbook['status'],
                    'merchant_note' => $logbook['merchant_note'],
                    'verified_by' => $logbook['verified_by'],
                    'verified_at' => $logbook['verified_at'],
                ]
            );
        }

        // Tambahan riwayat pekerjaan selesai untuk Budi agar rank level 2
        // (minimal 3 pekerjaan part-time terverifikasi) dapat diraih saat seeding.
        $extraJobs = [
            [
                'title' => 'Pramusaji Part-Time (Demo Rank)',
                'schedule' => 'Selasa & Kamis · 08.00–12.00',
                'work_date' => '2026-10-06',
            ],
            [
                'title' => 'Staf Kebersihan Part-Time (Demo Rank)',
                'schedule' => 'Sabtu · 07.00–11.00',
                'work_date' => '2026-10-10',
            ],
        ];

        foreach ($extraJobs as $index => $extra) {
            $extraJob = JobPost::updateOrCreate(
                [
                    'merchant_profile_id' => $profile->id,
                    'title' => $extra['title'],
                ],
                [
                    'category' => 'Food & Beverage',
                    'subcategory' => 'Pramusaji',
                    'schedule' => $extra['schedule'],
                    'location' => $job->location,
                    'wage' => 'Rp23.000/jam',
                    'quota' => 1,
                    'description' => 'Lowongan demo untuk melengkapi riwayat pekerjaan part-time mahasiswa.',
                    'status' => 'archived',
                ]
            );

            $extraApplication = JobApplication::updateOrCreate(
                [
                    'job_post_id' => $extraJob->id,
                    'user_id' => $budi->id,
                ],
                [
                    'status' => 'accepted',
                    'merchant_note' => 'Pekerjaan demo telah diselesaikan dengan baik.',
                    'motivation' => 'Melengkapi pengalaman kerja part-time untuk evaluasi rank.',
                ]
            );

            WorkLogbook::updateOrCreate(
                [
                    'user_id' => $budi->id,
                    'merchant_id' => $merchantUser->id,
                    'work_date' => $extra['work_date'],
                    'start_time' => '08:00',
                ],
                [
                    'job_application_id' => $extraApplication->id,
                    'job_title' => $extraJob->title,
                    'merchant_name' => $profile->merchant_name,
                    'merchant_location' => $job->location,
                    'end_time' => '12:00',
                    'duration_hours' => 4,
                    'activity_description' => 'Menyelesaikan pekerjaan demo part-time sebagai bagian dari riwayat kerja terverifikasi.',
                    'evidence_path' => null,
                    'evidence_name' => null,
                    'status' => 'verified',
                    'merchant_note' => 'Aktivitas sesuai dan pekerjaan telah selesai.',
                    'verified_by' => $merchantUser->id,
                    'verified_at' => now()->subDays(20 + $index),
                ]
            );
        }

        // Pastikan pekerjaan aktif utama Budi tetap Kopi Sela (bukan job demo).
        $budiApplication->touch();

        $this->command?->info('WorkLogbookSeeder: Kopi Sela, lowongan barista, dan logbook demo berhasil disiapkan.');
    }

    private function pdfContent(string $title): string
    {
        $text = str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $title);

        return "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length " . (46 + strlen($text)) . ">>stream\nBT /F1 18 Tf 72 720 Td ({$text}) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF";
    }
}
