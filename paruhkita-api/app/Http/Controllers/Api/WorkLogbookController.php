<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\User;
use App\Models\WorkLogbook;
use App\Services\BadgeAwardService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class WorkLogbookController extends Controller
{
    private const STATUSES = ['pending', 'revision_requested', 'verified'];

    // =============================================
    //  MAHASISWA
    // =============================================

    public function studentIndex(Request $request)
    {
        $user = $request->user();
        abort_unless($user->role === 'mahasiswa', 403, 'Akses hanya untuk mahasiswa.');

        $baseQuery = WorkLogbook::query()->where('user_id', $user->id);
        $query = (clone $baseQuery)->with(['user:id,name', 'verifiedBy:id,name']);

        if ($request->filled('status')
            && $request->status !== 'all'
            && in_array($request->status, self::STATUSES, true)) {
            $query->where('status', $request->status);
        }

        if ($request->filled('date')) {
            $query->whereDate('work_date', $request->date);
        } elseif ($request->filled('month') && preg_match('/^\d{4}-\d{2}$/', (string) $request->month)) {
            [$year, $month] = explode('-', (string) $request->month);
            $query->whereYear('work_date', (int) $year)
                ->whereMonth('work_date', (int) $month);
        }

        $logbooks = $query
            ->orderByDesc('work_date')
            ->orderByDesc('start_time')
            ->orderByDesc('id')
            ->get();

        $availableMonths = (clone $baseQuery)
            ->orderByDesc('work_date')
            ->get(['work_date'])
            ->map(fn (WorkLogbook $logbook) => $logbook->work_date?->format('Y-m'))
            ->filter()
            ->unique()
            ->values();

        return response()->json([
            'status' => true,
            'data' => [
                'active_job' => $this->formatActiveJob($this->activeJobFor($user->id), $user),
                'logbooks' => $logbooks
                    ->map(fn (WorkLogbook $logbook) => $this->formatLogbook($logbook))
                    ->values(),
            ],
            'meta' => [
                'total' => $logbooks->count(),
                'available_months' => $availableMonths,
                'latest_month' => $availableMonths->first(),
            ],
        ]);
    }

    public function studentStore(Request $request)
    {
        $user = $request->user();
        abort_unless($user->role === 'mahasiswa', 403, 'Akses hanya untuk mahasiswa.');

        $activeJob = $this->activeJobFor($user->id);
        $profile = $activeJob?->jobPost?->merchantProfile;

        if (! $activeJob || ! $activeJob->jobPost || ! $profile) {
            throw ValidationException::withMessages([
                'active_job' => 'Belum ada pekerjaan aktif. Logbook dapat ditambahkan setelah lamaranmu diterima merchant.',
            ]);
        }

        $validated = $this->validateLogbookPayload($request);
        $startMinutes = $this->minutesFromTime($validated['start_time']);
        $endMinutes = $this->minutesFromTime($validated['end_time']);

        $evidencePath = null;
        $evidenceName = null;

        if ($request->hasFile('evidence')) {
            $evidencePath = $this->storeEvidence($request);
            $evidenceName = $request->file('evidence')->getClientOriginalName();
        }

        $logbook = WorkLogbook::create([
            'user_id' => $user->id,
            'merchant_id' => $profile->user_id,
            'job_application_id' => $activeJob->id,
            'job_title' => $activeJob->jobPost->title,
            'merchant_name' => $profile->merchant_name,
            'merchant_location' => $activeJob->jobPost->location ?: $profile->address,
            'work_date' => $validated['work_date'],
            'start_time' => $validated['start_time'],
            'end_time' => $validated['end_time'],
            'duration_hours' => $this->durationHours($startMinutes, $endMinutes),
            'activity_description' => $validated['activity_description'],
            'evidence_path' => $evidencePath,
            'evidence_name' => $evidenceName,
            'status' => 'pending',
        ]);

        $logbook->load(['user:id,name', 'verifiedBy:id,name']);

        return response()->json([
            'status' => true,
            'message' => 'Logbook berhasil disimpan dan dikirim ke merchant untuk diverifikasi.',
            'data' => $this->formatLogbook($logbook),
        ], 201);
    }

    public function studentUpdate(Request $request, WorkLogbook $workLogbook)
    {
        $user = $request->user();
        abort_unless($user->role === 'mahasiswa', 403, 'Akses hanya untuk mahasiswa.');
        abort_unless($workLogbook->user_id === $user->id, 404, 'Logbook tidak ditemukan.');
        abort_if(
            $workLogbook->status === 'verified',
            422,
            'Logbook yang sudah terverifikasi tidak dapat diubah.'
        );

        $validated = $this->validateLogbookPayload($request);
        $startMinutes = $this->minutesFromTime($validated['start_time']);
        $endMinutes = $this->minutesFromTime($validated['end_time']);
        $oldEvidencePath = $workLogbook->evidence_path;
        $newEvidencePath = null;
        $wasRevisionRequested = $workLogbook->status === 'revision_requested';

        $data = [
            'work_date' => $validated['work_date'],
            'start_time' => $validated['start_time'],
            'end_time' => $validated['end_time'],
            'duration_hours' => $this->durationHours($startMinutes, $endMinutes),
            'activity_description' => $validated['activity_description'],
        ];

        if ($request->hasFile('evidence')) {
            $newEvidencePath = $this->storeEvidence($request);
            $data['evidence_path'] = $newEvidencePath;
            $data['evidence_name'] = $request->file('evidence')->getClientOriginalName();
        }

        if ($wasRevisionRequested) {
            $data['status'] = 'pending';
            $data['merchant_note'] = null;
            $data['verified_by'] = null;
            $data['verified_at'] = null;
        }

        $workLogbook->update($data);

        if ($newEvidencePath && $oldEvidencePath) {
            $this->deleteEvidence($oldEvidencePath);
        }

        $workLogbook->load(['user:id,name', 'verifiedBy:id,name']);

        return response()->json([
            'status' => true,
            'message' => $wasRevisionRequested
                ? 'Logbook berhasil diperbarui dan dikirim ulang ke merchant.'
                : 'Logbook berhasil diperbarui.',
            'data' => $this->formatLogbook($workLogbook),
        ]);
    }

    public function studentDestroy(Request $request, WorkLogbook $workLogbook)
    {
        $user = $request->user();
        abort_unless($user->role === 'mahasiswa', 403, 'Akses hanya untuk mahasiswa.');
        abort_unless($workLogbook->user_id === $user->id, 404, 'Logbook tidak ditemukan.');
        abort_if(
            $workLogbook->status === 'verified',
            422,
            'Logbook yang sudah terverifikasi tidak dapat dihapus.'
        );

        $this->deleteEvidence($workLogbook->evidence_path);
        $workLogbook->delete();

        return response()->json([
            'status' => true,
            'message' => 'Logbook berhasil dihapus.',
        ]);
    }

    // =============================================
    //  MERCHANT
    // =============================================

    public function merchantIndex(Request $request)
    {
        $merchant = $request->user();
        abort_unless($merchant->role === 'merchant', 403, 'Akses hanya untuk merchant.');

        $baseQuery = WorkLogbook::query()->where('merchant_id', $merchant->id);

        $allRecords = (clone $baseQuery)
            ->with('user:id,name')
            ->get();

        $students = $allRecords
            ->map(fn (WorkLogbook $logbook) => $logbook->user)
            ->filter()
            ->unique('id')
            ->sortBy('name')
            ->map(fn (User $student) => ['id' => $student->id, 'name' => $student->name])
            ->values();

        $summary = [
            'pending' => $allRecords->where('status', 'pending')->count(),
            'revision_requested' => $allRecords->where('status', 'revision_requested')->count(),
            'verified' => $allRecords->where('status', 'verified')->count(),
        ];

        $query = (clone $baseQuery)->with(['user:id,name', 'verifiedBy:id,name']);

        if ($request->filled('student_id')) {
            $query->where('user_id', (int) $request->student_id);
        }

        if ($request->filled('status')
            && $request->status !== 'all'
            && in_array($request->status, self::STATUSES, true)) {
            $query->where('status', $request->status);
        }

        $logbooks = $query
            ->orderByDesc('work_date')
            ->orderByDesc('start_time')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'status' => true,
            'data' => [
                'logbooks' => $logbooks
                    ->map(fn (WorkLogbook $logbook) => $this->formatLogbook($logbook))
                    ->values(),
                'students' => $students,
                'summary' => $summary,
            ],
            'meta' => [
                'total' => $logbooks->count(),
            ],
        ]);
    }

    public function merchantVerify(Request $request, WorkLogbook $workLogbook, BadgeAwardService $badgeAwardService)
    {
        $merchant = $request->user();
        abort_unless($merchant->role === 'merchant', 403, 'Akses hanya untuk merchant.');
        abort_unless($workLogbook->merchant_id === $merchant->id, 404, 'Logbook tidak ditemukan.');
        abort_if(
            $workLogbook->status === 'verified',
            422,
            'Logbook ini sudah diverifikasi.'
        );

        $validated = $request->validate([
            'merchant_note' => 'nullable|string|max:2000',
        ]);

        $awardedBadges = DB::transaction(function () use ($workLogbook, $merchant, $validated, $badgeAwardService) {
            $workLogbook->update([
                'status' => 'verified',
                'merchant_note' => $validated['merchant_note'] ?? null,
                'verified_by' => $merchant->id,
                'verified_at' => now(),
            ]);

            return $badgeAwardService->evaluateForStudent($workLogbook->user_id);
        });

        $workLogbook->refresh()->load(['user:id,name', 'verifiedBy:id,name']);

        return response()->json([
            'status' => true,
            'message' => 'Logbook berhasil diverifikasi.',
            'data' => $this->formatLogbook($workLogbook),
            'awarded_badges' => $awardedBadges,
        ]);
    }

    public function merchantRequestRevision(Request $request, WorkLogbook $workLogbook)
    {
        $merchant = $request->user();
        abort_unless($merchant->role === 'merchant', 403, 'Akses hanya untuk merchant.');
        abort_unless($workLogbook->merchant_id === $merchant->id, 404, 'Logbook tidak ditemukan.');
        abort_if(
            $workLogbook->status === 'verified',
            422,
            'Logbook yang sudah terverifikasi tidak dapat diminta revisi.'
        );

        $validated = $request->validate([
            'merchant_note' => 'required|string|min:5|max:2000',
        ], [
            'merchant_note.required' => 'Catatan revisi wajib diisi.',
            'merchant_note.min' => 'Catatan revisi minimal 5 karakter.',
        ]);

        $workLogbook->update([
            'status' => 'revision_requested',
            'merchant_note' => $validated['merchant_note'],
            'verified_by' => null,
            'verified_at' => null,
        ]);

        $workLogbook->load(['user:id,name', 'verifiedBy:id,name']);

        return response()->json([
            'status' => true,
            'message' => 'Permintaan revisi berhasil dikirim ke mahasiswa.',
            'data' => $this->formatLogbook($workLogbook),
        ]);
    }

    // =============================================
    //  HELPER
    // =============================================

    private function activeJobFor(int $userId): ?JobApplication
    {
        return JobApplication::query()
            ->where('user_id', $userId)
            ->where('status', 'accepted')
            ->whereHas('jobPost.merchantProfile')
            ->with([
                'jobPost:id,merchant_profile_id,title,location',
                'jobPost.merchantProfile:id,user_id,merchant_name,address',
            ])
            ->latest('updated_at')
            ->latest('id')
            ->first();
    }

    private function formatActiveJob(?JobApplication $application, User $student): ?array
    {
        if (! $application || ! $application->jobPost) {
            return null;
        }

        $jobPost = $application->jobPost;
        $profile = $jobPost->merchantProfile;

        return [
            'job_application_id' => $application->id,
            'job_title' => $jobPost->title,
            'merchant_id' => $profile?->user_id,
            'merchant_name' => $profile?->merchant_name,
            'merchant_location' => $jobPost->location ?: $profile?->address,
            'student_name' => $student->name,
            'status' => 'Aktif',
        ];
    }

    private function validateLogbookPayload(Request $request): array
    {
        $validated = $request->validate([
            'work_date' => ['required', 'date'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
            'activity_description' => ['required', 'string', 'min:10', 'max:5000'],
            'evidence' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ], [
            'work_date.required' => 'Tanggal kerja wajib diisi.',
            'work_date.date' => 'Tanggal kerja tidak valid.',
            'start_time.required' => 'Jam mulai shift wajib diisi.',
            'start_time.date_format' => 'Format jam mulai harus HH:MM.',
            'end_time.required' => 'Jam selesai shift wajib diisi.',
            'end_time.date_format' => 'Format jam selesai harus HH:MM.',
            'activity_description.required' => 'Uraian aktivitas wajib diisi.',
            'activity_description.min' => 'Uraian aktivitas minimal 10 karakter.',
            'activity_description.max' => 'Uraian aktivitas maksimal 5000 karakter.',
            'evidence.mimes' => 'Bukti kegiatan harus berupa PDF, JPG, JPEG, atau PNG.',
            'evidence.max' => 'Ukuran bukti kegiatan maksimal 5MB.',
        ]);

        $startMinutes = $this->minutesFromTime($validated['start_time']);
        $endMinutes = $this->minutesFromTime($validated['end_time']);

        if ($endMinutes <= $startMinutes) {
            throw ValidationException::withMessages([
                'end_time' => 'Jam selesai harus lebih besar dari jam mulai.',
            ]);
        }

        return $validated;
    }

    private function minutesFromTime(string $time): int
    {
        [$hours, $minutes] = array_map('intval', explode(':', $time));

        return ($hours * 60) + $minutes;
    }

    private function durationHours(int $startMinutes, int $endMinutes): float
    {
        return round(($endMinutes - $startMinutes) / 60, 2);
    }

    private function storeEvidence(Request $request): string
    {
        return $request->file('evidence')->store('logbooks', 'public');
    }

    private function deleteEvidence(?string $path): void
    {
        if (! $path) {
            return;
        }

        Storage::disk('public')->delete($path);
    }

    private function formatLogbook(WorkLogbook $logbook): array
    {
        $status = (string) $logbook->status;
        $startTime = substr((string) $logbook->start_time, 0, 5);
        $endTime = substr((string) $logbook->end_time, 0, 5);
        $duration = (float) $logbook->duration_hours;

        return [
            'id' => $logbook->id,
            'user_id' => $logbook->user_id,
            'student_name' => $logbook->user?->name,
            'merchant_id' => $logbook->merchant_id,
            'merchant_name' => $logbook->merchant_name,
            'merchant_location' => $logbook->merchant_location,
            'job_application_id' => $logbook->job_application_id,
            'job_title' => $logbook->job_title,
            'work_date' => $logbook->work_date?->format('Y-m-d'),
            'work_date_label' => $logbook->work_date?->format('d/m/Y'),
            'start_time' => $startTime,
            'end_time' => $endTime,
            'time_range_label' => $this->displayTime($startTime) . ' – ' . $this->displayTime($endTime),
            'duration_hours' => $duration,
            'duration_label' => $this->durationLabel($duration),
            'activity_description' => $logbook->activity_description,
            'evidence_path' => $logbook->evidence_path,
            'evidence_name' => $logbook->evidence_name,
            'evidence_url' => $logbook->evidence_path
                ? '/storage/' . ltrim($logbook->evidence_path, '/')
                : null,
            'status' => $status,
            'status_label' => $this->statusLabel($status),
            'merchant_note' => $logbook->merchant_note,
            'verified_by' => $logbook->verified_by,
            'verified_by_name' => $logbook->verifiedBy?->name ?? $logbook->merchant_name,
            'verified_at' => $logbook->verified_at?->toISOString(),
            'verified_at_label' => $logbook->verified_at?->format('d/m/Y'),
            'can_edit' => $status !== 'verified',
            'can_delete' => $status !== 'verified',
            'created_at' => $logbook->created_at?->toISOString(),
            'updated_at' => $logbook->updated_at?->toISOString(),
        ];
    }

    private function statusLabel(string $status): string
    {
        return match ($status) {
            'pending' => 'Menunggu Verifikasi',
            'revision_requested' => 'Perlu Revisi',
            'verified' => 'Terverifikasi',
            default => $status,
        };
    }

    private function displayTime(string $time): string
    {
        return str_replace(':', '.', $time);
    }

    private function durationLabel(float $duration): string
    {
        $formatted = rtrim(rtrim(number_format($duration, 2, '.', ''), '0'), '.');

        return ($formatted === '' ? '0' : $formatted) . ' jam';
    }
}
