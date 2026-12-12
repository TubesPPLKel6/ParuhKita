<?php

namespace Tests\Feature;

use App\Models\Badge;
use App\Models\JobApplication;
use App\Models\MerchantProfile;
use App\Models\Notification;
use App\Models\User;
use App\Models\UserBadge;
use App\Services\BadgeAwardService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BadgeNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_awarding_badge_creates_student_notification(): void
    {
        $merchant = $this->createUser('Kopi Sela', 'merchant.notif@test.local', 'merchant');
        $profile = MerchantProfile::create([
            'user_id' => $merchant->id,
            'merchant_name' => 'Kopi Sela',
            'category' => 'Kafe & Coffee Shop',
            'address' => 'Jl. Gejayan No. 21, Yogyakarta',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);
        $student = $this->createUser('Budi Santoso', 'student.notif@test.local', 'mahasiswa');

        $job = $profile->jobPosts()->create([
            'title' => 'Barista Sore',
            'category' => 'Food & Beverage',
            'subcategory' => 'Barista',
            'schedule' => 'Senin, Rabu, Jumat · 16.00–20.00',
            'location' => 'Jl. Gejayan No. 21, Yogyakarta',
            'wage' => 'Rp25.000/jam',
            'quota' => 1,
            'status' => 'active',
        ]);

        JobApplication::create([
            'job_post_id' => $job->id,
            'user_id' => $student->id,
            'status' => 'pending',
        ]);

        $badge = Badge::create([
            'name' => 'Pemburu Peluang',
            'description' => 'Aktif melamar minimal satu lowongan.',
            'tier_level' => 1,
            'criteria_type' => 'total_applications',
            'criteria_target' => 1,
            'criteria_label' => 'Melamar minimal 1 lowongan',
            'color' => '#DC2626',
            'icon_name' => 'shield',
        ]);

        app(BadgeAwardService::class)->evaluateForStudent($student->id);

        $this->assertDatabaseHas('notifications', [
            'user_id' => $student->id,
            'type' => 'badge_awarded',
            'title' => 'Selamat! Badge Baru Diperoleh',
            'message' => 'Kamu berhasil mencapai tingkat badge "Pemburu Peluang" (Level 1).',
        ]);

        $this->assertDatabaseHas('user_badges', [
            'user_id' => $student->id,
            'badge_id' => $badge->id,
        ]);
    }

    public function test_admin_revoke_requires_reason_and_creates_notification(): void
    {
        $admin = $this->createUser('Admin ParuhKita', 'admin.notif@test.local', 'admin');
        $student = $this->createUser('Budi Santoso', 'student.revoke@test.local', 'mahasiswa');

        $badge = Badge::create([
            'name' => 'Pejuang Tangguh',
            'description' => 'Rank pertama.',
            'tier_level' => 1,
            'criteria_type' => 'completed_part_times',
            'criteria_target' => 1,
            'criteria_label' => 'Menyelesaikan 1 pekerjaan part-time',
            'color' => '#2563EB',
            'icon_name' => 'award',
        ]);

        $record = UserBadge::create([
            'user_id' => $student->id,
            'badge_id' => $badge->id,
            'awarded_at' => now(),
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/admin/badges/achievements/{$record->id}/revoke", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['reason']);

        $this->assertDatabaseHas('user_badges', ['id' => $record->id]);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/admin/badges/achievements/{$record->id}/revoke", [
                'reason' => 'Keliru',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('user_badges', ['id' => $record->id]);

        $this->assertDatabaseHas('notifications', [
            'user_id' => $student->id,
            'type' => 'badge_revoked',
            'title' => 'Pencapaian Badge Dibatalkan',
            'message' => 'Pencapaian badge "Pejuang Tangguh" dibatalkan oleh Admin. Alasan: Keliru',
        ]);
    }

    public function test_student_can_read_and_mark_own_badge_notifications_as_read(): void
    {
        $student = $this->createUser('Budi Santoso', 'student.inbox@test.local', 'mahasiswa');
        $otherStudent = $this->createUser('Siti Rahma', 'other.inbox@test.local', 'mahasiswa');
        $notification = Notification::create([
            'user_id' => $student->id,
            'type' => 'badge_awarded',
            'title' => 'Selamat! Badge Baru Diperoleh',
            'message' => 'Kamu berhasil mencapai tingkat badge "Pejuang Tangguh".',
        ]);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/notifications/inbox')
            ->assertOk()
            ->assertJsonPath('data.0.id', $notification->id)
            ->assertJsonPath('meta.unread_count', 1);

        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/notifications/inbox/{$notification->id}/read")
            ->assertOk();

        $this->assertDatabaseHas('notifications', [
            'id' => $notification->id,
            'user_id' => $student->id,
            'is_read' => true,
        ]);

        $this->actingAs($otherStudent, 'sanctum')
            ->patchJson("/api/v1/student/notifications/inbox/{$notification->id}/read")
            ->assertNotFound();
    }

    public function test_student_can_mark_all_own_notifications_as_read(): void
    {
        $student = $this->createUser('Budi Santoso', 'student.read-all@test.local', 'mahasiswa');
        $otherStudent = $this->createUser('Siti Rahma', 'other.read-all@test.local', 'mahasiswa');

        $notification = Notification::create([
            'user_id' => $student->id,
            'type' => 'badge_awarded',
            'title' => 'Badge baru',
            'message' => 'Kamu mendapatkan badge baru.',
        ]);
        $otherNotification = Notification::create([
            'user_id' => $otherStudent->id,
            'type' => 'badge_awarded',
            'title' => 'Badge baru',
            'message' => 'Kamu mendapatkan badge baru.',
        ]);

        $this->actingAs($student, 'sanctum')
            ->patchJson('/api/v1/student/notifications/inbox/read-all')
            ->assertOk()
            ->assertJsonPath('meta.updated_count', 1);

        $this->assertDatabaseHas('notifications', [
            'id' => $notification->id,
            'user_id' => $student->id,
            'is_read' => true,
        ]);
        $this->assertDatabaseHas('notifications', [
            'id' => $otherNotification->id,
            'user_id' => $otherStudent->id,
            'is_read' => false,
        ]);
    }

    private function createUser(string $name, string $email, string $role): User
    {
        return User::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }
}
