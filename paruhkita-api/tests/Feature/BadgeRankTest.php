<?php

namespace Tests\Feature;

use App\Models\Badge;
use App\Models\JobApplication;
use App\Models\MerchantProfile;
use App\Models\User;
use App\Models\WorkLogbook;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BadgeRankTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_rank_badge_with_automatic_label(): void
    {
        $admin = $this->createUser('Admin ParuhKita', 'admin.rank@test.local', 'admin');

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/badges', [
                'name' => 'Konsisten',
                'description' => 'Menyelesaikan tiga pekerjaan part-time.',
                'tier_level' => 2,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 3,
                'color' => '#059669',
                'icon_name' => 'star',
                'criteria_label' => 'Label bebas yang harus diabaikan',
            ])
            ->assertCreated()
            ->assertJsonPath('data.tier_level', 2)
            ->assertJsonPath('data.color', '#059669')
            ->assertJsonPath('data.icon_name', 'star')
            ->assertJsonPath('data.criteria_label', 'Menyelesaikan 3 pekerjaan part-time');

        $this->assertDatabaseHas('badges', [
            'name' => 'Konsisten',
            'tier_level' => 2,
            'criteria_type' => 'completed_part_times',
            'criteria_target' => 3,
            'color' => '#059669',
            'icon_name' => 'star',
            'criteria_label' => 'Menyelesaikan 3 pekerjaan part-time',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/badges')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Konsisten')
            ->assertJsonPath('data.0.tier_level', 2)
            ->assertJsonPath('data.0.user_badges_count', 0);
    }

    public function test_admin_badge_validation_rejects_duplicate_tier_and_legacy_criteria(): void
    {
        $admin = $this->createUser('Admin ParuhKita', 'admin.rank2@test.local', 'admin');

        Badge::create([
            'name' => 'Pejuang Tangguh',
            'description' => 'Rank pertama.',
            'tier_level' => 1,
            'criteria_type' => 'completed_part_times',
            'criteria_target' => 1,
            'criteria_label' => 'Menyelesaikan 1 pekerjaan part-time',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/badges', [
                'name' => 'Rank Duplikat',
                'description' => 'Tingkatan yang sama.',
                'tier_level' => 1,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 2,
                'color' => '#2563EB',
                'icon_name' => 'award',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['tier_level']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/badges', [
                'name' => 'Rank Legacy',
                'description' => 'Kriteria lama tidak boleh dipakai admin.',
                'tier_level' => 2,
                'criteria_type' => 'verified_shifts',
                'criteria_target' => 1,
                'color' => '#059669',
                'icon_name' => 'star',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['criteria_type']);
    }

    public function test_admin_badge_validation_requires_hex_color(): void
    {
        $admin = $this->createUser('Admin ParuhKita', 'admin.badge-color@test.local', 'admin');

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/badges', [
                'name' => 'Warna Tidak Valid',
                'description' => 'Badge dengan kode warna yang tidak valid.',
                'tier_level' => 1,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 1,
                'color' => 'blue',
                'icon_name' => 'award',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['color']);
    }

    public function test_student_badges_return_current_rank_and_stats_and_upgrade_rank(): void
    {
        $merchant = $this->createUser('Kopi Sela', 'merchant.rank@test.local', 'merchant');
        $profile = MerchantProfile::create([
            'user_id' => $merchant->id,
            'merchant_name' => 'Kopi Sela',
            'category' => 'Kafe & Coffee Shop',
            'address' => 'Jl. Gejayan No. 21, Yogyakarta',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);
        $student = $this->createUser('Budi Santoso', 'student.rank@test.local', 'mahasiswa');

        $levelOne = Badge::create([
            'name' => 'Pejuang Tangguh',
            'description' => 'Rank pertama.',
            'tier_level' => 1,
            'criteria_type' => 'completed_part_times',
            'criteria_target' => 1,
            'criteria_label' => 'Menyelesaikan 1 pekerjaan part-time',
        ]);
        $levelTwo = Badge::create([
            'name' => 'Konsisten',
            'description' => 'Rank kedua.',
            'tier_level' => 2,
            'criteria_type' => 'completed_part_times',
            'criteria_target' => 3,
            'criteria_label' => 'Menyelesaikan 3 pekerjaan part-time',
        ]);

        $this->createCompletedPartTime($student, $profile, $merchant, 'Barista Sore', '2026-11-01');

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/badges')
            ->assertOk()
            ->assertJsonPath('data.current_rank.id', $levelOne->id)
            ->assertJsonPath('data.current_rank.name', 'Pejuang Tangguh')
            ->assertJsonPath('data.current_rank.tier_level', 1)
            ->assertJsonPath('data.badge_stats.completed_part_times', 1)
            ->assertJsonPath('data.badge_stats.total_applications', 1)
            ->assertJsonPath('data.earned_count', 1);

        $this->assertDatabaseHas('user_badges', [
            'user_id' => $student->id,
            'badge_id' => $levelOne->id,
        ]);

        $this->createCompletedPartTime($student, $profile, $merchant, 'Kasir Pagi', '2026-11-02');
        $this->createCompletedPartTime($student, $profile, $merchant, 'Pramusaji Siang', '2026-11-03');

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/badges')
            ->assertOk()
            ->assertJsonPath('data.current_rank.id', $levelTwo->id)
            ->assertJsonPath('data.current_rank.name', 'Konsisten')
            ->assertJsonPath('data.current_rank.tier_level', 2)
            ->assertJsonPath('data.badge_stats.completed_part_times', 3)
            ->assertJsonPath('data.badge_stats.total_applications', 3)
            ->assertJsonPath('data.earned_count', 2);
    }

    public function test_profile_and_auth_me_include_rank_and_badge_stats(): void
    {
        $merchant = $this->createUser('Kopi Sela', 'merchant.profile.rank@test.local', 'merchant');
        $profile = MerchantProfile::create([
            'user_id' => $merchant->id,
            'merchant_name' => 'Kopi Sela',
            'category' => 'Kafe & Coffee Shop',
            'address' => 'Jl. Gejayan No. 21, Yogyakarta',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);
        $student = $this->createUser('Budi Santoso', 'student.profile.rank@test.local', 'mahasiswa');

        Badge::create([
            'name' => 'Pejuang Tangguh',
            'description' => 'Rank pertama.',
            'tier_level' => 1,
            'criteria_type' => 'completed_part_times',
            'criteria_target' => 1,
            'criteria_label' => 'Menyelesaikan 1 pekerjaan part-time',
        ]);

        $this->createCompletedPartTime($student, $profile, $merchant, 'Barista Sore', '2026-11-01');

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('data.current_rank.name', 'Pejuang Tangguh')
            ->assertJsonPath('data.current_rank.tier_level', 1)
            ->assertJsonPath('data.badge_stats.completed_part_times', 1)
            ->assertJsonPath('data.badge_stats.total_applications', 1);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.current_rank.name', 'Pejuang Tangguh')
            ->assertJsonPath('data.current_rank.tier_level', 1)
            ->assertJsonPath('data.badge_stats.completed_part_times', 1)
            ->assertJsonPath('data.badge_stats.total_applications', 1);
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

    private function createCompletedPartTime(
        User $student,
        MerchantProfile $profile,
        User $merchant,
        string $title,
        string $workDate
    ): JobApplication {
        $job = $profile->jobPosts()->create([
            'title' => $title,
            'category' => 'Food & Beverage',
            'subcategory' => 'Barista',
            'schedule' => 'Senin, Rabu, Jumat · 16.00–20.00',
            'location' => 'Jl. Gejayan No. 21, Yogyakarta',
            'wage' => 'Rp25.000/jam',
            'quota' => 1,
            'status' => 'active',
        ]);

        $application = JobApplication::create([
            'job_post_id' => $job->id,
            'user_id' => $student->id,
            'status' => 'accepted',
        ]);

        WorkLogbook::create([
            'user_id' => $student->id,
            'merchant_id' => $merchant->id,
            'job_application_id' => $application->id,
            'job_title' => $job->title,
            'merchant_name' => $profile->merchant_name,
            'merchant_location' => $job->location,
            'work_date' => $workDate,
            'start_time' => '16:00',
            'end_time' => '20:00',
            'duration_hours' => 4,
            'activity_description' => 'Menyelesaikan pekerjaan part-time dengan baik.',
            'status' => 'verified',
            'verified_by' => $merchant->id,
            'verified_at' => now()->subDay(),
        ]);

        return $application;
    }
}
