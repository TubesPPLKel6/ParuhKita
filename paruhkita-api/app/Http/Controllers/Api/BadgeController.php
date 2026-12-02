<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Badge;
use App\Models\UserBadge;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class BadgeController extends Controller
{
    private const CRITERIA_TYPES = ['verified_shifts', 'on_time_shifts', 'verified_hours'];

    // =============================================
    //  ADMIN - MASTER BADGE
    // =============================================

    public function adminIndex()
    {
        $badges = Badge::query()
            ->withCount('userBadges')
            ->orderBy('id')
            ->get()
            ->map(fn (Badge $badge) => $this->formatBadge($badge, true));

        return response()->json([
            'status' => true,
            'data' => $badges,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validatePayload($request);
        unset($validated['icon']);

        if ($request->hasFile('icon')) {
            $validated['icon_path'] = $this->storeIcon($request);
        }

        $validated['criteria_label'] = $this->resolveLabel($validated);

        $badge = Badge::create($validated);

        return response()->json([
            'status' => true,
            'message' => 'Jenis badge berhasil dibuat.',
            'data' => $this->formatBadge($badge, true),
        ], 201);
    }

    public function update(Request $request, Badge $badge)
    {
        $validated = $this->validatePayload($request);
        unset($validated['icon']);

        if ($request->hasFile('icon')) {
            $this->deleteIcon($badge->icon_path);
            $validated['icon_path'] = $this->storeIcon($request);
        }

        $validated['criteria_label'] = $this->resolveLabel($validated, $badge);
        $badge->update($validated);

        return response()->json([
            'status' => true,
            'message' => 'Jenis badge berhasil diperbarui.',
            'data' => $this->formatBadge($badge->fresh(), true),
        ]);
    }

    public function destroy(Badge $badge)
    {
        $this->deleteIcon($badge->icon_path);
        $badge->delete();

        return response()->json([
            'status' => true,
            'message' => 'Jenis badge berhasil dihapus.',
        ]);
    }

    // =============================================
    //  ADMIN - PENCAPAIAN MAHASISWA
    // =============================================

    public function userBadgeIndex()
    {
        $records = UserBadge::query()
            ->with(['user:id,name', 'user.studentProfile:id,user_id,university', 'badge'])
            ->orderByDesc('awarded_at')
            ->orderByDesc('id')
            ->get();

        $data = $records->map(fn (UserBadge $record) => [
            'id' => $record->id,
            'user' => [
                'id' => $record->user?->id,
                'name' => $record->user?->name ?? '-',
                'university' => $record->user?->studentProfile?->university ?? '-',
            ],
            'badge' => $record->badge ? $this->formatBadge($record->badge) : null,
            'awarded_at' => $record->awarded_at?->toISOString(),
            'awarded_at_label' => $record->awarded_at?->format('d/m/Y') ?? '-',
        ]);

        return response()->json([
            'status' => true,
            'data' => $data,
            'meta' => [
                'total_achievements' => $data->count(),
                'total_students' => $records->pluck('user_id')->unique()->count(),
            ],
        ]);
    }

    public function destroyUserBadge(UserBadge $userBadge)
    {
        $userBadge->delete();

        return response()->json([
            'status' => true,
            'message' => 'Pencapaian mahasiswa berhasil dibatalkan.',
        ]);
    }

    // =============================================
    //  MAHASISWA
    // =============================================

    public function studentBadges(Request $request)
    {
        $user = $request->user();

        $earned = UserBadge::query()
            ->with('badge')
            ->where('user_id', $user->id)
            ->orderByDesc('awarded_at')
            ->orderByDesc('id')
            ->get()
            ->filter(fn (UserBadge $record) => $record->badge !== null);

        $earnedBadgeIds = $earned->pluck('badge_id')->all();

        $locked = Badge::query()
            ->whereNotIn('id', $earnedBadgeIds)
            ->orderBy('id')
            ->get();

        return response()->json([
            'status' => true,
            'data' => [
                'earned_count' => $earned->count(),
                'earned_badges' => $earned->map(fn (UserBadge $record) => array_merge(
                    $this->formatBadge($record->badge),
                    [
                        'user_badge_id' => $record->id,
                        'awarded_at' => $record->awarded_at?->toISOString(),
                        'awarded_at_label' => $record->awarded_at?->format('d/m/Y') ?? '-',
                    ]
                ))->values(),
                'locked_badges' => $locked->map(fn (Badge $badge) => $this->formatBadge($badge))->values(),
            ],
        ]);
    }

    // =============================================
    //  HELPER
    // =============================================

    private function validatePayload(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string|max:2000',
            'criteria_type' => ['required', 'string', Rule::in(self::CRITERIA_TYPES)],
            'criteria_target' => 'required|integer|min:1|max:100000',
            'criteria_label' => 'sometimes|nullable|string|max:255',
            'icon' => 'sometimes|nullable|file|mimes:jpg,jpeg,png,webp,svg|max:2048',
        ], [
            'name.required' => 'Nama badge wajib diisi.',
            'description.required' => 'Deskripsi badge wajib diisi.',
            'criteria_type.required' => 'Jenis kriteria wajib dipilih.',
            'criteria_type.in' => 'Jenis kriteria tidak valid.',
            'criteria_target.required' => 'Target kriteria wajib diisi.',
            'criteria_target.min' => 'Target kriteria minimal 1.',
            'icon.mimes' => 'Ikon harus berupa gambar JPG, PNG, WEBP, atau SVG.',
            'icon.max' => 'Ukuran ikon maksimal 2MB.',
        ]);
    }

    private function resolveLabel(array $data, ?Badge $existing = null): string
    {
        if (! empty($data['criteria_label'])) {
            return $data['criteria_label'];
        }

        $target = (int) ($data['criteria_target'] ?? $existing?->criteria_target ?? 0);
        $type = $data['criteria_type'] ?? $existing?->criteria_type;

        return match ($type) {
            'verified_shifts' => "Minimal {$target} shift terverifikasi",
            'on_time_shifts' => "Minimal {$target} shift tepat waktu",
            'verified_hours' => "Minimal {$target} jam terverifikasi",
            default => "Minimal {$target} pencapaian",
        };
    }

    private function storeIcon(Request $request): string
    {
        $path = $request->file('icon')->store('badges', 'public');

        return '/storage/' . $path;
    }

    private function deleteIcon(?string $iconPath): void
    {
        if (! $iconPath) {
            return;
        }

        $relativePath = preg_replace('#^.*?/storage/#', '', $iconPath);
        if ($relativePath) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    private function formatBadge(Badge $badge, bool $withCount = false): array
    {
        $data = [
            'id' => $badge->id,
            'name' => $badge->name,
            'description' => $badge->description,
            'icon_path' => $badge->icon_path,
            'criteria_type' => $badge->criteria_type,
            'criteria_target' => $badge->criteria_target,
            'criteria_label' => $badge->criteria_label,
            'created_at' => $badge->created_at?->toISOString(),
            'updated_at' => $badge->updated_at?->toISOString(),
        ];

        if ($withCount) {
            $data['user_badges_count'] = (int) ($badge->user_badges_count ?? 0);
        }

        return $data;
    }
}
