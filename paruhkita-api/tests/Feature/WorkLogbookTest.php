<?php

namespace Tests\Feature;

use App\Models\Badge;
use App\Models\JobApplication;
use App\Models\User;
use App\Models\WorkLogbook;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WorkLogbookTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_create_list_update_and_delete_logbook(): void
    {
        Storage::fake('public');
        [$student, $merchant, $job] = $this->createAcceptedJob();

        $create = $this->actingAs($student, 'sanctum')->postJson('/api/v1/student/logbooks', [
            'work_date' => '2026-11-24',
            'start_time' => '16:00',
            'end_time' => '20:00',
            'activity_description' => 'Membuka shift sore dan melayani pesanan pelanggan.',
            'evidence' => UploadedFile::fake()->create('bukti-shift.pdf', 100, 'application/pdf'),
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.status_label', 'Menunggu Verifikasi')
            ->assertJsonPath('data.duration_hours', 4)
            ->assertJsonPath('data.duration_label', '4 jam')
            ->assertJsonPath('data.time_range_label', '16.00 – 20.00')
            ->assertJsonPath('data.evidence_name', 'bukti-shift.pdf');

        $logbookId = $create->json('data.id');
        $this->assertDatabaseHas('work_logbooks', [
            'id' => $logbookId,
            'user_id' => $student->id,
            'merchant_id' => $merchant->id,
            'job_application_id' => $job->id,
            'status' => 'pending',
        ]);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/logbooks')
            ->assertOk()
            ->assertJsonPath('data.active_job.merchant_name', 'Kopi Sela')
            ->assertJsonPath('data.active_job.job_title', 'Barista Part-Time')
            ->assertJsonCount(1, 'data.logbooks')
            ->assertJsonPath('data.logbooks.0.id', $logbookId);

        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/student/logbooks/{$logbookId}", [
                'work_date' => '2026-11-25',
                'start_time' => '17:00',
                'end_time' => '21:00',
                'activity_description' => 'Menyiapkan bahan bar dan menutup area kerja dengan rapi.',
            ])
            ->assertOk()
            ->assertJsonPath('data.work_date', '2026-11-25')
            ->assertJsonPath('data.duration_label', '4 jam');

        $this->actingAs($student, 'sanctum')
            ->deleteJson("/api/v1/student/logbooks/{$logbookId}")
            ->assertOk();

        $this->assertDatabaseMissing('work_logbooks', ['id' => $logbookId]);
    }

    public function test_merchant_can_verify_award_badge_and_request_revision(): void
    {
        Storage::fake('public');
        [$student, $merchant] = $this->createAcceptedJob();

        $shiftBadge = Badge::create([
            'name' => '1 Shift Terverifikasi',
            'description' => 'Menyelesaikan 1 shift terverifikasi.',
            'criteria_type' => 'verified_shifts',
            'criteria_target' => 1,
            'criteria_label' => 'Minimal 1 shift terverifikasi',
        ]);
        $hoursBadge = Badge::create([
            'name' => '4 Jam Kerja',
            'description' => 'Mengumpulkan 4 jam kerja terverifikasi.',
            'criteria_type' => 'verified_hours',
            'criteria_target' => 4,
            'criteria_label' => 'Minimal 4 jam terverifikasi',
        ]);

        $logbook = $this->makeLogbook($student, $merchant);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/logbooks')
            ->assertOk()
            ->assertJsonPath('data.summary.pending', 1)
            ->assertJsonPath('data.logbooks.0.student_name', $student->name);

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/logbooks/{$logbook->id}/verify", [
                'merchant_note' => 'Aktivitas sudah sesuai.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'verified')
            ->assertJsonPath('data.status_label', 'Terverifikasi')
            ->assertJsonPath('data.verified_by_name', $merchant->name)
            ->assertJsonCount(2, 'awarded_badges');

        $this->assertDatabaseHas('work_logbooks', [
            'id' => $logbook->id,
            'status' => 'verified',
            'verified_by' => $merchant->id,
        ]);
        $this->assertDatabaseHas('user_badges', ['user_id' => $student->id, 'badge_id' => $shiftBadge->id]);
        $this->assertDatabaseHas('user_badges', ['user_id' => $student->id, 'badge_id' => $hoursBadge->id]);

        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/student/logbooks/{$logbook->id}", [
                'work_date' => '2026-11-24',
                'start_time' => '16:00',
                'end_time' => '20:00',
                'activity_description' => 'Percobaan mengubah logbook yang sudah terverifikasi.',
            ])
            ->assertStatus(422);

        $revisionLogbook = $this->makeLogbook($student, $merchant, ['work_date' => '2026-11-25']);

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/logbooks/{$revisionLogbook->id}/request-revision", [])
            ->assertStatus(422);

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/logbooks/{$revisionLogbook->id}/request-revision", [
                'merchant_note' => 'Mohon lengkapi uraian aktivitas shift.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'revision_requested')
            ->assertJsonPath('data.status_label', 'Perlu Revisi');

        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/student/logbooks/{$revisionLogbook->id}", [
                'work_date' => '2026-11-25',
                'start_time' => '16:00',
                'end_time' => '20:00',
                'activity_description' => 'Uraian aktivitas sudah dilengkapi sesuai catatan merchant.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.merchant_note', null);
    }

    private function createAcceptedJob(): array
    {
        $merchant = User::create([
            'name' => 'Kopi Sela',
            'email' => 'merchant.logbook@test.local',
            'password' => Hash::make('password123'),
            'role' => 'merchant',
        ]);

        $profile = $merchant->merchantProfile()->create([
            'merchant_name' => 'Kopi Sela',
            'category' => 'Kafe & Coffee Shop',
            'address' => 'Jl. Gejayan No. 21, Yogyakarta',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);

        $job = $profile->jobPosts()->create([
            'title' => 'Barista Part-Time',
            'category' => 'Food & Beverage',
            'subcategory' => 'Barista',
            'schedule' => 'Senin, Rabu, Jumat · 16.00–20.00',
            'location' => 'Jl. Gejayan No. 21, Yogyakarta',
            'wage' => 'Rp25.000/jam',
            'quota' => 2,
            'status' => 'active',
        ]);

        $student = User::create([
            'name' => 'Budi Santoso',
            'email' => 'student.logbook@test.local',
            'password' => Hash::make('password123'),
            'role' => 'mahasiswa',
        ]);

        $application = JobApplication::create([
            'job_post_id' => $job->id,
            'user_id' => $student->id,
            'status' => 'accepted',
        ]);

        return [$student, $merchant, $application];
    }

    private function makeLogbook(User $student, User $merchant, array $overrides = []): WorkLogbook
    {
        $application = JobApplication::query()
            ->where('user_id', $student->id)
            ->where('status', 'accepted')
            ->firstOrFail();

        return WorkLogbook::create(array_merge([
            'user_id' => $student->id,
            'merchant_id' => $merchant->id,
            'job_application_id' => $application->id,
            'job_title' => 'Barista Part-Time',
            'merchant_name' => 'Kopi Sela',
            'merchant_location' => 'Jl. Gejayan No. 21, Yogyakarta',
            'work_date' => '2026-11-24',
            'start_time' => '16:00',
            'end_time' => '20:00',
            'duration_hours' => 4,
            'activity_description' => 'Membuka shift sore dan melayani pesanan pelanggan.',
            'status' => 'pending',
        ], $overrides));
    }
}
