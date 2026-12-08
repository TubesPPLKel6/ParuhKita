<?php

namespace Database\Seeders;

use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\StudentAvailability;
use App\Models\User;
use App\Models\WorkLogbook;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class MarketplaceDemoSeeder extends Seeder
{
    public function run(): void
    {
        $merchant = User::where('email', 'merchant@paruhkita.test')->firstOrFail();
        $profile = $merchant->merchantProfile()->firstOrFail();

        $jobs = [];
        foreach ([
            [
                'title' => 'Barista Paruh Waktu',
                'category' => 'Food & Beverage',
                'subcategory' => 'Barista',
                'schedule' => 'Senin, Rabu, Jumat · 16.00–20.00',
                'location' => 'Jl. Kaliurang, Yogyakarta',
                'wage' => 'Rp25.000/jam',
                'quota' => 2,
                'description' => 'Menyiapkan minuman, melayani pelanggan, dan menjaga kebersihan area kerja.',
            ],
            [
                'title' => 'Pramusaji Akhir Pekan',
                'category' => 'Food & Beverage',
                'subcategory' => 'Pramusaji',
                'schedule' => 'Sabtu-Minggu · 08.00–13.00',
                'location' => 'Jl. Kaliurang, Yogyakarta',
                'wage' => 'Rp23.000/jam',
                'quota' => 2,
                'description' => 'Membantu pelayanan pelanggan dan menyiapkan area makan.',
            ],
            [
                'title' => 'Admin Media Sosial',
                'category' => 'Kreatif & Digital',
                'subcategory' => 'Admin Media Sosial',
                'schedule' => 'Senin-Jumat · 13.00–17.00',
                'location' => 'Jl. Kaliurang, Yogyakarta',
                'wage' => 'Rp22.000/jam',
                'quota' => 3,
                'description' => 'Membuat jadwal konten, membalas pesan pelanggan, dan membantu promosi menu.',
            ],
            [
                'title' => 'Kasir Akhir Pekan',
                'category' => 'Retail',
                'subcategory' => 'Kasir',
                'schedule' => 'Sabtu-Minggu · 10.00–16.00',
                'location' => 'Jl. Kaliurang, Yogyakarta',
                'wage' => 'Rp24.000/jam',
                'quota' => 3,
                'description' => 'Melayani transaksi, mencatat pesanan, dan membantu operasional outlet.',
            ],
        ] as $jobData) {
            $jobs[$jobData['title']] = $profile->jobPosts()->firstOrCreate(
                ['title' => $jobData['title']],
                $jobData + [
                    'status' => 'active',
                    'application_deadline' => now()->addDays(30)->toDateString(),
                ]
            );
        }

        $students = [
            [
                'name' => 'Eka Pratama',
                'email' => 'eka.demo@paruhkita.test',
                'university' => 'Universitas Gadjah Mada',
                'major' => 'Manajemen',
                'gpa' => 3.62,
                'job' => 'Barista Paruh Waktu',
                'status' => 'pending',
                'note' => null,
                'skills' => ['Komunikasi', 'Pelayanan Pelanggan'],
            ],
            [
                'name' => 'Siti Rahmawati',
                'email' => 'siti.demo@paruhkita.test',
                'university' => 'Universitas Negeri Yogyakarta',
                'major' => 'Pendidikan Ekonomi',
                'gpa' => 3.71,
                'job' => 'Barista Paruh Waktu',
                'status' => 'reviewing',
                'note' => 'Dokumen sedang ditinjau oleh merchant.',
                'skills' => ['Kasir', 'Pelayanan Pelanggan'],
            ],
            [
                'name' => 'Rina Maharani',
                'email' => 'rina.demo@paruhkita.test',
                'university' => 'Universitas Islam Indonesia',
                'major' => 'Manajemen',
                'gpa' => 3.80,
                'job' => 'Pramusaji Akhir Pekan',
                'status' => 'accepted',
                'note' => 'Diterima dan sudah mulai menjalani shift.',
                'skills' => ['Pelayanan Pelanggan', 'Kerja Tim'],
            ],
            [
                'name' => 'Maya Anindya',
                'email' => 'maya.demo@paruhkita.test',
                'university' => 'Universitas Gadjah Mada',
                'major' => 'Ilmu Komunikasi',
                'gpa' => 3.75,
                'job' => 'Admin Media Sosial',
                'status' => 'interview',
                'note' => 'Lolos seleksi awal dan menunggu wawancara.',
                'skills' => ['Canva', 'Media Sosial'],
            ],
            [
                'name' => 'Bagas Setiawan',
                'email' => 'bagas.demo@paruhkita.test',
                'university' => 'Universitas Teknologi Yogyakarta',
                'major' => 'Akuntansi',
                'gpa' => 3.48,
                'job' => 'Kasir Akhir Pekan',
                'status' => 'trial',
                'note' => 'Sedang mengikuti masa percobaan.',
                'skills' => ['Kasir', 'Microsoft Excel'],
            ],
            [
                'name' => 'Putri Lestari',
                'email' => 'putri.demo@paruhkita.test',
                'university' => 'Universitas Ahmad Dahlan',
                'major' => 'Manajemen',
                'gpa' => 3.55,
                'job' => 'Kasir Akhir Pekan',
                'status' => 'rejected',
                'note' => 'Saat ini jadwal yang tersedia belum sesuai dengan kebutuhan posisi.',
                'skills' => ['Komunikasi', 'Administrasi'],
            ],
        ];

        foreach ($students as $studentData) {
            $student = User::firstOrCreate(
                ['email' => $studentData['email']],
                [
                    'name' => $studentData['name'],
                    'password' => Hash::make('password123'),
                    'role' => 'mahasiswa',
                    'phone' => '081200000000',
                ]
            );

            $student->studentProfile()->firstOrCreate(
                ['user_id' => $student->id],
                [
                    'phone' => $student->phone,
                    'bio' => 'Mahasiswa aktif yang mencari pengalaman kerja paruh waktu.',
                    'university' => $studentData['university'],
                    'faculty' => 'Ekonomi dan Bisnis',
                    'major' => $studentData['major'],
                    'degree_level' => 'S1',
                    'entry_year' => 2023,
                    'graduation_year' => 2027,
                    'is_currently_studying' => true,
                    'gpa' => $studentData['gpa'],
                    'is_profile_public' => true,
                ]
            );

            foreach ($studentData['skills'] as $skill) {
                $student->studentSkills()->firstOrCreate(['skill_name' => $skill]);
            }

            $this->ensureAvailability($student);

            $application = JobApplication::updateOrCreate(
                [
                    'job_post_id' => $jobs[$studentData['job']]->id,
                    'user_id' => $student->id,
                ],
                [
                    'status' => $studentData['status'],
                    'merchant_note' => $studentData['note'],
                    'motivation' => 'Saya tertarik dengan posisi ini dan ingin mengembangkan pengalaman kerja sambil kuliah.',
                    'completed_at' => null,
                ]
            );

            if ($studentData['status'] === 'accepted') {
                WorkLogbook::updateOrCreate(
                    [
                        'job_application_id' => $application->id,
                        'activity_description' => 'Menjalani shift kerja awal dan mempelajari alur pelayanan.',
                    ],
                    [
                        'user_id' => $student->id,
                        'merchant_id' => $merchant->id,
                        'job_title' => $jobs[$studentData['job']]->title,
                        'merchant_name' => $profile->merchant_name,
                        'merchant_location' => $jobs[$studentData['job']]->location,
                        'work_date' => now()->subDay()->toDateString(),
                        'start_time' => '08:00',
                        'end_time' => '13:00',
                        'duration_hours' => 5,
                        'status' => 'pending',
                        'merchant_note' => null,
                        'verified_by' => null,
                        'verified_at' => null,
                    ]
                );
            }
        }

        $this->command?->info('Data demo marketplace siap: 4 lowongan, lamaran berbagai tahap, dan pekerjaan aktif.');
    }

    private function ensureAvailability(User $student): void
    {
        if ($student->studentAvailabilities()->exists()) {
            return;
        }

        foreach ([
            ['day_of_week' => 'Senin', 'start_time' => '16:00', 'end_time' => '20:00'],
            ['day_of_week' => 'Rabu', 'start_time' => '16:00', 'end_time' => '20:00'],
            ['day_of_week' => 'Sabtu', 'start_time' => '08:00', 'end_time' => '16:00'],
        ] as $availability) {
            StudentAvailability::create($availability + [
                'user_id' => $student->id,
                'hours_per_day' => 4,
            ]);
        }
    }
}
