<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MerchantProfile;
use App\Models\User;
use App\Models\UserBlock;
use App\Services\TalentProfileService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TalentSearchController extends Controller
{
    public function __construct(private TalentProfileService $talent)
    {
    }

    /**
     * GET /api/v1/merchant/talent-search
     * Cari kandidat mahasiswa berdasarkan keterampilan, pengalaman,
     * portofolio, dan ketersediaan waktu.
     */
    public function index(Request $request)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);

        $validated = $request->validate([
            'q' => 'nullable|string|max:150',
            'skills' => 'nullable',
            'day' => ['nullable', 'string', Rule::in(TalentProfileService::DAYS)],
            'min_hours' => 'nullable|numeric|min:0|max:24',
            'has_portfolio' => 'nullable|boolean',
            'has_experience' => 'nullable|boolean',
            'sort' => ['nullable', 'string', Rule::in(['recent', 'name', 'availability'])],
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:50',
        ]);

        $filters = [
            'q' => $validated['q'] ?? null,
            'skills' => $validated['skills'] ?? [],
            'day' => $validated['day'] ?? null,
            'min_hours' => $validated['min_hours'] ?? null,
            'has_portfolio' => (bool) ($validated['has_portfolio'] ?? false),
            'has_experience' => (bool) ($validated['has_experience'] ?? false),
            'sort' => $validated['sort'] ?? 'recent',
        ];

        $query = $this->talent->baseQuery()
            ->whereNotIn('users.id', UserBlock::blockedUserIdsQuery($request->user()->id));
        $query = $this->talent->applyFilters($query, $filters);
        $paginator = $query->paginate((int) ($validated['per_page'] ?? 9));

        $users = collect($paginator->items());
        $membership = $this->talent->membershipFor($users->pluck('id'), $merchantProfile->id);

        return response()->json([
            'status' => true,
            'data' => $users->map(fn (User $user) => $this->talent->format($user, $membership))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
            ],
            'filters' => [
                'available_days' => TalentProfileService::DAYS,
                'skill_suggestions' => $this->talent->skillSuggestions(),
            ],
        ]);
    }

    /**
     * GET /api/v1/merchant/talent-search/{student}
     * Detail profil kandidat mahasiswa.
     */
    public function show(Request $request, User $student)
    {
        $merchantProfile = $this->resolveMerchantProfile($request);

        $student = User::query()
            ->whereKey($student->id)
            ->where('role', 'mahasiswa')
            ->where('account_status', 'active')
            ->whereNotIn('users.id', UserBlock::blockedUserIdsQuery($request->user()->id))
            ->whereHas('studentProfile', fn ($query) => $query->where('is_profile_public', true))
            ->with([
                'studentProfile',
                'studentSkills',
                'studentAvailabilities',
                'studentPortfolios' => fn ($query) => $query->orderByDesc('created_at'),
            ])
            ->firstOrFail();

        $membership = $this->talent->membershipFor(collect([$student->id]), $merchantProfile->id);

        return response()->json([
            'status' => true,
            'data' => $this->talent->format($student, $membership),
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
}
