<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\MerchantProfile;
use App\Models\PerformanceEvaluation;
use App\Services\ActivityLogService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class WorkPerformanceController extends Controller
{
    private const EDITABLE_STATUSES = ['accepted', 'completed'];

    /**
     * GET /api/v1/merchant/work-history
     * Daftar pekerja aktif dan pekerja yang sudah menyelesaikan masa kerja.
     */
    public function index(Request $request)
    {
        $profile = $this->resolveMerchantProfile($request);

        $validated = $request->validate([
            'status' => ['nullable', Rule::in(['all', 'completed', 'active'])],
            'evaluation_status' => ['nullable', Rule::in(['all', 'none', 'draft', 'published'])],
            'q' => 'nullable|string|max:150',
        ]);

        $applications = JobApplication::query()
            ->whereHas('jobPost', fn ($query) => $query->where('merchant_profile_id', $profile->id))
            ->whereIn('status', self::EDITABLE_STATUSES)
            ->with([
                'jobPost:id,merchant_profile_id,title,location,schedule,wage',
                'student:id,name,email,phone',
                'student.studentProfile',
                'performanceEvaluation',
            ])
            ->orderByDesc('completed_at')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get();

        $summary = $this->summary($applications);

        $status = $validated['status'] ?? 'all';
        $evaluationStatus = $validated['evaluation_status'] ?? 'all';
        $search = mb_strtolower(trim((string) ($validated['q'] ?? '')));

        $workers = $applications
            ->filter(function (JobApplication $application) use ($status) {
                $isCompleted = $this->isCompleted($application);

                return match ($status) {
                    'completed' => $isCompleted,
                    'active' => !$isCompleted,
                    default => true,
                };
            })
            ->filter(function (JobApplication $application) use ($evaluationStatus) {
                $evaluation = $application->performanceEvaluation;

                return match ($evaluationStatus) {
                    'none' => $evaluation === null,
                    'draft' => $evaluation?->status === PerformanceEvaluation::STATUS_DRAFT,
                    'published' => $evaluation?->status === PerformanceEvaluation::STATUS_PUBLISHED,
                    default => true,
                };
            })
            ->filter(function (JobApplication $application) use ($search) {
                if ($search === '') {
                    return true;
                }

                $haystack = mb_strtolower(
                    ($application->student?->name ?? '') . ' ' . ($application->jobPost?->title ?? '')
                );

                return str_contains($haystack, $search);
            })
            ->values();

        return response()->json([
            'status' => true,
            'data' => [
                'summary' => $summary,
                'workers' => $workers->map(fn (JobApplication $application) => $this->formatWorker($application))->values(),
            ],
            'meta' => [
                'total' => $workers->count(),
            ],
        ]);
    }

    /**
     * POST /api/v1/merchant/work-history/{jobApplication}/complete
     */
    public function complete(Request $request, JobApplication $jobApplication)
    {
        $profile = $this->resolveMerchantProfile($request);
        $this->authorizeApplication($profile, $jobApplication);

        if (!in_array($jobApplication->status, self::EDITABLE_STATUSES, true)) {
            throw ValidationException::withMessages([
                'status' => 'Hanya mahasiswa dengan status pekerjaan diterima yang dapat ditandai selesai.',
            ]);
        }

        if (!$this->isCompleted($jobApplication)) {
            $jobApplication->update(['completed_at' => now()]);

            ActivityLogService::logAuth(
                'update',
                'Menandai pekerjaan ' . ($jobApplication->student?->name ?? 'mahasiswa') . ' sebagai selesai',
                'JobApplication',
                $jobApplication->id
            );
        }

        $jobApplication->load([
            'jobPost:id,merchant_profile_id,title,location,schedule,wage',
            'student:id,name,email,phone',
            'student.studentProfile',
            'performanceEvaluation',
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Pekerjaan berhasil ditandai selesai. Penilaian kinerja kini dapat diberikan.',
            'data' => $this->formatWorker($jobApplication),
        ]);
    }

    /**
     * POST /api/v1/merchant/work-history/{jobApplication}/evaluation
     */
    public function storeEvaluation(Request $request, JobApplication $jobApplication)
    {
        $profile = $this->resolveMerchantProfile($request);
        $this->authorizeApplication($profile, $jobApplication);

        if (!$this->isCompleted($jobApplication)) {
            throw ValidationException::withMessages([
                'work_status' => 'Penilaian hanya dapat diberikan setelah pekerjaan ditandai selesai.',
            ]);
        }

        if ($jobApplication->performanceEvaluation()->exists()) {
            throw ValidationException::withMessages([
                'evaluation' => 'Penilaian untuk pekerjaan ini sudah ada. Gunakan menu ubah penilaian.',
            ]);
        }

        $validated = $this->validatePayload($request);
        $isPublish = $validated['action'] === 'publish';

        $evaluation = PerformanceEvaluation::create([
            'merchant_profile_id' => $profile->id,
            'job_application_id' => $jobApplication->id,
            'student_user_id' => $jobApplication->user_id,
            'rating' => $validated['rating'],
            'note' => $validated['note'],
            'status' => $isPublish ? PerformanceEvaluation::STATUS_PUBLISHED : PerformanceEvaluation::STATUS_DRAFT,
            'published_at' => $isPublish ? now() : null,
        ]);

        ActivityLogService::logAuth(
            'create',
            ($isPublish ? 'Mempublikasikan' : 'Menyimpan draf') . ' penilaian kinerja ' . ($jobApplication->student?->name ?? 'mahasiswa'),
            'PerformanceEvaluation',
            $evaluation->id
        );

        return response()->json([
            'status' => true,
            'message' => $isPublish
                ? 'Penilaian kinerja berhasil dipublikasikan.'
                : 'Draf penilaian kinerja berhasil disimpan.',
            'data' => $this->formatEvaluation($evaluation->fresh()),
        ], 201);
    }

    /**
     * PUT /api/v1/merchant/performance-evaluations/{performanceEvaluation}
     */
    public function updateEvaluation(Request $request, PerformanceEvaluation $performanceEvaluation)
    {
        $profile = $this->resolveMerchantProfile($request);
        $this->authorizeEvaluation($profile, $performanceEvaluation);

        if (!$performanceEvaluation->isEditable()) {
            throw ValidationException::withMessages([
                'evaluation' => 'Batas waktu perubahan penilaian sudah lewat. Penilaian yang dipublikasikan kini terkunci.',
            ]);
        }

        $validated = $this->validatePayload($request);

        if ($performanceEvaluation->isPublished() && $validated['action'] === 'draft') {
            throw ValidationException::withMessages([
                'action' => 'Penilaian yang sudah dipublikasikan tidak dapat dikembalikan menjadi draf.',
            ]);
        }

        $attributes = [
            'rating' => $validated['rating'],
            'note' => $validated['note'],
        ];

        if (!$performanceEvaluation->isPublished() && $validated['action'] === 'publish') {
            $attributes['status'] = PerformanceEvaluation::STATUS_PUBLISHED;
            $attributes['published_at'] = now();
        }

        $performanceEvaluation->update($attributes);

        ActivityLogService::logAuth(
            'update',
            'Memperbarui penilaian kinerja ' . ($performanceEvaluation->student?->name ?? 'mahasiswa'),
            'PerformanceEvaluation',
            $performanceEvaluation->id
        );

        return response()->json([
            'status' => true,
            'message' => $performanceEvaluation->isPublished()
                ? 'Penilaian kinerja berhasil diperbarui.'
                : 'Draf penilaian kinerja berhasil diperbarui.',
            'data' => $this->formatEvaluation($performanceEvaluation->fresh()),
        ]);
    }

    /**
     * DELETE /api/v1/merchant/performance-evaluations/{performanceEvaluation}
     */
    public function destroyEvaluation(Request $request, PerformanceEvaluation $performanceEvaluation)
    {
        $profile = $this->resolveMerchantProfile($request);
        $this->authorizeEvaluation($profile, $performanceEvaluation);

        if (!$performanceEvaluation->canDelete()) {
            throw ValidationException::withMessages([
                'evaluation' => 'Penilaian yang sudah dipublikasikan tidak dapat dihapus.',
            ]);
        }

        $performanceEvaluation->delete();

        ActivityLogService::logAuth(
            'delete',
            'Menghapus draf penilaian kinerja ' . ($performanceEvaluation->student?->name ?? 'mahasiswa'),
            'PerformanceEvaluation',
            $performanceEvaluation->id
        );

        return response()->json([
            'status' => true,
            'message' => 'Draf penilaian kinerja berhasil dihapus.',
        ]);
    }

    /**
     * GET /api/v1/student/performance-history
     */
    public function studentHistory(Request $request)
    {
        $user = $request->user();
        abort_unless($user->role === 'mahasiswa', 403, 'Akses hanya untuk mahasiswa.');

        $evaluations = PerformanceEvaluation::query()
            ->where('student_user_id', $user->id)
            ->where('status', PerformanceEvaluation::STATUS_PUBLISHED)
            ->with([
                'merchantProfile:id,user_id,merchant_name,category,address,logo_path',
                'jobApplication:id,job_post_id',
                'jobApplication.jobPost:id,title,location,schedule,wage',
            ])
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get();

        $average = $evaluations->avg('rating');

        return response()->json([
            'status' => true,
            'data' => $evaluations->map(fn (PerformanceEvaluation $evaluation) => $this->formatStudentEvaluation($evaluation))->values(),
            'meta' => [
                'total' => $evaluations->count(),
                'average_rating' => $average === null ? null : round((float) $average, 2),
            ],
        ]);
    }

    private function resolveMerchantProfile(Request $request): MerchantProfile
    {
        $user = $request->user();
        abort_unless($user && $user->role === 'merchant', 403, 'Akses ditolak untuk peran akun ini.');

        $profile = $user->merchantProfile;
        abort_unless($profile !== null, 404, 'Profil merchant tidak ditemukan.');
        abort_unless($profile->is_verified, 403, 'Usaha harus terverifikasi untuk menilai kinerja mahasiswa.');

        return $profile;
    }

    private function authorizeApplication(MerchantProfile $profile, JobApplication $application): void
    {
        abort_unless(
            $application->jobPost()->where('merchant_profile_id', $profile->id)->exists(),
            404,
            'Data pekerjaan tidak ditemukan.'
        );
    }

    private function authorizeEvaluation(MerchantProfile $profile, PerformanceEvaluation $evaluation): void
    {
        abort_unless(
            $evaluation->merchant_profile_id === $profile->id,
            403,
            'Anda tidak memiliki akses untuk mengelola penilaian ini.'
        );
    }

    /**
     * @return array{rating: int, note: string, action: string}
     */
    private function validatePayload(Request $request): array
    {
        return $request->validate([
            'rating' => 'required|integer|between:1,5',
            'note' => 'required|string|min:10|max:5000',
            'action' => ['required', Rule::in(['draft', 'publish'])],
        ], [
            'rating.required' => 'Rating wajib diisi.',
            'rating.integer' => 'Rating harus berupa angka.',
            'rating.between' => 'Rating harus berada di antara 1 sampai 5.',
            'note.required' => 'Catatan evaluasi wajib diisi.',
            'note.min' => 'Catatan evaluasi minimal 10 karakter.',
            'note.max' => 'Catatan evaluasi maksimal 5.000 karakter.',
            'action.required' => 'Aksi penyimpanan wajib dipilih.',
            'action.in' => 'Aksi penyimpanan tidak valid.',
        ]);
    }

    private function isCompleted(JobApplication $application): bool
    {
        return $application->completed_at !== null || $application->status === 'completed';
    }

    /**
     * @param  \Illuminate\Support\Collection<int, JobApplication>  $applications
     * @return array<string, int|float|null>
     */
    private function summary($applications): array
    {
        $completed = $applications->filter(fn (JobApplication $application) => $this->isCompleted($application));
        $evaluated = $completed->filter(fn (JobApplication $application) => $application->performanceEvaluation !== null);
        $published = $completed->filter(
            fn (JobApplication $application) => $application->performanceEvaluation?->status === PerformanceEvaluation::STATUS_PUBLISHED
        );
        $average = $published->avg(fn (JobApplication $application) => $application->performanceEvaluation?->rating);

        return [
            'completed' => $completed->count(),
            'active' => $applications->count() - $completed->count(),
            'evaluated' => $evaluated->count(),
            'draft' => $completed->filter(
                fn (JobApplication $application) => $application->performanceEvaluation?->status === PerformanceEvaluation::STATUS_DRAFT
            )->count(),
            'published' => $published->count(),
            'pending_evaluation' => $completed->count() - $evaluated->count(),
            'average_rating' => $average === null ? null : round((float) $average, 2),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatWorker(JobApplication $application): array
    {
        $student = $application->student;
        $profile = $student?->studentProfile;
        $job = $application->jobPost;

        return [
            'id' => $application->id,
            'status' => $application->status,
            'work_status' => $this->isCompleted($application) ? 'completed' : 'active',
            'completed_at' => $application->completed_at?->toISOString(),
            'applied_at' => $application->created_at?->toISOString(),
            'student' => $student ? [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'phone' => $student->phone,
                'photo_url' => $profile?->photo_url,
                'university' => $profile?->university,
                'faculty' => $profile?->faculty,
                'major' => $profile?->major,
                'degree_level' => $profile?->degree_level,
                'is_verified' => (bool) ($profile?->is_verified ?? false),
            ] : null,
            'job' => $job ? [
                'id' => $job->id,
                'title' => $job->title,
                'location' => $job->location,
                'schedule' => $job->schedule,
                'wage' => $job->wage,
            ] : null,
            'evaluation' => $application->performanceEvaluation
                ? $this->formatEvaluation($application->performanceEvaluation)
                : null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatEvaluation(PerformanceEvaluation $evaluation): array
    {
        $deadline = $evaluation->editDeadline();

        return [
            'id' => $evaluation->id,
            'rating' => $evaluation->rating,
            'note' => $evaluation->note,
            'status' => $evaluation->status,
            'published_at' => $evaluation->published_at?->toISOString(),
            'updated_at' => $evaluation->updated_at?->toISOString(),
            'is_published' => $evaluation->isPublished(),
            'is_editable' => $evaluation->isEditable(),
            'is_locked' => !$evaluation->isEditable(),
            'can_delete' => $evaluation->canDelete(),
            'edit_deadline' => $deadline?->toISOString(),
            'edit_window_days' => PerformanceEvaluation::EDIT_WINDOW_DAYS,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatStudentEvaluation(PerformanceEvaluation $evaluation): array
    {
        $merchant = $evaluation->merchantProfile;
        $job = $evaluation->jobApplication?->jobPost;

        return [
            'id' => $evaluation->id,
            'rating' => $evaluation->rating,
            'note' => $evaluation->note,
            'published_at' => $evaluation->published_at?->toISOString(),
            'is_read_only' => true,
            'merchant' => $merchant ? [
                'id' => $merchant->id,
                'merchant_name' => $merchant->merchant_name,
                'category' => $merchant->category,
                'address' => $merchant->address,
                'logo_path' => $merchant->logo_path,
            ] : null,
            'job' => $job ? [
                'id' => $job->id,
                'title' => $job->title,
                'location' => $job->location,
                'schedule' => $job->schedule,
                'wage' => $job->wage,
            ] : null,
        ];
    }
}
