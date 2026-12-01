<?php

namespace Tests\Feature;

use App\Models\EducationMaterial;
use App\Models\User;
use Database\Seeders\EducationMaterialSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class EducationMaterialTest extends TestCase
{
    use RefreshDatabase;

    private function createStudent(string $email = 'student1@paruhkita.test'): User
    {
        return User::create([
            'name' => 'Mahasiswa Uji',
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'mahasiswa',
        ]);
    }

    public function test_student_can_list_and_filter_official_education_materials(): void
    {
        $this->seed(EducationMaterialSeeder::class);
        $student = $this->createStudent();

        $response = $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/education-materials?category=hak_pekerja');

        $response->assertOk()
            ->assertJsonPath('status', true)
            ->assertJsonPath('meta.stats.total_materials', 10)
            ->assertJsonCount(2, 'data');

        foreach ($response->json('data') as $item) {
            $this->assertSame('hak_pekerja', $item['category']);
            $this->assertTrue($item['is_official']);
        }
    }

    public function test_student_can_crud_personal_education_material(): void
    {
        $student = $this->createStudent();

        $createRes = $this->actingAs($student, 'sanctum')
            ->postJson('/api/v1/education-materials', [
                'title' => 'Catatan Persiapan Wawancara Barista',
                'category' => 'wawancara',
                'format' => 'checklist',
                'level' => 'pemula',
                'estimated_minutes' => 8,
                'summary' => 'Poin penting sebelum interview kafe.',
                'content' => 'Siapkan jawaban komitmen jadwal kuliah dan shift akhir pekan.',
                'resource_url' => 'https://example.com/wawancara',
                'key_takeaways' => ['Datang lebih awal', 'Bawa jadwal kuliah'],
            ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.title', 'Catatan Persiapan Wawancara Barista')
            ->assertJsonPath('data.is_official', false)
            ->assertJsonPath('data.is_owner', true);

        $materialId = $createRes->json('data.id');

        $updateRes = $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/education-materials/{$materialId}", [
                'title' => 'Catatan Wawancara Barista (Revisi)',
                'category' => 'komunikasi_profesional',
                'format' => 'artikel',
                'level' => 'menengah',
                'estimated_minutes' => 10,
                'summary' => 'Ringkasan diperbarui.',
                'content' => 'Konten catatan diperbarui lengkap.',
            ]);

        $updateRes->assertOk()
            ->assertJsonPath('data.title', 'Catatan Wawancara Barista (Revisi)')
            ->assertJsonPath('data.category', 'komunikasi_profesional');

        $deleteRes = $this->actingAs($student, 'sanctum')
            ->deleteJson("/api/v1/education-materials/{$materialId}");

        $deleteRes->assertOk();
        $this->assertDatabaseMissing('education_materials', ['id' => $materialId]);
    }

    public function test_student_cannot_edit_or_delete_official_or_other_students_material(): void
    {
        $this->seed(EducationMaterialSeeder::class);
        $student1 = $this->createStudent('s1@paruhkita.test');
        $student2 = $this->createStudent('s2@paruhkita.test');

        $official = EducationMaterial::where('is_official', true)->firstOrFail();

        $this->actingAs($student1, 'sanctum')
            ->deleteJson("/api/v1/education-materials/{$official->id}")
            ->assertForbidden();

        $personal = EducationMaterial::create([
            'created_by_user_id' => $student1->id,
            'is_official' => false,
            'title' => 'Materi Privat S1',
            'slug' => 'materi-privat-s1',
            'category' => 'pembuatan_cv',
            'format' => 'artikel',
            'level' => 'pemula',
            'estimated_minutes' => 5,
            'summary' => 'Ringkasan',
            'content' => 'Isi materi privat',
            'is_published' => true,
        ]);

        $this->actingAs($student2, 'sanctum')
            ->getJson("/api/v1/education-materials/{$personal->id}")
            ->assertForbidden();

        $this->actingAs($student2, 'sanctum')
            ->deleteJson("/api/v1/education-materials/{$personal->id}")
            ->assertForbidden();
    }

    public function test_student_can_update_progress_bookmark_and_personal_note(): void
    {
        $this->seed(EducationMaterialSeeder::class);
        $student = $this->createStudent();
        $official = EducationMaterial::where('is_official', true)->firstOrFail();

        $res = $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/education-materials/{$official->id}/progress", [
                'status' => 'completed',
                'is_bookmarked' => true,
                'personal_note' => 'Sudah saya terapkan pada CV ParuhKita.',
            ]);

        $res->assertOk()
            ->assertJsonPath('data.progress.status', 'completed')
            ->assertJsonPath('data.progress.is_bookmarked', true)
            ->assertJsonPath('data.progress.personal_note', 'Sudah saya terapkan pada CV ParuhKita.')
            ->assertJsonPath('meta.stats.completed_count', 1)
            ->assertJsonPath('meta.stats.bookmarked_count', 1);
    }

    public function test_merchant_cannot_access_student_education_materials(): void
    {
        $merchant = User::create([
            'name' => 'Merchant Uji',
            'email' => 'merchant.edu@paruhkita.test',
            'password' => Hash::make('password123'),
            'role' => 'merchant',
        ]);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/education-materials')
            ->assertForbidden();
    }
}
