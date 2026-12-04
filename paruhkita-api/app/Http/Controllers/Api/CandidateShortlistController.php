<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CandidateShortlist;
use App\Models\CandidateShortlistItem;
use App\Models\MerchantProfile;
use App\Models\User;
use App\Services\ActivityLogService;
use App\Services\TalentProfileService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CandidateShortlistController extends Controller
{
    public function __construct(private TalentProfileService $talent)
    {
    }

    /**
     * GET /api/v1/merchant/shortlists
     */
    public function index(Request $request)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);

        $validated = $request->validate([
            'q' => 'nullable|string|max:150',
        ]);

        $query = CandidateShortlist::query()
            ->where('merchant_profile_id', $merchantProfile->id)
            ->with(['items' => fn ($builder) => $builder->with('student:id,name')->latest('id')])
            ->withCount('items');

        if (!empty($validated['q'])) {
            $search = mb_strtolower(trim($validated['q']));
            $query->whereRaw('LOWER(name) LIKE ?', ["%{$search}%"]);
        }

        $shortlists = $query->latest('updated_at')->latest('id')->get();

        return response()->json([
            'status' => true,
            'data' => $shortlists->map(fn (CandidateShortlist $shortlist) => $this->formatShortlist($shortlist))->values(),
            'meta' => [
                'total' => $shortlists->count(),
            ],
        ]);
    }

    /**
     * POST /api/v1/merchant/shortlists
     */
    public function store(Request $request)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $validated = $this->validateShortlistPayload($request);

        $shortlist = $merchantProfile->candidateShortlists()->create($validated);

        ActivityLogService::logAuth(
            'create',
            'Membuat daftar shortlist kandidat "' . $shortlist->name . '"',
            'CandidateShortlist',
            $shortlist->id
        );

        return response()->json([
            'status' => true,
            'message' => 'Daftar shortlist berhasil dibuat.',
            'data' => $this->formatShortlist($shortlist->loadCount('items')),
        ], 201);
    }

    /**
     * GET /api/v1/merchant/shortlists/{shortlist}
     */
    public function show(Request $request, CandidateShortlist $shortlist)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $this->authorizeOwnership($merchantProfile, $shortlist);

        $shortlist->load([
            'items' => fn ($builder) => $builder->with([
                'student' => fn ($query) => $query->with([
                    'studentProfile',
                    'studentSkills',
                    'studentAvailabilities',
                    'studentPortfolios' => fn ($portfolio) => $portfolio->orderByDesc('created_at'),
                ]),
            ])->latest('id'),
        ]);

        return response()->json([
            'status' => true,
            'data' => $this->formatShortlist($shortlist, withCandidates: true),
        ]);
    }

    /**
     * PUT /api/v1/merchant/shortlists/{shortlist}
     */
    public function update(Request $request, CandidateShortlist $shortlist)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $this->authorizeOwnership($merchantProfile, $shortlist);

        $validated = $this->validateShortlistPayload($request);
        $shortlist->update($validated);

        ActivityLogService::logAuth(
            'update',
            'Memperbarui daftar shortlist kandidat "' . $shortlist->name . '"',
            'CandidateShortlist',
            $shortlist->id
        );

        return response()->json([
            'status' => true,
            'message' => 'Daftar shortlist berhasil diperbarui.',
            'data' => $this->formatShortlist($shortlist->fresh()->loadCount('items')),
        ]);
    }

    /**
     * DELETE /api/v1/merchant/shortlists/{shortlist}
     */
    public function destroy(Request $request, CandidateShortlist $shortlist)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $this->authorizeOwnership($merchantProfile, $shortlist);

        $name = $shortlist->name;
        $shortlistId = $shortlist->id;
        $shortlist->delete();

        ActivityLogService::logAuth(
            'delete',
            'Menghapus daftar shortlist kandidat "' . $name . '"',
            'CandidateShortlist',
            $shortlistId
        );

        return response()->json([
            'status' => true,
            'message' => 'Daftar shortlist berhasil dihapus.',
        ]);
    }

    /**
     * POST /api/v1/merchant/shortlists/{shortlist}/items
     */
    public function storeItem(Request $request, CandidateShortlist $shortlist)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $this->authorizeOwnership($merchantProfile, $shortlist);

        $validated = $request->validate([
            'student_user_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->where(fn ($query) => $query->where('role', 'mahasiswa')),
            ],
            'note' => 'nullable|string|max:1000',
        ], [
            'student_user_id.required' => 'Kandidat wajib dipilih.',
            'student_user_id.exists' => 'Kandidat yang dipilih tidak valid.',
            'note.max' => 'Catatan evaluasi maksimal 1.000 karakter.',
        ]);

        $alreadyExists = $shortlist->items()
            ->where('student_user_id', $validated['student_user_id'])
            ->exists();

        if ($alreadyExists) {
            return response()->json([
                'status' => false,
                'message' => 'Kandidat sudah ada di daftar shortlist ini.',
            ], 422);
        }

        $item = $shortlist->items()->create($validated);

        ActivityLogService::logAuth(
            'create',
            'Menambahkan kandidat ke daftar shortlist "' . $shortlist->name . '"',
            'CandidateShortlistItem',
            $item->id
        );

        $item->load([
            'student' => fn ($query) => $query->with([
                'studentProfile',
                'studentSkills',
                'studentAvailabilities',
                'studentPortfolios' => fn ($portfolio) => $portfolio->orderByDesc('created_at'),
            ]),
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Kandidat berhasil ditambahkan ke shortlist.',
            'data' => $this->formatItem($item, $shortlist),
        ], 201);
    }

    /**
     * PUT /api/v1/merchant/shortlists/{shortlist}/items/{item}
     */
    public function updateItem(Request $request, CandidateShortlist $shortlist, CandidateShortlistItem $item)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $this->authorizeOwnership($merchantProfile, $shortlist);
        $this->authorizeItemOwnership($shortlist, $item);

        $validated = $request->validate([
            'note' => 'nullable|string|max:1000',
        ], [
            'note.max' => 'Catatan evaluasi maksimal 1.000 karakter.',
        ]);

        $item->update($validated);
        $item->load([
            'student' => fn ($query) => $query->with([
                'studentProfile',
                'studentSkills',
                'studentAvailabilities',
                'studentPortfolios' => fn ($portfolio) => $portfolio->orderByDesc('created_at'),
            ]),
        ]);

        ActivityLogService::logAuth(
            'update',
            'Memperbarui catatan kandidat pada daftar shortlist "' . $shortlist->name . '"',
            'CandidateShortlistItem',
            $item->id
        );

        return response()->json([
            'status' => true,
            'message' => 'Catatan kandidat berhasil diperbarui.',
            'data' => $this->formatItem($item, $shortlist),
        ]);
    }

    /**
     * DELETE /api/v1/merchant/shortlists/{shortlist}/items/{item}
     */
    public function destroyItem(Request $request, CandidateShortlist $shortlist, CandidateShortlistItem $item)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);
        $this->authorizeOwnership($merchantProfile, $shortlist);
        $this->authorizeItemOwnership($shortlist, $item);

        $itemId = $item->id;
        $item->delete();

        ActivityLogService::logAuth(
            'delete',
            'Menghapus kandidat dari daftar shortlist "' . $shortlist->name . '"',
            'CandidateShortlistItem',
            $itemId
        );

        return response()->json([
            'status' => true,
            'message' => 'Kandidat berhasil dihapus dari shortlist.',
        ]);
    }

    private function resolveMerchantProfile(Request $request): MerchantProfile
    {
        $user = $request->user();
        abort_unless($user && $user->role === 'merchant', 403, 'Akses ditolak untuk peran akun ini.');

        $profile = $user->merchantProfile;
        abort_unless($profile !== null, 404, 'Profil merchant tidak ditemukan.');

        return $profile;
    }

    private function authorizeOwnership(MerchantProfile $merchantProfile, CandidateShortlist $shortlist): void
    {
        abort_unless(
            $shortlist->merchant_profile_id === $merchantProfile->id,
            403,
            'Anda tidak memiliki akses untuk mengelola daftar shortlist ini.'
        );
    }

    private function authorizeItemOwnership(CandidateShortlist $shortlist, CandidateShortlistItem $item): void
    {
        abort_unless(
            $item->candidate_shortlist_id === $shortlist->id,
            404,
            'Kandidat tidak ditemukan pada daftar shortlist ini.'
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function validateShortlistPayload(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'nullable|string|max:1000',
        ], [
            'name.required' => 'Nama daftar shortlist wajib diisi.',
            'name.max' => 'Nama daftar shortlist maksimal 150 karakter.',
            'description.max' => 'Deskripsi daftar shortlist maksimal 1.000 karakter.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatShortlist(CandidateShortlist $shortlist, bool $withCandidates = false): array
    {
        $payload = [
            'id' => $shortlist->id,
            'name' => $shortlist->name,
            'description' => $shortlist->description,
            'items_count' => $shortlist->items_count ?? $shortlist->items->count(),
            'items' => $shortlist->items
                ->map(fn (CandidateShortlistItem $item) => $withCandidates
                    ? $this->formatItem($item, $shortlist)
                    : [
                        'id' => $item->id,
                        'student_user_id' => $item->student_user_id,
                        'candidate_name' => $item->student?->name,
                        'note' => $item->note,
                    ])
                ->values(),
            'created_at' => $shortlist->created_at,
            'updated_at' => $shortlist->updated_at,
        ];

        return $payload;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatItem(CandidateShortlistItem $item, CandidateShortlist $shortlist): array
    {
        $candidate = $item->student ? $this->talent->format($item->student, [
            $item->student->id => [[
                'item_id' => $item->id,
                'id' => $shortlist->id,
                'name' => $shortlist->name,
                'note' => $item->note,
            ]],
        ]) : null;

        return [
            'id' => $item->id,
            'student_user_id' => $item->student_user_id,
            'note' => $item->note,
            'created_at' => $item->created_at,
            'updated_at' => $item->updated_at,
            'candidate' => $candidate,
        ];
    }
}
