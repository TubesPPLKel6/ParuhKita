<?php

namespace Tests\Feature;

use App\Models\JobPost;
use App\Models\MerchantProfile;
use App\Models\ServiceOffer;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BlockedDiscoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_does_not_see_blocked_merchant_jobs_or_public_profile(): void
    {
        $student = $this->makeUser('student-blocked@test.local', 'mahasiswa');
        $student->studentProfile()->create([
            'university' => 'Universitas Contoh',
            'major' => 'Bisnis',
        ]);
        [$merchant, $merchantProfile] = $this->makeMerchant('merchant-blocked@test.local');
        $job = JobPost::create([
            'merchant_profile_id' => $merchantProfile->id,
            'title' => 'Lowongan Barista',
            'category' => 'Food & Beverage',
            'schedule' => 'Senin - Jumat',
            'wage' => 'Rp 25.000/jam',
            'quota' => 2,
            'description' => 'Membuat kopi.',
            'status' => 'active',
        ]);
        UserBlock::create([
            'blocker_id' => $student->id,
            'blocked_user_id' => $merchant->id,
        ]);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/jobs')
            ->assertOk()
            ->assertJsonCount(0, 'data');
        $this->actingAs($student, 'sanctum')
            ->getJson("/api/v1/jobs/{$job->id}")
            ->assertNotFound();
        $this->actingAs($student, 'sanctum')
            ->getJson("/api/v1/companies/{$merchantProfile->id}")
            ->assertNotFound();
        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/workplace-surveys/companies')
            ->assertOk()
            ->assertJsonCount(0, 'data');
        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/dashboard/summary')
            ->assertOk()
            ->assertJsonCount(0, 'data.recommended_jobs');

        $otherStudent = $this->makeUser('other-student@test.local', 'mahasiswa');
        $this->actingAs($otherStudent, 'sanctum')
            ->getJson('/api/v1/jobs')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_merchant_does_not_see_blocked_student_in_discovery_or_public_profiles(): void
    {
        [$merchant] = $this->makeMerchant('merchant-viewer@test.local');
        $student = $this->makeUser('student-hidden@test.local', 'mahasiswa');
        $student->studentProfile()->create([
            'university' => 'Universitas Contoh',
            'major' => 'Desain',
            'bio' => 'Mahasiswa desain.',
            'is_profile_public' => true,
        ]);
        $offer = ServiceOffer::create([
            'student_id' => $student->id,
            'title' => 'Jasa Desain',
            'category' => 'Kreatif',
            'description' => 'Desain untuk media sosial.',
            'price' => 150000,
            'duration_days' => 4,
            'is_available' => true,
        ]);
        UserBlock::create([
            'blocker_id' => $merchant->id,
            'blocked_user_id' => $student->id,
        ]);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);
        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/talent-search/{$student->id}")
            ->assertNotFound();
        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/service-offers')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);
        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/service-offers/{$offer->id}")
            ->assertNotFound();
        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/profile/{$student->id}")
            ->assertNotFound();
        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/portfolio/user/{$student->id}")
            ->assertNotFound();
    }

    private function makeMerchant(string $email): array
    {
        $user = $this->makeUser($email, 'merchant');
        $profile = $user->merchantProfile()->create([
            'merchant_name' => 'Merchant Contoh',
            'category' => 'Retail',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);

        return [$user, $profile];
    }

    private function makeUser(string $email, string $role): User
    {
        return User::create([
            'name' => ucfirst($role) . ' Contoh',
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
            'account_status' => 'active',
        ]);
    }
}
