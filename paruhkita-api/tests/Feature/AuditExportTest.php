<?php

namespace Tests\Feature;

use App\Jobs\GenerateAuditExport;
use App\Models\ActivityLog;
use App\Models\AuditExportRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AuditExportTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_an_export_request_with_action_and_role_filters(): void
    {
        Bus::fake();
        $admin = $this->createUser('Admin ParuhKita', 'audit.admin@test.local', 'admin');

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/audit-exports', [
                'start_date' => '2026-01-01',
                'end_date' => '2026-01-31',
                'category' => 'job_management',
                'action_type' => 'update',
                'actor_role' => 'merchant',
                'format' => 'xlsx',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.category', 'job_management')
            ->assertJsonPath('data.action_type', 'update')
            ->assertJsonPath('data.actor_role', 'merchant')
            ->assertJsonPath('data.format', 'xlsx');
        Bus::assertDispatched(GenerateAuditExport::class);

        $request = AuditExportRequest::findOrFail($response->json('data.id'));
        $this->assertDatabaseHas('audit_export_requests', [
            'id' => $request->id,
            'requested_by' => $admin->id,
            'category' => 'job_management',
            'action_type' => 'update',
            'actor_role' => 'merchant',
            'format' => 'xlsx',
            'status' => 'pending',
        ]);
        $this->assertNull($request->file_path);
    }

    public function test_admin_can_read_update_and_delete_pending_export_requests(): void
    {
        Bus::fake();
        $admin = $this->createUser('Admin ParuhKita', 'audit.crud@test.local', 'admin');

        $created = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/audit-exports', [
                'start_date' => '2026-01-01',
                'end_date' => '2026-01-31',
                'category' => 'job_management',
                'format' => 'csv',
            ])
            ->assertCreated()
            ->json('data');

        $this->getJson("/api/v1/admin/audit-exports/{$created['id']}")
            ->assertOk()
            ->assertJsonPath('data.category', 'job_management')
            ->assertJsonPath('data.status', 'pending');

        $this->putJson("/api/v1/admin/audit-exports/{$created['id']}", [
            'start_date' => '2026-02-01',
            'end_date' => '2026-02-28',
            'category' => 'applications',
            'action_type' => 'create',
            'actor_role' => 'mahasiswa',
            'format' => 'pdf',
        ])
            ->assertOk()
            ->assertJsonPath('data.category', 'applications')
            ->assertJsonPath('data.format', 'pdf');

        $this->assertDatabaseHas('audit_export_requests', [
            'id' => $created['id'],
            'category' => 'applications',
            'format' => 'pdf',
            'status' => 'pending',
        ]);
        $this->assertSame(
            '2026-02-01',
            AuditExportRequest::findOrFail($created['id'])->start_date->toDateString()
        );

        $this->deleteJson("/api/v1/admin/audit-exports/{$created['id']}")
            ->assertOk();
        $this->assertDatabaseMissing('audit_export_requests', ['id' => $created['id']]);

        (new GenerateAuditExport((int) $created['id']))->handle();
        $this->assertDatabaseMissing('audit_export_requests', ['id' => $created['id']]);
    }

    public function test_processing_export_cannot_be_updated_or_deleted(): void
    {
        $admin = $this->createUser('Admin ParuhKita', 'audit.processing@test.local', 'admin');
        $exportRequest = AuditExportRequest::create([
            'requested_by' => $admin->id,
            'start_date' => '2026-01-01',
            'end_date' => '2026-01-31',
            'category' => 'all',
            'format' => 'csv',
            'status' => 'processing',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/v1/admin/audit-exports/{$exportRequest->id}", [
                'start_date' => '2026-02-01',
                'end_date' => '2026-02-28',
                'category' => 'all',
                'format' => 'csv',
            ])
            ->assertStatus(409);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/admin/audit-exports/{$exportRequest->id}")
            ->assertStatus(409);
    }

    public function test_worker_can_process_a_queued_job_serialized_with_the_legacy_model_property(): void
    {
        Storage::fake('local');
        $admin = $this->createUser('Admin ParuhKita', 'audit.legacy-job@test.local', 'admin');
        $exportRequest = AuditExportRequest::create([
            'requested_by' => $admin->id,
            'start_date' => '2026-01-01',
            'end_date' => '2026-01-31',
            'category' => 'all',
            'format' => 'csv',
            'status' => 'pending',
        ]);
        $legacyJob = new GenerateAuditExport((int) $exportRequest->id);
        $legacyJob->exportRequestId = null;
        $legacyJob->exportRequest = $exportRequest;

        $restoredJob = unserialize(serialize($legacyJob));
        $restoredJob->handle();

        $exportRequest->refresh();
        $this->assertSame('completed', $exportRequest->status);
        Storage::disk('local')->assertExists($exportRequest->file_path);
    }

    public function test_non_admin_cannot_create_or_list_audit_export_requests(): void
    {
        $student = $this->createUser('Budi Santoso', 'audit.student@test.local', 'mahasiswa');

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/admin/audit-exports')
            ->assertForbidden();

        $exportRequest = AuditExportRequest::create([
            'requested_by' => $student->id,
            'start_date' => '2026-01-01',
            'end_date' => '2026-01-31',
            'category' => 'all',
            'format' => 'csv',
            'status' => 'pending',
        ]);

        $this->actingAs($student, 'sanctum')
            ->getJson("/api/v1/admin/audit-exports/{$exportRequest->id}")
            ->assertForbidden();
        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/admin/audit-exports/{$exportRequest->id}", [
                'start_date' => '2026-01-01',
                'end_date' => '2026-01-31',
                'category' => 'all',
                'format' => 'csv',
            ])
            ->assertForbidden();
        $this->actingAs($student, 'sanctum')
            ->deleteJson("/api/v1/admin/audit-exports/{$exportRequest->id}")
            ->assertForbidden();

        $this->actingAs($student, 'sanctum')
            ->postJson('/api/v1/admin/audit-exports', [
                'start_date' => '2026-01-01',
                'end_date' => '2026-01-31',
                'category' => 'all',
                'format' => 'csv',
            ])
            ->assertForbidden();
    }

    public function test_export_request_requires_a_valid_date_range_and_format(): void
    {
        $admin = $this->createUser('Admin ParuhKita', 'audit.validation@test.local', 'admin');

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/audit-exports', [
                'start_date' => '2026-02-01',
                'end_date' => '2026-01-01',
                'category' => 'unknown',
                'format' => 'doc',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['end_date', 'category', 'format']);
    }

    public function test_only_admins_can_download_completed_audit_exports(): void
    {
        Storage::fake('local');
        $admin = $this->createUser('Admin ParuhKita', 'audit.download@test.local', 'admin');
        $student = $this->createUser('Budi Santoso', 'audit.download.student@test.local', 'mahasiswa');
        $exportRequest = AuditExportRequest::create([
            'requested_by' => $admin->id,
            'start_date' => '2026-01-01',
            'end_date' => '2026-01-31',
            'format' => 'csv',
            'status' => 'completed',
            'file_path' => 'audit-exports/completed.csv',
            'completed_at' => now(),
        ]);
        Storage::disk('local')->put($exportRequest->file_path, 'audit data');

        $this->actingAs($admin, 'sanctum')
            ->get("/api/v1/admin/audit-exports/{$exportRequest->id}/download")
            ->assertOk();

        $this->actingAs($student, 'sanctum')
            ->get("/api/v1/admin/audit-exports/{$exportRequest->id}/download")
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/v1/admin/audit-exports/{$exportRequest->id}")
            ->assertOk();
        Storage::disk('local')->assertMissing('audit-exports/completed.csv');
    }

    public function test_export_job_generates_csv_xlsx_and_pdf_using_both_filters(): void
    {
        Storage::fake('local');
        $admin = $this->createUser('Admin ParuhKita', 'audit.files@test.local', 'admin');
        $merchant = $this->createUser('Merchant Sela', 'audit.merchant@test.local', 'merchant');
        $student = $this->createUser('Budi Santoso', 'audit.student.files@test.local', 'mahasiswa');

        $merchantLog = ActivityLog::create([
            'user_id' => $merchant->id,
            'role' => 'merchant',
            'action_type' => 'update',
            'description' => 'Aktivitas merchant yang sesuai filter',
            'subject_type' => 'JobPost',
        ]);
        $merchantLog->created_at = '2026-01-15 10:00:00';
        $merchantLog->saveQuietly();

        $studentLog = ActivityLog::create([
            'user_id' => $student->id,
            'role' => 'mahasiswa',
            'action_type' => 'delete',
            'description' => 'Aktivitas mahasiswa di luar filter',
            'subject_type' => 'JobApplication',
        ]);
        $studentLog->created_at = '2026-01-15 11:00:00';
        $studentLog->saveQuietly();

        foreach (['csv', 'xlsx', 'pdf'] as $format) {
            $request = AuditExportRequest::create([
                'requested_by' => $admin->id,
                'start_date' => '2026-01-01',
                'end_date' => '2026-01-31',
                'category' => 'job_management',
                'action_type' => 'update',
                'actor_role' => 'merchant',
                'format' => $format,
            ]);

            (new GenerateAuditExport((int) $request->id))->handle();

            $request->refresh();
            $this->assertSame('completed', $request->status);
            Storage::disk('local')->assertExists($request->file_path);
            $contents = Storage::disk('local')->get($request->file_path);
            $this->assertNotSame('', $contents);

            if ($format === 'csv') {
                $this->assertStringContainsString('Aktivitas merchant yang sesuai filter', $contents);
                $this->assertStringNotContainsString('Aktivitas mahasiswa di luar filter', $contents);
            }
            if ($format === 'pdf') {
                $this->assertStringStartsWith('%PDF-', $contents);
            }
        }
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
