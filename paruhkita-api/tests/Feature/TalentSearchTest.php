<?php

namespace Tests\Feature;

use App\Models\CandidateShortlist;
use App\Models\MerchantProfile;
use App\Models\StudentAvailability;
use App\Models\StudentPortfolio;
use App\Models\StudentProfile;
use App\Models\StudentSkill;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class TalentSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_merchant_can_search_and_filter_talent_by_skills_experience_portfolio_and_availability(): void
    {
        [$merchant] = $this->createMerchant('talent-merchant@test.local', 'Kopi Sela');
        $budi = $this->createStudent('Budi Santoso', 'budi-talent@test.local', [
            'major' => 'Desain Komunikasi Visual',
            'experiences' => [[
                'id' => 1,
                'role' => 'Desainer Grafis',
                'company' => 'Studio Kreatif',
                'period' => '2025',
                'description' => 'Membuat materi promosi.',
            ]],
            'portfolio_projects' => [[
                'id' => 1,
                'title' => 'Rebranding Kafe',
                'category' => 'Desain',
                'description' => 'Identitas visual kafe.',
            ]],
        ]);
        StudentSkill::create(['user_id' => $budi->id, 'skill_name' => 'Desain Grafis']);
        StudentAvailability::create([
            'user_id' => $budi->id,
            'day_of_week' => 'Senin',
            'start_time' => '09:00',
            'end_time' => '15:00',
            'hours_per_day' => 6,
        ]);
        StudentPortfolio::create([
            'user_id' => $budi->id,
            'title' => 'Poster Menu',
            'file_url' => '/storage/portfolio/poster.pdf',
            'file_type' => 'application/pdf',
        ]);

        $raka = $this->createStudent('Raka Pratama', 'raka-talent@test.local', [
            'major' => 'Informatika',
        ]);
        StudentSkill::create(['user_id' => $raka->id, 'skill_name' => 'Pemrograman Web']);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search')
            ->assertOk()
            ->assertJsonPath('status', true)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.shortlists', []);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search?skills=Desain')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Budi Santoso')
            ->assertJsonPath('data.0.skills.0', 'Desain Grafis');

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search?has_portfolio=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Budi Santoso')
            ->assertJsonPath('data.0.portfolio_count', 2);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search?has_experience=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.experience_count', 1);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search?day=Senin&min_hours=5')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Budi Santoso');

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search?q=Rebranding')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Budi Santoso');
    }

    public function test_merchant_can_view_candidate_detail_and_shortlist_membership(): void
    {
        [$merchant, $merchantProfile] = $this->createMerchant('detail-merchant@test.local', 'Toko Detail');
        $student = $this->createStudent('Sinta Maharani', 'sinta-detail@test.local');

        $shortlist = CandidateShortlist::create([
            'merchant_profile_id' => $merchantProfile->id,
            'name' => 'Barista Akhir Pekan',
        ]);
        $shortlist->items()->create([
            'student_user_id' => $student->id,
            'note' => 'Komunikatif saat wawancara awal.',
        ]);

        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/talent-search/{$student->id}")
            ->assertOk()
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.name', 'Sinta Maharani')
            ->assertJsonPath('data.shortlists.0.name', 'Barista Akhir Pekan')
            ->assertJsonPath('data.shortlists.0.note', 'Komunikatif saat wawancara awal.');
    }

    public function test_merchant_can_manage_shortlists_and_notes(): void
    {
        [$merchant] = $this->createMerchant('crud-merchant@test.local', 'Kedai CRUD');
        $student = $this->createStudent('Andi Wijaya', 'andi-crud@test.local');
        $otherStudent = $this->createStudent('Bella Putri', 'bella-crud@test.local');

        $create = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/shortlists', [
                'name' => 'Kandidat Kasir',
                'description' => 'Untuk lowongan kasir akhir pekan.',
            ])
            ->assertCreated()
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.name', 'Kandidat Kasir')
            ->assertJsonPath('data.items_count', 0);

        $shortlistId = $create->json('data.id');

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/shortlists', ['name' => '   '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/shortlists/{$shortlistId}", [
                'name' => 'Kandidat Kasir & Pramuniaga',
                'description' => 'Diperbarui.',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Kandidat Kasir & Pramuniaga');

        $addItem = $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/shortlists/{$shortlistId}/items", [
                'student_user_id' => $student->id,
                'note' => 'Ramah dan teliti.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.note', 'Ramah dan teliti.')
            ->assertJsonPath('data.candidate.name', 'Andi Wijaya');

        $itemId = $addItem->json('data.id');

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/shortlists/{$shortlistId}/items", [
                'student_user_id' => $student->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('status', false);

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/shortlists/{$shortlistId}/items", [
                'student_user_id' => $otherStudent->id,
            ])
            ->assertCreated();

        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/shortlists/{$shortlistId}")
            ->assertOk()
            ->assertJsonPath('data.items_count', 2)
            ->assertJsonCount(2, 'data.items');

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/shortlists/{$shortlistId}/items/{$itemId}", [
                'note' => 'Sangat komunikatif.',
            ])
            ->assertOk()
            ->assertJsonPath('data.note', 'Sangat komunikatif.');

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/shortlists')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.items_count', 2);

        $this->actingAs($merchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/shortlists/{$shortlistId}/items/{$itemId}")
            ->assertOk();

        $this->actingAs($merchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/shortlists/{$shortlistId}")
            ->assertOk();

        $this->assertDatabaseMissing('candidate_shortlists', ['id' => $shortlistId]);
        $this->assertDatabaseMissing('candidate_shortlist_items', ['candidate_shortlist_id' => $shortlistId]);
    }

    public function test_shortlists_are_private_to_the_owning_merchant_and_students_are_forbidden(): void
    {
        [$merchantA, $profileA] = $this->createMerchant('owner-a@test.local', 'Merchant A');
        [$merchantB] = $this->createMerchant('owner-b@test.local', 'Merchant B');
        $student = $this->createStudent('Citra Dewi', 'citra-owner@test.local');

        $shortlist = CandidateShortlist::create([
            'merchant_profile_id' => $profileA->id,
            'name' => 'Tim Dapur',
        ]);

        $this->actingAs($merchantB, 'sanctum')
            ->getJson("/api/v1/merchant/shortlists/{$shortlist->id}")
            ->assertForbidden();

        $this->actingAs($merchantB, 'sanctum')
            ->putJson("/api/v1/merchant/shortlists/{$shortlist->id}", ['name' => 'Hijack'])
            ->assertForbidden();

        $this->actingAs($merchantB, 'sanctum')
            ->postJson("/api/v1/merchant/shortlists/{$shortlist->id}/items", [
                'student_user_id' => $student->id,
            ])
            ->assertForbidden();

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/merchant/shortlists')
            ->assertForbidden();

        $this->getJson('/api/v1/merchant/talent-search')->assertForbidden();
    }

    public function test_private_or_inactive_student_profiles_are_hidden(): void
    {
        [$merchant] = $this->createMerchant('privacy-merchant@test.local', 'Merchant Privasi');

        $this->createStudent('Profil Privat', 'private-student@test.local', ['is_profile_public' => false]);
        $inactive = $this->createStudent('Akun Nonaktif', 'inactive-student@test.local');
        $inactive->update(['account_status' => 'suspended']);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/talent-search')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);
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

    /**
     * @param  array<string, mixed>  $profileOverrides
     */
    private function createStudent(string $name, string $email, array $profileOverrides = []): User
    {
        $user = User::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'mahasiswa',
        ]);

        StudentProfile::create(array_merge([
            'user_id' => $user->id,
            'university' => 'Universitas Gadjah Mada',
            'faculty' => 'Sekolah Vokasi',
            'major' => 'Manajemen',
            'degree_level' => 'S1',
            'is_currently_studying' => true,
            'gpa' => 3.5,
            'is_profile_public' => true,
            'experiences' => [],
            'portfolio_projects' => [],
        ], $profileOverrides));

        return $user;
    }
}
