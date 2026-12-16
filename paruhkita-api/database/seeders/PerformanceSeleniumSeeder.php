<?php

namespace Database\Seeders;

use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\PerformanceEvaluation;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Data uji khusus Selenium untuk TUB-176 (Rating & Catatan Kinerja).
 *
 * Seeder ini idempotent: setiap kali dijalankan, evaluasi untuk 9 lamaran
 * khusus Selenium dihapus lalu dibuat ulang. Dengan begitu suite Selenium
 * dapat dijalankan berulang tanpa kehabisan pekerja yang belum dinilai
 * (penilaian published memang tidak boleh dihapus lewat API).
 *
 * Setiap test case merchant memakai mahasiswa yang berbeda agar test case
 * dapat dijalankan satu per satu tanpa saling memengaruhi urutan:
 *   01          -> TC.WEV.001.001 (publish)
 *   02          -> TC.WEV.001.004 (draf)
 *   03          -> TC.WEV.001.005 (rating 1)
 *   04          -> TC.WEV.001.006 (rating 5)
 *   05          -> TC.WEV.001.007 (opsi rating)
 *   06          -> TC.WEV.001.002 & 001.003 (validasi negatif)
 *   07          -> TC.WEV.001.008 (ubah draf lalu publish)
 *   08          -> TC.WEV.002.001 (hapus draf)
 *   09          -> TC.WEV.003.001 (published, read-only mahasiswa)
 */
class PerformanceSeleniumSeeder extends Seeder
{
    public const JOB_TITLE = 'Selenium Performance Evaluation';

    public const STUDENT_PREFIX = 'Selenium Perf ';

    public const READ_ONLY_STUDENT_EMAIL = 'selenium.perf.09@paruhkita.test';

    public const READ_ONLY_NOTE = 'SELENIUM READ ONLY: Disiplin, tepat waktu, dan komunikatif selama masa kerja.';

    public function run(): void
    {
        $merchant = User::where('email', 'merchant@paruhkita.test')->firstOrFail();
        $profile = $merchant->merchantProfile;

        if ($profile === null) {
            $this->command?->error('Profil merchant@paruhkita.test tidak ditemukan. Jalankan DatabaseSeeder dulu.');

            return;
        }

        // Pastikan merchant terverifikasi agar endpoint penilaian dapat diakses.
        $profile->update([
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);

        $job = JobPost::updateOrCreate(
            [
                'merchant_profile_id' => $profile->id,
                'title' => self::JOB_TITLE,
            ],
            [
                'category' => 'Food & Beverage',
                'subcategory' => 'Barista',
                'schedule' => 'Senin - Jumat · 08.00–12.00',
                'location' => 'Jl. Kaliurang, Yogyakarta',
                'wage' => 'Rp25.000/jam',
                'quota' => '99',
                'description' => 'Lowongan khusus pengujian otomatis fitur rating dan catatan kinerja.',
                'responsibilities' => 'Data uji Selenium TUB-176.',
                'qualifications' => 'Data uji Selenium TUB-176.',
                'status' => 'active',
            ]
        );

        $students = [];
        foreach (range(1, 9) as $index) {
            $email = sprintf('selenium.perf.%02d@paruhkita.test', $index);
            $name = self::STUDENT_PREFIX . sprintf('%02d', $index);

            $student = User::updateOrCreate(
                ['email' => $email],
                [
                    'name' => $name,
                    'password' => Hash::make('password123'),
                    'role' => 'mahasiswa',
                    'account_status' => 'active',
                ]
            );

            $student->studentProfile()->updateOrCreate(
                ['user_id' => $student->id],
                [
                    'phone' => '0812000011' . $index,
                    'bio' => 'Mahasiswa data uji otomatis TUB-176.',
                    'university' => 'Universitas Selenium Indonesia',
                    'faculty' => 'Fakultas Pengujian',
                    'major' => 'Sistem Informasi',
                    'degree_level' => 'S1',
                    'entry_year' => 2023,
                    'graduation_year' => 2027,
                    'is_currently_studying' => true,
                    'gpa' => 3.60,
                    'is_profile_public' => true,
                    'is_verified' => true,
                    'verification_status' => 'approved',
                    'verification_submitted_at' => now(),
                    'verified_at' => now(),
                ]
            );

            $students[$index] = $student;
        }

        $applications = [];
        foreach ($students as $index => $student) {
            $applications[$index] = JobApplication::updateOrCreate(
                [
                    'job_post_id' => $job->id,
                    'user_id' => $student->id,
                ],
                [
                    'status' => 'accepted',
                    'completed_at' => now(),
                    'merchant_note' => 'Data uji otomatis TUB-176.',
                    'motivation' => 'Saya melamar untuk keperluan pengujian otomatis fitur penilaian kinerja.',
                ]
            );
        }

        // Reset evaluasi khusus data uji agar suite repeatable.
        PerformanceEvaluation::whereIn(
            'job_application_id',
            collect($applications)->pluck('id')->all()
        )->delete();

        // Student 09: evaluasi published untuk pengujian halaman mahasiswa (read-only).
        PerformanceEvaluation::create([
            'merchant_profile_id' => $profile->id,
            'job_application_id' => $applications[9]->id,
            'student_user_id' => $students[9]->id,
            'rating' => 4,
            'note' => self::READ_ONLY_NOTE,
            'status' => PerformanceEvaluation::STATUS_PUBLISHED,
            'published_at' => now(),
        ]);

        $this->command?->info('Seeder performa Selenium selesai: 9 pekerja selesai (1 published untuk read-only).');
    }
}
