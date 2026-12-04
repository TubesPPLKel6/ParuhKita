<?php

namespace App\Services;

use App\Models\CandidateShortlistItem;
use App\Models\StudentSkill;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class TalentProfileService
{
    public const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

    /**
     * Query dasar kandidat mahasiswa yang profilnya boleh dilihat publik.
     */
    public function baseQuery(): Builder
    {
        return User::query()
            ->where('role', 'mahasiswa')
            ->where('account_status', 'active')
            ->whereHas('studentProfile', fn (Builder $profile) => $profile->where('is_profile_public', true))
            ->with([
                'studentProfile',
                'studentSkills',
                'studentAvailabilities',
                'studentPortfolios' => fn ($query) => $query->orderByDesc('created_at'),
            ]);
    }

    /**
     * Terapkan filter talent search ke query kandidat.
     *
     * @param  array<string, mixed>  $filters
     */
    public function applyFilters(Builder $query, array $filters): Builder
    {
        $search = isset($filters['q']) ? mb_strtolower(trim((string) $filters['q'])) : '';
        if ($search !== '') {
            $cast = $this->jsonTextCast('experiences');
            $castProjects = $this->jsonTextCast('portfolio_projects');

            $query->where(function (Builder $builder) use ($search, $cast, $castProjects) {
                $builder->whereRaw('LOWER(users.name) LIKE ?', ["%{$search}%"])
                    ->orWhereHas('studentProfile', function (Builder $profile) use ($search, $cast, $castProjects) {
                        $profile->whereRaw('LOWER(university) LIKE ?', ["%{$search}%"])
                            ->orWhereRaw('LOWER(major) LIKE ?', ["%{$search}%"])
                            ->orWhereRaw('LOWER(bio) LIKE ?', ["%{$search}%"])
                            ->orWhereRaw("LOWER({$cast}) LIKE ?", ["%{$search}%"])
                            ->orWhereRaw("LOWER({$castProjects}) LIKE ?", ["%{$search}%"]);
                    })
                    ->orWhereHas('studentSkills', fn (Builder $skill) => $skill->whereRaw('LOWER(skill_name) LIKE ?', ["%{$search}%"]))
                    ->orWhereHas('studentPortfolios', fn (Builder $portfolio) => $portfolio->whereRaw('LOWER(title) LIKE ?', ["%{$search}%"]));
            });
        }

        $skills = $filters['skills'] ?? [];
        if (is_string($skills)) {
            $skills = preg_split('/,/', $skills) ?: [];
        }
        foreach ($skills as $skill) {
            $skill = mb_strtolower(trim((string) $skill));
            if ($skill === '') {
                continue;
            }
            $query->whereHas('studentSkills', fn (Builder $builder) => $builder->whereRaw('LOWER(skill_name) LIKE ?', ["%{$skill}%"]));
        }

        if (!empty($filters['day']) && in_array($filters['day'], self::DAYS, true)) {
            $query->whereHas('studentAvailabilities', fn (Builder $builder) => $builder->where('day_of_week', $filters['day']));
        }

        if (isset($filters['min_hours']) && $filters['min_hours'] !== '' && $filters['min_hours'] !== null) {
            $minHours = (float) $filters['min_hours'];
            $query->whereHas('studentAvailabilities', fn (Builder $builder) => $builder->where('hours_per_day', '>=', $minHours));
        }

        if (!empty($filters['has_portfolio'])) {
            $query->where(function (Builder $builder) {
                $builder->whereHas('studentPortfolios')
                    ->orWhereHas('studentProfile', fn (Builder $profile) => $this->whereJsonArrayNotEmpty($profile, 'portfolio_projects'));
            });
        }

        if (!empty($filters['has_experience'])) {
            $query->whereHas('studentProfile', fn (Builder $profile) => $this->whereJsonArrayNotEmpty($profile, 'experiences'));
        }

        return match ($filters['sort'] ?? 'recent') {
            'name' => $query->orderBy('users.name'),
            'availability' => $query->orderByDesc('users.updated_at'),
            default => $query->orderByDesc('users.created_at'),
        };
    }

    /**
     * Format kandidat mahasiswa menjadi payload API.
     *
     * @param  array<int, array<string, mixed>>  $membership
     * @return array<string, mixed>
     */
    public function format(User $user, array $membership = []): array
    {
        $profile = $user->studentProfile;
        $availabilities = $user->studentAvailabilities
            ->sortBy(fn ($availability) => array_search($availability->day_of_week, self::DAYS, true))
            ->map(fn ($availability) => [
                'id' => $availability->id,
                'day_of_week' => $availability->day_of_week,
                'start_time' => $availability->start_time,
                'end_time' => $availability->end_time,
                'hours_per_day' => $availability->hours_per_day !== null ? (float) $availability->hours_per_day : null,
            ])
            ->values();

        $skills = $user->studentSkills
            ->map(fn ($skill) => $skill->skill_name)
            ->filter()
            ->unique()
            ->values();

        $experiences = collect($profile?->experiences ?? [])
            ->filter(fn ($experience) => is_array($experience) && (!empty($experience['role']) || !empty($experience['company'])))
            ->map(fn ($experience) => [
                'id' => $experience['id'] ?? null,
                'role' => $experience['role'] ?? null,
                'company' => $experience['company'] ?? null,
                'period' => $experience['period'] ?? null,
                'description' => $experience['description'] ?? null,
            ])
            ->values();

        $projects = collect($profile?->portfolio_projects ?? [])
            ->filter(fn ($project) => is_array($project) && !empty($project['title']))
            ->map(fn ($project) => [
                'id' => $project['id'] ?? null,
                'title' => $project['title'] ?? null,
                'category' => $project['category'] ?? null,
                'period' => $project['period'] ?? null,
                'description' => $project['description'] ?? null,
                'project_url' => $project['project_url'] ?? null,
            ])
            ->values();

        $portfolios = $user->studentPortfolios
            ->map(fn ($portfolio) => [
                'id' => $portfolio->id,
                'title' => $portfolio->title,
                'description' => $portfolio->description,
                'file_url' => $portfolio->file_url,
                'file_type' => $portfolio->file_type,
                'file_size' => $portfolio->file_size,
                'thumbnail_url' => $portfolio->thumbnail_url ?? null,
                'created_at' => $portfolio->created_at,
            ])
            ->values();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $profile?->phone,
            'photo_url' => $profile?->photo_url,
            'bio' => $profile?->bio,
            'university' => $profile?->university,
            'faculty' => $profile?->faculty,
            'major' => $profile?->major,
            'degree_level' => $profile?->degree_level,
            'entry_year' => $profile?->entry_year,
            'graduation_year' => $profile?->graduation_year,
            'is_currently_studying' => (bool) ($profile?->is_currently_studying ?? true),
            'gpa' => $profile?->gpa,
            'linkedin_url' => $profile?->linkedin_url,
            'github_url' => $profile?->github_url,
            'instagram_url' => $profile?->instagram_url,
            'is_verified' => (bool) ($profile?->is_verified ?? false),
            'verification_status' => $profile?->verification_status,
            'skills' => $skills,
            'availabilities' => $availabilities,
            'availability_days' => $availabilities->pluck('day_of_week')->unique()->values(),
            'weekly_hours' => round($availabilities->sum(fn ($availability) => (float) ($availability['hours_per_day'] ?? 0)), 1),
            'experiences' => $experiences,
            'experience_count' => $experiences->count(),
            'portfolio_projects' => $projects,
            'portfolios' => $portfolios,
            'portfolio_count' => $projects->count() + $portfolios->count(),
            'shortlists' => $membership[$user->id] ?? [],
        ];
    }

    /**
     * Ambil daftar shortlist (milik merchant) yang memuat kandidat tertentu.
     *
     * @param  Collection<int, int>  $userIds
     * @return array<int, array<int, array<string, mixed>>>
     */
    public function membershipFor(Collection $userIds, int $merchantProfileId): array
    {
        if ($userIds->isEmpty()) {
            return [];
        }

        return CandidateShortlistItem::query()
            ->whereIn('student_user_id', $userIds)
            ->whereHas('shortlist', fn (Builder $builder) => $builder->where('merchant_profile_id', $merchantProfileId))
            ->with('shortlist:id,name')
            ->get()
            ->groupBy('student_user_id')
            ->map(fn (Collection $items) => $items->map(fn (CandidateShortlistItem $item) => [
                'item_id' => $item->id,
                'id' => $item->shortlist?->id,
                'name' => $item->shortlist?->name,
                'note' => $item->note,
            ])->values()->all())
            ->all();
    }

    /**
     * @return Collection<int, string>
     */
    public function skillSuggestions(): Collection
    {
        return StudentSkill::query()
            ->select('skill_name')
            ->whereNotNull('skill_name')
            ->distinct()
            ->orderBy('skill_name')
            ->limit(60)
            ->pluck('skill_name');
    }

    private function whereJsonArrayNotEmpty(Builder $query, string $column): void
    {
        $driver = DB::connection()->getDriverName();

        if ($driver === 'sqlite') {
            $query->whereRaw("COALESCE(json_array_length({$column}), 0) > 0");

            return;
        }

        if ($driver === 'pgsql') {
            $query->whereRaw("COALESCE(json_array_length({$column}::json), 0) > 0");

            return;
        }

        $query->whereRaw("COALESCE(JSON_LENGTH({$column}), 0) > 0");
    }

    private function jsonTextCast(string $column): string
    {
        return match (DB::connection()->getDriverName()) {
            'pgsql' => "{$column}::text",
            'mysql', 'mariadb' => "CAST({$column} AS CHAR)",
            default => "CAST({$column} AS TEXT)",
        };
    }
}
