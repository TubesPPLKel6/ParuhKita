<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Events\MessageSent;
use App\Services\ActivityLogService;
use App\Services\BadgeAwardService;
use App\Models\Conversation;
use App\Models\ConversationUserState;
use App\Models\JobApplication;
use App\Models\JobCategory;
use App\Models\JobPost;
use App\Models\Message;
use App\Models\UserBlock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class JobController extends Controller
{
    public function index(Request $request)
    {
        $viewer = $request->user();
        $jobs = JobPost::query()
            ->where('status', 'active')
            ->where(fn ($query) => $query->whereNull('application_deadline')->orWhereDate('application_deadline', '>=', now()->toDateString()))
            ->whereHas('merchantProfile', function ($query) use ($viewer) {
                $query->where('is_verified', true);
                if ($viewer->role === 'mahasiswa') {
                    $query->whereNotIn('user_id', UserBlock::blockedUserIdsQuery($viewer->id));
                }
            })
            ->with('merchantProfile:id,merchant_name,address,logo_path')
            ->withCount('applications')
            ->withExists([
                'applications as is_applied' => fn ($query) => $query->where('user_id', $request->user()->id),
            ])
            ->latest()
            ->get();

        return response()->json(['status' => true, 'data' => $jobs]);
    }

    public function show(Request $request, JobPost $jobPost)
    {
        $viewer = $request->user();
        $merchantUserId = $jobPost->merchantProfile?->user_id;
        $blockedMerchant = $viewer->role === 'mahasiswa'
            && $merchantUserId
            && UserBlock::query()
                ->where('blocker_id', $viewer->id)
                ->where('blocked_user_id', $merchantUserId)
                ->exists();

        abort_unless(
            $jobPost->status === 'active'
                && $jobPost->merchantProfile()->where('is_verified', true)->exists()
                && ! $blockedMerchant
                && (!$jobPost->application_deadline || $jobPost->application_deadline->toDateString() >= now()->toDateString()),
            404,
            'Lowongan tidak tersedia.'
        );

        $jobPost->load('merchantProfile:id,merchant_name,address,logo_path')
            ->loadCount('applications')
            ->loadExists(['applications as is_applied' => fn ($query) => $query->where('user_id', $request->user()->id)]);

        return response()->json(['status' => true, 'data' => $jobPost]);
    }

    public function merchantIndex(Request $request)
    {
        $profile = $this->verifiedMerchantProfile($request);
        $jobs = JobPost::where('merchant_profile_id', $profile->id)
            ->withCount('applications')
            ->with([
                'applications.student:id,name',
                'applications.student.studentProfile:id,user_id,university,major',
                'applications.feedbackReport:id,job_application_id,status',
            ])
            ->latest()
            ->get();

        return response()->json(['status' => true, 'data' => $jobs]);
    }

    public function store(Request $request)
    {
        $profile = $this->verifiedMerchantProfile($request);
        $validated = $this->validatedJobData($request);

        $job = $profile->jobPosts()->create($validated);

        ActivityLogService::logAuth('create', 'Menambahkan lowongan ' . $job->title, 'JobPost', $job->id);

        return response()->json([
            'status' => true,
            'message' => 'Lowongan berhasil dipublikasikan.',
            'data' => $job->loadCount('applications'),
        ], 201);
    }

    public function update(Request $request, JobPost $jobPost)
    {
        $profile = $this->verifiedMerchantProfile($request);
        abort_unless($jobPost->merchant_profile_id === $profile->id, 404);
        $validated = $this->validatedJobData($request);
        $jobPost->update($validated);

        ActivityLogService::logAuth('update', 'Memperbarui lowongan ' . $jobPost->title, 'JobPost', $jobPost->id);

        return response()->json([
            'status' => true,
            'message' => 'Lowongan berhasil diperbarui.',
            'data' => $jobPost->fresh()->loadCount('applications'),
        ]);
    }

    public function destroy(Request $request, JobPost $jobPost)
    {
        $profile = $this->verifiedMerchantProfile($request);
        abort_unless($jobPost->merchant_profile_id === $profile->id, 404);

        if ($jobPost->applications()->exists()) {
            $jobPost->update(['status' => 'archived']);
            ActivityLogService::logAuth('delete', 'Menghapus lowongan ' . $jobPost->title . ' (diarsipkan)', 'JobPost', $jobPost->id);

            return response()->json([
                'status' => true,
                'message' => 'Lowongan memiliki lamaran dan telah diarsipkan.',
                'data' => $jobPost->fresh(),
            ]);
        }

        ActivityLogService::logAuth('delete', 'Menghapus lowongan ' . $jobPost->title, 'JobPost', $jobPost->id);
        $jobPost->delete();

        return response()->json(['status' => true, 'message' => 'Lowongan berhasil dihapus.']);
    }

    public function apply(Request $request, JobPost $jobPost)
    {
        $studentProfile = $request->user()->studentProfile;
        abort_unless(
            $studentProfile?->is_verified && $studentProfile->verification_status === 'approved',
            403,
            'KTM harus terverifikasi admin sebelum mengajukan lamaran.'
        );
        abort_unless(
            $jobPost->status === 'active' && $jobPost->merchantProfile()->where('is_verified', true)->exists(),
            404,
            'Lowongan tidak tersedia.'
        );

        if ($jobPost->application_deadline && $jobPost->application_deadline->toDateString() < now()->toDateString()) {
            throw ValidationException::withMessages(['job' => 'Batas akhir lowongan ini sudah lewat.']);
        }

        if ($jobPost->applications()->count() >= (int) $jobPost->quota) {
            throw ValidationException::withMessages(['job' => 'Kuota lowongan ini sudah penuh.']);
        }

        if ($jobPost->applications()->where('user_id', $request->user()->id)->exists()) {
            throw ValidationException::withMessages(['job' => 'Kamu sudah melamar lowongan ini.']);
        }

        $validated = $request->validate([
            'motivation' => 'required|string|min:20|max:3000',
            'cv' => 'required|file|mimes:pdf|max:2048',
            'student_id' => 'required|file|mimes:pdf,jpg,jpeg,png|max:2048',
            'portfolio' => 'nullable|file|mimes:pdf|max:5120',
        ]);

        $storedFiles = [];
        try {
            foreach (['cv', 'student_id', 'portfolio'] as $type) {
                if ($request->hasFile($type)) {
                    $file = $request->file($type);
                    $storedFiles[$type] = [
                        'path' => $file->store('application-documents', 'local'),
                        'name' => $file->getClientOriginalName(),
                        'mime' => $file->getMimeType(),
                        'size' => $file->getSize(),
                    ];
                }
            }

            [$application, $welcomeMessage] = DB::transaction(function () use ($jobPost, $request, $validated, $storedFiles) {
                $application = $jobPost->applications()->create([
                    'user_id' => $request->user()->id,
                    'status' => 'pending',
                    'motivation' => $validated['motivation'],
                ]);

                foreach ($storedFiles as $type => $file) {
                    $application->documents()->create([
                        'document_type' => $type,
                        'original_name' => $file['name'],
                        'file_path' => $file['path'],
                        'mime_type' => $file['mime'],
                        'file_size' => $file['size'],
                    ]);
                }

                $application->statusHistories()->create([
                    'status' => 'submitted',
                    'note' => 'Formulir dan dokumen berhasil dikirim.',
                ]);

                $application->statusHistories()->create([
                    'status' => 'received',
                    'note' => 'Lamaran tercatat dan diteruskan ke ' . $jobPost->merchantProfile->merchant_name . '.',
                ]);

                $application->statusHistories()->create([
                    'status' => 'pending',
                    'note' => 'Masuk antrean peninjauan merchant.',
                ]);

                $conversation = Conversation::create(['job_application_id' => $application->id]);
                foreach ([$application->user_id, $jobPost->merchantProfile->user_id] as $userId) {
                    ConversationUserState::create([
                        'conversation_id' => $conversation->id,
                        'user_id' => $userId,
                    ]);
                }
                $welcomeMessage = Message::create([
                    'conversation_id' => $conversation->id,
                    'sender_id' => $application->user_id,
                    'body' => 'Hai, aku ' . $request->user()->name . '! Aku baru saja melamar posisi '
                        . $jobPost->title . ' di ' . $jobPost->merchantProfile->merchant_name
                        . '. Aku tertarik dengan kesempatan ini dan berharap bisa berdiskusi lebih lanjut. Terima kasih!',
                ]);

                return [$application, $welcomeMessage];
            });
        } catch (\Throwable $error) {
            foreach ($storedFiles as $file) {
                Storage::disk('local')->delete($file['path']);
            }
            throw $error;
        }

        event(new MessageSent($welcomeMessage->load('sender:id,name')));

        ActivityLogService::logAuth(
            'create',
            'Mengirim lamaran ' . $jobPost->title . ' di ' . $jobPost->merchantProfile->merchant_name,
            'JobApplication',
            $application->id
        );

        app(BadgeAwardService::class)->evaluateForStudent($application->user_id);

        return response()->json([
            'status' => true,
            'message' => 'Lamaran berhasil dikirim.',
            'data' => $application,
        ], 201);
    }

    public function studentApplications(Request $request)
    {
        $applications = JobApplication::where('user_id', $request->user()->id)
            ->with(['jobPost.merchantProfile:id,merchant_name,address', 'documents', 'statusHistories', 'student:id,name,email', 'student.studentProfile:user_id,university,major'])
            ->latest()
            ->get();

        return response()->json(['status' => true, 'data' => $applications]);
    }

    public function studentNotifications(Request $request)
    {
        abort_unless($request->user()->role === 'mahasiswa', 403, 'Akses hanya untuk mahasiswa.');

        $validated = $request->validate([
            'bookmark_ids' => 'sometimes|array|max:1000',
            'bookmark_ids.*' => 'required|integer|distinct',
        ]);
        $userId = $request->user()->id;
        $bookmarkIds = $validated['bookmark_ids'] ?? [];
        $today = now()->toDateString();

        $notifications = JobPost::query()
            ->select(['id', 'merchant_profile_id', 'title', 'application_deadline'])
            ->where('status', 'active')
            ->whereBetween('application_deadline', [$today, now()->addDays(7)->toDateString()])
            ->whereHas('merchantProfile', function ($query) use ($userId) {
                $query->where('is_verified', true)
                    ->whereNotIn('user_id', UserBlock::blockedUserIdsQuery($userId));
            })
            ->where(function ($query) use ($userId, $bookmarkIds) {
                $query->whereHas('applications', fn ($applications) => $applications->where('user_id', $userId))
                    ->orWhereIn('id', $bookmarkIds);
            })
            ->with('merchantProfile:id,merchant_name')
            ->withExists([
                'applications as is_applied' => fn ($query) => $query->where('user_id', $userId),
            ])
            ->orderBy('application_deadline')
            ->get()
            ->map(fn (JobPost $job) => [
                'id' => $job->id,
                'title' => $job->title,
                'application_deadline' => $job->application_deadline?->toDateString(),
                'merchant_profile' => [
                    'id' => $job->merchantProfile->id,
                    'merchant_name' => $job->merchantProfile->merchant_name,
                ],
                'is_applied' => (bool) $job->is_applied,
            ]);

        return response()->json(['status' => true, 'data' => $notifications]);
    }

    public function downloadApplicationDocument(Request $request, JobApplication $jobApplication, $documentId)
    {
        abort_unless($jobApplication->user_id === $request->user()->id, 404);
        $document = $jobApplication->documents()->findOrFail($documentId);
        abort_unless(Storage::disk('local')->exists($document->file_path), 404);

        return Storage::disk('local')->download($document->file_path, $document->original_name);
    }

    public function updateApplication(Request $request, JobApplication $jobApplication)
    {
        $profile = $this->verifiedMerchantProfile($request);
        abort_unless($jobApplication->jobPost()->where('merchant_profile_id', $profile->id)->exists(), 404);

        $validated = $request->validate([
            'status' => ['required', Rule::in(['pending', 'reviewing', 'interview', 'trial', 'accepted', 'rejected'])],
            'merchant_note' => 'nullable|string|max:2000|required_if:status,rejected',
        ]);

        $previousStatus = $jobApplication->status;
        $jobApplication->update($validated);
        if ($previousStatus !== $jobApplication->status) {
            $jobApplication->statusHistories()->create([
                'status' => $jobApplication->status,
                'note' => $jobApplication->merchant_note,
            ]);

            $candidateName = $jobApplication->load('student:id,name')->student?->name ?? 'pelamar';
            ActivityLogService::logAuth(
                'update',
                'Memperbarui status lamaran ' . $candidateName . ' ke ' . $jobApplication->status,
                'JobApplication',
                $jobApplication->id
            );

            app(BadgeAwardService::class)->evaluateForStudent($jobApplication->user_id);
        }

        return response()->json([
            'status' => true,
            'message' => 'Status lamaran berhasil diperbarui.',
            'data' => $jobApplication->fresh(),
        ]);
    }

    public function merchantJobApplicants(Request $request, JobPost $jobPost)
    {
        $profile = $this->verifiedMerchantProfile($request);
        abort_unless($jobPost->merchant_profile_id === $profile->id, 404, 'Lowongan tidak ditemukan.');

        $query = $jobPost->applications()
            ->with([
                'student:id,name,email',
                'student.studentProfile',
                'documents:id,job_application_id,document_type,original_name,mime_type,file_size',
                'statusHistories',
            ])
            ->latest();

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        return response()->json([
            'status' => true,
            'data' => [
                'job' => $jobPost->only(['id', 'title', 'category', 'subcategory', 'schedule', 'location', 'wage', 'quota', 'status', 'application_deadline']),
                'applicants' => $query->get(),
            ],
        ]);
    }

    public function merchantApplicationDetail(Request $request, JobApplication $jobApplication)
    {
        $profile = $this->verifiedMerchantProfile($request);
        abort_unless($jobApplication->jobPost()->where('merchant_profile_id', $profile->id)->exists(), 404, 'Lamaran tidak ditemukan.');

        $jobApplication->load([
            'jobPost:id,merchant_profile_id,title,category,subcategory,schedule,location,wage,quota,application_deadline',
            'student:id,name,email,phone',
            'student.studentProfile',
            'student.studentSkills',
            'student.studentAvailabilities',
            'student.studentCvs',
            'student.studentPortfolios',
            'documents',
            'statusHistories',
            'feedbackReport:id,job_application_id,status',
        ]);
        return response()->json([
            'status' => true,
            'data' => $jobApplication,
        ]);
    }

    public function merchantDownloadDocument(Request $request, JobApplication $jobApplication, $documentId)
    {
        $profile = $this->verifiedMerchantProfile($request);
        abort_unless($jobApplication->jobPost()->where('merchant_profile_id', $profile->id)->exists(), 404, 'Lamaran tidak ditemukan.');

        $document = $jobApplication->documents()->findOrFail($documentId);
        abort_unless(Storage::disk('local')->exists($document->file_path), 404, 'File dokumen tidak ditemukan.');

        return Storage::disk('local')->download($document->file_path, $document->original_name);
    }

    private function verifiedMerchantProfile(Request $request)
    {
        $profile = $request->user()->merchantProfile;
        abort_unless($profile && $profile->is_verified, 403, 'Usaha harus terverifikasi untuk mengelola lowongan.');

        return $profile;
    }

    private function validatedJobData(Request $request): array
    {
        $wage = $request->input('wage');
        if (is_numeric($wage) && (float) $wage < 0) {
            throw ValidationException::withMessages([
                'wage' => 'Nominal upah tidak boleh negatif.',
            ]);
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'category' => [
                'required',
                'string',
                Rule::exists('job_categories', 'name')->where('status', 'active'),
            ],
            'subcategory' => 'nullable|string|max:255',
            'schedule' => 'required|string|max:255',
            'location' => 'required|string|max:255',
            'wage' => 'required|integer|min:0',
            'quota' => 'required|integer|min:1',
            'description' => 'nullable|string|max:5000',
            'responsibilities' => 'nullable|string|max:5000',
            'qualifications' => 'nullable|string|max:5000',
            'application_deadline' => [
                'nullable',
                'date',
                'after_or_equal:' . $this->publishedDate($request),
            ],
        ]);
        $this->validateSubcategory($validated['category'], $validated['subcategory'] ?? null);
        $validated['wage'] = 'Rp. ' . number_format((int) $validated['wage'], 0, ',', '.') . ' per jam';

        return $validated;
    }

    private function publishedDate(Request $request): string
    {
        $jobPost = $request->route('jobPost');

        return $jobPost instanceof JobPost
            ? $jobPost->created_at->toDateString()
            : now()->toDateString();
    }

    private function validateSubcategory(string $categoryName, ?string $subcategoryName): void
    {
        if ($subcategoryName === null || $subcategoryName === '') {
            return;
        }

        $category = JobCategory::where('name', $categoryName)->first();
        if (!$category || !$category->subcategories()->where('name', $subcategoryName)->exists()) {
            throw ValidationException::withMessages([
                'subcategory' => 'Subkategori tidak sesuai dengan kategori yang dipilih.',
            ]);
        }
    }
}
