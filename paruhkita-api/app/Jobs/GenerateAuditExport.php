<?php

namespace App\Jobs;

use App\Exports\AuditLogExport;
use App\Models\AuditExportRequest;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Excel as ExcelFormat;
use Maatwebsite\Excel\Facades\Excel;
use RuntimeException;
use Throwable;

class GenerateAuditExport implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 1;

    public ?int $exportRequestId = null;
    public ?AuditExportRequest $exportRequest = null;

    public function __construct(int|AuditExportRequest $exportRequest)
    {
        if ($exportRequest instanceof AuditExportRequest) {
            $this->exportRequest = $exportRequest;
            $this->exportRequestId = (int) $exportRequest->id;

            return;
        }

        $this->exportRequestId = $exportRequest;
    }

    public function handle(): void
    {
        $exportRequestId = $this->exportRequestId ?? (int) ($this->exportRequest?->id ?? 0);
        if ($exportRequestId < 1) {
            throw new RuntimeException('Audit export request ID is missing from the queued job.');
        }

        $request = DB::transaction(function () use ($exportRequestId) {
            $request = AuditExportRequest::query()
                ->lockForUpdate()
                ->find($exportRequestId);

            if (! $request || $request->status !== 'pending') {
                return null;
            }

            $request->update([
                'status' => 'processing',
                'error_message' => null,
            ]);

            return $request;
        });

        if (! $request) {
            return;
        }

        $filters = [
            'start_date' => $request->start_date->toDateString(),
            'end_date' => $request->end_date->toDateString(),
            'category' => $request->category,
            'action_type' => $request->action_type,
            'actor_role' => $request->actor_role,
        ];
        $export = new AuditLogExport($filters);
        $path = 'audit-exports/'.$request->id.'/'.Str::uuid().'.'.$request->format;

        try {
            if ($request->format === 'pdf') {
                $pdf = Pdf::loadView('exports.audit-report', [
                    'logs' => $export->query()->get(),
                    'filters' => $filters,
                    'request' => $request,
                ])->setPaper('a4', 'landscape');

                if (! Storage::disk('local')->put($path, $pdf->output())) {
                    throw new RuntimeException('Unable to store generated PDF.');
                }
            } else {
                $writerType = $request->format === 'xlsx' ? ExcelFormat::XLSX : ExcelFormat::CSV;
                if (! Excel::store($export, $path, 'local', $writerType)) {
                    throw new RuntimeException('Unable to store generated spreadsheet.');
                }
            }

            $request->update([
                'status' => 'completed',
                'file_path' => $path,
                'completed_at' => now(),
            ]);
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($path);
            $request->update([
                'status' => 'failed',
                'error_message' => 'File ekspor gagal dibuat. Silakan buat permintaan baru.',
            ]);
            Log::error('Audit export generation failed.', [
                'request_id' => $request->id,
                'exception' => $exception,
            ]);

            throw $exception;
        }
    }
}
