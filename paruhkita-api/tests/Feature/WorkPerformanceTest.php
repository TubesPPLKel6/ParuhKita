<?php

namespace Tests\Feature;

use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\MerchantProfile;
use App\Models\PerformanceEvaluation;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class WorkPerformanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_merchant_can_view_workers_and_mark_a_job_as_completed(): void
    {
        [$merchant, $profile] = $this->createMerchant('history-merchant@test.local', 'Kopi Sela');
        $student = $this->createStudent('Budi Santoso', 'budi-history@test.local');
        $job = $this->createJob($profile, 'Barista Paruh Waktu');
        $application = $this->makeApplication($job, $student, 'accepted');

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/work-history')
            ->assertOk()
            ->assertJsonPath('data.summary.active', 1)
            ->assertJsonPath('data.summary.completed', 0)
            ->assertJsonPath('data.workers.0.work_status', 'active');

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$application->id}/complete")
            ->assertOk()
            ->assertJsonPath('data.work_status', 'completed');

        $this->assertNotNull($application->fresh()->completed_at);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/work-history?status=completed')
            ->assertOk()
            ->assertJsonPath('data.summary.completed', 1)
            ->assertJsonPath('data.workers.0.work_status', 'completed');

        [$otherMerchant] = $this->createMerchant('other-history@test.local', 'Toko Lain');
        $this->actingAs($otherMerchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$application->id}/complete")
            ->assertNotFound();

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/merchant/work-history')
            ->assertForbidden();
    }

    public function test_merchant_can_save_draft_publish_edit_and_view_evaluation_history(): void
    {
        [$merchant, $profile] = $this->createMerchant('eval-merchant@test.local', 'Kedai Evaluasi');
        $student = $this->createStudent('Sinta Maharani', 'sinta-eval@test.local');
        $job = $this->createJob($profile, 'Kasir Akhir Pekan');
        $application = $this->makeApplication($job, $student, 'accepted', now()->subDay());

        // Semua kolom wajib diisi, baik untuk draf maupun publikasi.
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$application->id}/evaluation", [
                'rating' => '',
                'note' => '',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['rating', 'note', 'action']);

        $draft = $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$application->id}/evaluation", [
                'rating' => 4,
                'note' => 'Disiplin, ramah, dan cepat beradaptasi dengan pelanggan.',
                'action' => 'draft',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.is_editable', true)
            ->assertJsonPath('data.can_delete', true);

        $evaluationId = $draft->json('data.id');

        $this->assertDatabaseHas('performance_evaluations', [
            'id' => $evaluationId,
            'status' => PerformanceEvaluation::STATUS_DRAFT,
            'published_at' => null,
        ]);

        // Draf tidak boleh tampil pada riwayat mahasiswa.
        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/performance-history')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/performance-evaluations/{$evaluationId}", [
                'rating' => 5,
                'note' => 'Sangat komunikatif dan bertanggung jawab selama masa kerja.',
                'action' => 'publish',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.is_published', true)
            ->assertJsonPath('data.can_delete', false);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/performance-history')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.average_rating', 5)
            ->assertJsonPath('data.0.is_read_only', true)
            ->assertJsonPath('data.0.merchant.merchant_name', 'Kedai Evaluasi')
            ->assertJsonPath('data.0.job.title', 'Kasir Akhir Pekan');

        // Tidak boleh membuat penilaian kedua untuk pekerjaan yang sama.
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$application->id}/evaluation", [
                'rating' => 3,
                'note' => 'Percobaan penilaian kedua untuk pekerjaan yang sama.',
                'action' => 'draft',
            ])
            ->assertUnprocessable();

        // Penilaian terpublikasi tidak dapat dihapus, namun masih dapat diubah.
        $this->actingAs($merchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/performance-evaluations/{$evaluationId}")
            ->assertUnprocessable();

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/performance-evaluations/{$evaluationId}", [
                'rating' => 4,
                'note' => 'Revisi catatan: kinerja tetap baik, perlu sedikit peningkatan ketelitian.',
                'action' => 'publish',
            ])
            ->assertOk()
            ->assertJsonPath('data.rating', 4);
    }

    public function test_published_evaluation_is_locked_after_the_edit_window(): void
    {
        Carbon::setTestNow('2026-12-04 10:00:00');

        [$merchant, $profile] = $this->createMerchant('lock-merchant@test.local', 'Toko Terkunci');
        $student = $this->createStudent('Raka Pratama', 'raka-lock@test.local');
        $job = $this->createJob($profile, 'Pramuniaga');
        $application = $this->makeApplication($job, $student, 'accepted', now()->subDays(3));

        $evaluation = PerformanceEvaluation::create([
            'merchant_profile_id' => $profile->id,
            'job_application_id' => $application->id,
            'student_user_id' => $student->id,
            'rating' => 4,
            'note' => 'Kinerja baik dan kooperatif selama bertugas di toko.',
            'status' => PerformanceEvaluation::STATUS_PUBLISHED,
            'published_at' => now(),
        ]);

        Carbon::setTestNow(now()->addDays(8));

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/performance-evaluations/{$evaluation->id}", [
                'rating' => 1,
                'note' => 'Percobaan mengubah penilaian setelah batas waktu berakhir.',
                'action' => 'publish',
            ])
            ->assertUnprocessable();

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/work-history')
            ->assertOk()
            ->assertJsonPath('data.workers.0.evaluation.is_locked', true)
            ->assertJsonPath('data.workers.0.evaluation.is_editable', false);

        Carbon::setTestNow();
    }

    public function test_only_draft_evaluations_can_be_deleted_and_only_for_completed_jobs(): void
    {
        [$merchant, $profile] = $this->createMerchant('draft-merchant@test.local', 'Kedai Draf');
        $student = $this->createStudent('Dewi Lestari', 'dewi-draft@test.local');
        $job = $this->createJob($profile, 'Waitress');

        $activeApplication = $this->makeApplication($job, $student, 'accepted');

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$activeApplication->id}/evaluation", [
                'rating' => 5,
                'note' => 'Percobaan menilai pekerjaan yang belum ditandai selesai.',
                'action' => 'draft',
            ])
            ->assertUnprocessable();

        $activeApplication->update(['completed_at' => now()]);

        $draft = $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/work-history/{$activeApplication->id}/evaluation", [
                'rating' => 3,
                'note' => 'Catatan sementara untuk pekerjaan yang sudah selesai.',
                'action' => 'draft',
            ])
            ->assertCreated();

        $this->actingAs($merchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/performance-evaluations/{$draft->json('data.id')}")
            ->assertOk();

        $this->assertDatabaseMissing('performance_evaluations', ['id' => $draft->json('data.id')]);
    }

    public function test_another_merchant_cannot_manage_evaluation(): void
    {
        [$merchant, $profile] = $this->createMerchant('owner-eval@test.local', 'Merchant Pemilik');
        [$otherMerchant] = $this->createMerchant('other-eval@test.local', 'Merchant Lain');
        $student = $this->createStudent('Citra Dewi', 'citra-eval@test.local');
        $job = $this->createJob($profile, 'Barista');
        $application = $this->makeApplication($job, $student, 'accepted', now()->subDay());

        $evaluation = PerformanceEvaluation::create([
            'merchant_profile_id' => $profile->id,
            'job_application_id' => $application->id,
            'student_user_id' => $student->id,
            'rating' => 4,
            'note' => 'Catatan evaluasi milik merchant pemilik lowongan.',
            'status' => PerformanceEvaluation::STATUS_DRAFT,
        ]);

        $this->actingAs($otherMerchant, 'sanctum')
            ->putJson("/api/v1/merchant/performance-evaluations/{$evaluation->id}", [
                'rating' => 1,
                'note' => 'Percobaan mengubah penilaian milik merchant lain.',
                'action' => 'draft',
            ])
            ->assertForbidden();

        $this->actingAs($otherMerchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/performance-evaluations/{$evaluation->id}")
            ->assertForbidden();

        $this->getJson('/api/v1/student/performance-history')->assertForbidden();
    }

    /**
     * @return array{0: User, 1: MerchantProfile}
     */
    private function createMerchant(string $email, string $merchantName): array
    {
        $user = User::create([
            'name' => $merchantName,
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'merchant',
        ]);

        $profile = MerchantProfile::create([
            'user_id' => $user->id,
            'merchant_name' => $merchantName,
            'category' => 'F&B',
            'description' => 'Usaha demo',
            'phone' => '08123456789',
            'address' => 'Yogyakarta',
            'is_verified' => true,
        ]);

        return [$user, $profile];
    }

    private function createStudent(string $name, string $email): User
    {
        $user = User::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'mahasiswa',
        ]);

        StudentProfile::create([
            'user_id' => $user->id,
            'university' => 'Universitas Gadjah Mada',
            'faculty' => 'Sekolah Vokasi',
            'major' => 'Manajemen',
            'degree_level' => 'S1',
            'is_currently_studying' => true,
            'gpa' => 3.5,
            'is_profile_public' => true,
        ]);

        return $user;
    }

    private function createJob(MerchantProfile $profile, string $title): JobPost
    {
        return JobPost::create([
            'merchant_profile_id' => $profile->id,
            'title' => $title,
            'category' => 'Food & Beverage',
            'location' => 'Yogyakarta',
            'schedule' => 'Senin - Jumat, 09:00 - 14:00',
            'wage' => 'Rp 25.000/jam',
            'quota' => 2,
            'description' => 'Melayani pelanggan.',
            'status' => 'active',
        ]);
    }

    private function makeApplication(JobPost $job, User $student, string $status, ?Carbon $completedAt = null): JobApplication
    {
        return JobApplication::create([
            'job_post_id' => $job->id,
            'user_id' => $student->id,
            'status' => $status,
            'completed_at' => $completedAt,
        ]);
    }
}
