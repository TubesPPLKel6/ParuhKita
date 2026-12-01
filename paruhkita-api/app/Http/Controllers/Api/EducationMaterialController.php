<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EducationMaterial;
use App\Models\StudentMaterialProgress;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class EducationMaterialController extends Controller
{
    private function ensureStudent(Request $request): void
    {
        abort_unless(
            in_array($request->user()->role, ['mahasiswa', 'student'], true),
            403,
            'Fitur materi edukasi hanya dapat diakses oleh akun mahasiswa.'
        );
    }

    private function visibleToUserQuery(int $userId)
    {
        return EducationMaterial::query()
            ->where(function ($q) use ($userId) {
                $q->where(function ($official) {
                    $official->where('is_official', true)
                        ->where('is_published', true);
                })->orWhere('created_by_user_id', $userId);
            });
    }

    private function formatMaterial(EducationMaterial $material, ?StudentMaterialProgress $progress, int $userId): array
    {
        return [
            'id' => $material->id,
            'title' => $material->title,
            'slug' => $material->slug,
            'category' => $material->category,
            'category_label' => EducationMaterial::CATEGORIES[$material->category] ?? $material->category,
            'format' => $material->format,
            'level' => $material->level,
            'estimated_minutes' => $material->estimated_minutes,
            'summary' => $material->summary,
            'content' => $material->content,
            'resource_url' => $material->resource_url,
            'key_takeaways' => $material->key_takeaways ?? [],
            'is_official' => (bool) $material->is_official,
            'is_owner' => !$material->is_official && (int) $material->created_by_user_id === $userId,
            'created_at' => $material->created_at?->toISOString(),
            'updated_at' => $material->updated_at?->toISOString(),
            'progress' => [
                'status' => $progress?->status ?? 'not_started',
                'is_bookmarked' => (bool) ($progress?->is_bookmarked ?? false),
                'personal_note' => $progress?->personal_note ?? '',
                'started_at' => $progress?->started_at?->toISOString(),
                'completed_at' => $progress?->completed_at?->toISOString(),
            ],
        ];
    }

    private function buildStats(int $userId): array
    {
        $allVisible = $this->visibleToUserQuery($userId)->get(['id', 'category', 'is_official', 'created_by_user_id']);
        $progressByMaterial = StudentMaterialProgress::query()
            ->where('user_id', $userId)
            ->whereIn('education_material_id', $allVisible->pluck('id'))
            ->get()
            ->keyBy('education_material_id');

        $byCategory = [];
        foreach (array_keys(EducationMaterial::CATEGORIES) as $cat) {
            $byCategory[$cat] = ['total' => 0, 'completed' => 0];
        }

        $completedCount = 0;
        $inProgressCount = 0;
        $bookmarkedCount = 0;
        $customCount = 0;

        foreach ($allVisible as $mat) {
            $prog = $progressByMaterial->get($mat->id);
            $status = $prog?->status ?? 'not_started';

            if (!isset($byCategory[$mat->category])) {
                $byCategory[$mat->category] = ['total' => 0, 'completed' => 0];
            }
            $byCategory[$mat->category]['total']++;

            if ($status === 'completed') {
                $completedCount++;
                $byCategory[$mat->category]['completed']++;
            } elseif ($status === 'in_progress') {
                $inProgressCount++;
            }

            if ($prog?->is_bookmarked) {
                $bookmarkedCount++;
            }

            if (!$mat->is_official && (int) $mat->created_by_user_id === $userId) {
                $customCount++;
            }
        }

        $total = $allVisible->count();
        $percentage = $total > 0 ? (int) round(($completedCount / $total) * 100) : 0;

        return [
            'total_materials' => $total,
            'completed_count' => $completedCount,
            'in_progress_count' => $inProgressCount,
            'bookmarked_count' => $bookmarkedCount,
            'custom_count' => $customCount,
            'completion_percentage' => $percentage,
            'by_category' => $byCategory,
        ];
    }

    public function index(Request $request)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $query = $this->visibleToUserQuery($userId);

        $category = $request->query('category', 'all');
        if ($category && $category !== 'all' && array_key_exists($category, EducationMaterial::CATEGORIES)) {
            $query->where('category', $category);
        }

        $format = $request->query('format', 'all');
        if ($format && $format !== 'all' && in_array($format, EducationMaterial::FORMATS, true)) {
            $query->where('format', $format);
        }

        $scope = $request->query('scope', 'all');
        if ($scope === 'official') {
            $query->where('is_official', true);
        } elseif ($scope === 'mine') {
            $query->where('is_official', false)->where('created_by_user_id', $userId);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('summary', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        $materials = $query
            ->orderByDesc('is_official')
            ->orderByDesc('created_at')
            ->get();

        $progressByMaterial = StudentMaterialProgress::query()
            ->where('user_id', $userId)
            ->whereIn('education_material_id', $materials->pluck('id'))
            ->get()
            ->keyBy('education_material_id');

        $statusFilter = $request->query('status', 'all');
        $bookmarkedFilter = filter_var($request->query('bookmarked', false), FILTER_VALIDATE_BOOLEAN);

        $items = $materials
            ->map(fn ($material) => $this->formatMaterial($material, $progressByMaterial->get($material->id), $userId))
            ->filter(function ($item) use ($statusFilter, $bookmarkedFilter) {
                if ($statusFilter && $statusFilter !== 'all' && $item['progress']['status'] !== $statusFilter) {
                    return false;
                }
                if ($bookmarkedFilter && !$item['progress']['is_bookmarked']) {
                    return false;
                }
                return true;
            })
            ->values();

        return response()->json([
            'status' => true,
            'meta' => [
                'categories' => EducationMaterial::CATEGORIES,
                'stats' => $this->buildStats($userId),
            ],
            'data' => $items,
        ]);
    }

    public function show(Request $request, EducationMaterial $educationMaterial)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $canView = ($educationMaterial->is_official && $educationMaterial->is_published)
            || ((int) $educationMaterial->created_by_user_id === $userId);

        abort_unless($canView, 403, 'Anda tidak memiliki akses ke materi edukasi ini.');

        $progress = StudentMaterialProgress::query()
            ->where('user_id', $userId)
            ->where('education_material_id', $educationMaterial->id)
            ->first();

        return response()->json([
            'status' => true,
            'data' => $this->formatMaterial($educationMaterial, $progress, $userId),
        ]);
    }

    public function store(Request $request)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'category' => ['required', Rule::in(array_keys(EducationMaterial::CATEGORIES))],
            'format' => ['nullable', Rule::in(EducationMaterial::FORMATS)],
            'level' => ['nullable', Rule::in(EducationMaterial::LEVELS)],
            'estimated_minutes' => ['nullable', 'integer', 'min:1', 'max:180'],
            'summary' => ['required', 'string', 'max:300'],
            'content' => ['required', 'string', 'max:10000'],
            'resource_url' => ['nullable', 'url', 'max:255'],
            'key_takeaways' => ['nullable', 'array', 'max:10'],
            'key_takeaways.*' => ['string', 'max:200'],
        ]);

        $baseSlug = Str::slug($validated['title']) ?: 'materi-edukasi';
        $slug = Str::limit($baseSlug, 150, '') . '-' . Str::lower(Str::random(6));

        $takeaways = collect($validated['key_takeaways'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->values()
            ->all();

        $material = EducationMaterial::create([
            'created_by_user_id' => $userId,
            'is_official' => false,
            'title' => trim($validated['title']),
            'slug' => $slug,
            'category' => $validated['category'],
            'format' => $validated['format'] ?? 'artikel',
            'level' => $validated['level'] ?? 'pemula',
            'estimated_minutes' => $validated['estimated_minutes'] ?? 5,
            'summary' => trim($validated['summary']),
            'content' => trim($validated['content']),
            'resource_url' => !empty($validated['resource_url']) ? trim($validated['resource_url']) : null,
            'key_takeaways' => $takeaways,
            'is_published' => true,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Materi edukasi pribadi berhasil ditambahkan ke daftar belajarmu.',
            'data' => $this->formatMaterial($material, null, $userId),
            'meta' => [
                'stats' => $this->buildStats($userId),
            ],
        ], 201);
    }

    public function update(Request $request, EducationMaterial $educationMaterial)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_if(
            $educationMaterial->is_official || (int) $educationMaterial->created_by_user_id !== $userId,
            403,
            'Anda hanya dapat mengubah materi edukasi pribadi yang Anda buat sendiri.'
        );

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'category' => ['required', Rule::in(array_keys(EducationMaterial::CATEGORIES))],
            'format' => ['nullable', Rule::in(EducationMaterial::FORMATS)],
            'level' => ['nullable', Rule::in(EducationMaterial::LEVELS)],
            'estimated_minutes' => ['nullable', 'integer', 'min:1', 'max:180'],
            'summary' => ['required', 'string', 'max:300'],
            'content' => ['required', 'string', 'max:10000'],
            'resource_url' => ['nullable', 'url', 'max:255'],
            'key_takeaways' => ['nullable', 'array', 'max:10'],
            'key_takeaways.*' => ['string', 'max:200'],
        ]);

        $takeaways = collect($validated['key_takeaways'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->values()
            ->all();

        $educationMaterial->update([
            'title' => trim($validated['title']),
            'category' => $validated['category'],
            'format' => $validated['format'] ?? $educationMaterial->format,
            'level' => $validated['level'] ?? $educationMaterial->level,
            'estimated_minutes' => $validated['estimated_minutes'] ?? $educationMaterial->estimated_minutes,
            'summary' => trim($validated['summary']),
            'content' => trim($validated['content']),
            'resource_url' => !empty($validated['resource_url']) ? trim($validated['resource_url']) : null,
            'key_takeaways' => $takeaways,
        ]);

        $progress = StudentMaterialProgress::query()
            ->where('user_id', $userId)
            ->where('education_material_id', $educationMaterial->id)
            ->first();

        return response()->json([
            'status' => true,
            'message' => 'Materi edukasi pribadi berhasil diperbarui.',
            'data' => $this->formatMaterial($educationMaterial->fresh(), $progress, $userId),
            'meta' => [
                'stats' => $this->buildStats($userId),
            ],
        ]);
    }

    public function destroy(Request $request, EducationMaterial $educationMaterial)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_if(
            $educationMaterial->is_official || (int) $educationMaterial->created_by_user_id !== $userId,
            403,
            'Anda hanya dapat menghapus materi edukasi pribadi yang Anda buat sendiri.'
        );

        $educationMaterial->delete();

        return response()->json([
            'status' => true,
            'message' => 'Materi edukasi pribadi berhasil dihapus.',
            'meta' => [
                'stats' => $this->buildStats($userId),
            ],
        ]);
    }

    public function updateProgress(Request $request, EducationMaterial $educationMaterial)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $canView = ($educationMaterial->is_official && $educationMaterial->is_published)
            || ((int) $educationMaterial->created_by_user_id === $userId);
        abort_unless($canView, 403, 'Anda tidak memiliki akses ke materi edukasi ini.');

        $validated = $request->validate([
            'status' => ['sometimes', Rule::in(['not_started', 'in_progress', 'completed'])],
            'is_bookmarked' => ['sometimes', 'boolean'],
            'personal_note' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);

        $progress = StudentMaterialProgress::firstOrNew([
            'user_id' => $userId,
            'education_material_id' => $educationMaterial->id,
        ]);

        if (array_key_exists('status', $validated)) {
            $progress->status = $validated['status'];
            if ($validated['status'] === 'in_progress' && !$progress->started_at) {
                $progress->started_at = now();
            }
            if ($validated['status'] === 'completed') {
                if (!$progress->started_at) {
                    $progress->started_at = now();
                }
                $progress->completed_at = now();
            } elseif ($validated['status'] !== 'completed') {
                $progress->completed_at = null;
            }
        }

        if (array_key_exists('is_bookmarked', $validated)) {
            $progress->is_bookmarked = (bool) $validated['is_bookmarked'];
        }

        if (array_key_exists('personal_note', $validated)) {
            $progress->personal_note = $validated['personal_note'] !== null
                ? trim((string) $validated['personal_note'])
                : null;
        }

        $progress->save();

        return response()->json([
            'status' => true,
            'message' => 'Progres belajar berhasil diperbarui.',
            'data' => $this->formatMaterial($educationMaterial, $progress, $userId),
            'meta' => [
                'stats' => $this->buildStats($userId),
            ],
        ]);
    }
}
