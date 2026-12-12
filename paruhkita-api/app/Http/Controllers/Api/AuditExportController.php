<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Exports\AuditLogExport;
use App\Jobs\GenerateAuditExport;
use App\Models\AuditExportRequest;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AuditExportController extends Controller
{
    public function index(Request $request)
    {
        $this->authorizeAdmin($request);

        $requests = AuditExportRequest::query()
            ->with('requester:id,name')
            ->orderByDesc('created_at')
            ->paginate(20);

        return response()->json([
            'status' => true,
            'data' => $requests->items(),
            'meta' => [
                'current_page' => $requests->currentPage(),
                'last_page' => $requests->lastPage(),
                'total' => $requests->total(),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $this->authorizeAdmin($request);
        $validated = $this->validatedParameters($request);

        $exportRequest = AuditExportRequest::create([
            ...$validated,
            'requested_by' => $request->user()->id,
            'status' => 'pending',
        ]);

        ActivityLogService::logAuth(
            'create',
            'Membuat permintaan ekspor laporan audit #'.$exportRequest->id,
            'AuditExportRequest',
            $exportRequest->id
        );
        GenerateAuditExport::dispatch($exportRequest->id);

        return response()->json([
            'status' => true,
            'message' => 'Permintaan ekspor laporan audit telah dibuat.',
            'data' => $exportRequest->load('requester:id,name'),
        ], 201);
    }

    public function show(Request $request, AuditExportRequest $auditExportRequest)
    {
        $this->authorizeAdmin($request);

        return response()->json([
            'status' => true,
            'data' => $auditExportRequest->load('requester:id,name'),
        ]);
    }

    public function update(Request $request, AuditExportRequest $auditExportRequest)
    {
        $this->authorizeAdmin($request);
        $validated = $this->validatedParameters($request);

        $exportRequest = DB::transaction(function () use ($auditExportRequest, $validated) {
            $record = AuditExportRequest::query()
                ->lockForUpdate()
                ->findOrFail($auditExportRequest->id);

            abort_unless($record->status === 'pending', 409, 'Parameter hanya dapat diubah sebelum ekspor diproses.');
            $record->update($validated);

            return $record->load('requester:id,name');
        });

        ActivityLogService::logAuth(
            'update',
            'Memperbarui permintaan ekspor laporan audit #'.$exportRequest->id,
            'AuditExportRequest',
            $exportRequest->id
        );

        return response()->json([
            'status' => true,
            'message' => 'Parameter permintaan ekspor berhasil diperbarui.',
            'data' => $exportRequest,
        ]);
    }

    public function destroy(Request $request, AuditExportRequest $auditExportRequest)
    {
        $this->authorizeAdmin($request);

        DB::transaction(function () use ($auditExportRequest) {
            $record = AuditExportRequest::query()
                ->lockForUpdate()
                ->findOrFail($auditExportRequest->id);

            abort_unless($record->status !== 'processing', 409, 'Permintaan yang sedang diproses tidak dapat dihapus.');

            if ($record->file_path && Storage::disk('local')->exists($record->file_path)) {
                abort_unless(
                    Storage::disk('local')->delete($record->file_path),
                    500,
                    'File hasil ekspor gagal dihapus.'
                );
            }

            $record->delete();
        });

        ActivityLogService::logAuth(
            'delete',
            'Menghapus riwayat ekspor laporan audit #'.$auditExportRequest->id,
            'AuditExportRequest',
            $auditExportRequest->id
        );

        return response()->json([
            'status' => true,
            'message' => 'Riwayat permintaan ekspor berhasil dihapus.',
        ]);
    }

    public function download(Request $request, AuditExportRequest $auditExportRequest)
    {
        $this->authorizeAdmin($request);
        abort_unless($auditExportRequest->status === 'completed' && $auditExportRequest->file_path, 409, 'File ekspor belum tersedia.');
        abort_unless(Storage::disk('local')->exists($auditExportRequest->file_path), 404, 'File ekspor tidak ditemukan.');

        $filename = 'laporan-audit-'.$auditExportRequest->id.'.'.$auditExportRequest->format;

        return Storage::disk('local')->download($auditExportRequest->file_path, $filename);
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'admin', 403, 'Akses hanya untuk admin.');
    }

    private function validatedParameters(Request $request): array
    {
        return $request->validate([
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'category' => ['required', 'in:'.implode(',', array_keys(AuditLogExport::CATEGORIES))],
            'action_type' => ['nullable', 'in:create,update,delete'],
            'actor_role' => ['nullable', 'in:mahasiswa,merchant,admin'],
            'format' => ['required', 'in:csv,xlsx,pdf'],
        ]);
    }
}
