<?php

namespace Database\Seeders;

use App\Models\Badge;
use App\Models\User;
use App\Models\UserBadge;
use App\Services\BadgeAwardService;
use Illuminate\Database\Seeder;

class BadgeSeeder extends Seeder
{
    /**
     * Badge demo lama yang diganti oleh sistem rank/tingkatan baru.
     */
    private const LEGACY_BADGE_NAMES = [
        '5 Shift Terverifikasi',
        'Pekerja Tepat Waktu',
        '20 Shift Terverifikasi',
        '100 Jam Kerja',
    ];

    private const LEGACY_CRITERIA_TYPES = [
        'verified_shifts',
        'on_time_shifts',
        'verified_hours',
    ];

    public function run(): void
    {
        $ranks = [
            [
                'name' => 'Pejuang Tangguh',
                'description' => 'Menyelesaikan pekerjaan part-time pertamamu dengan bukti logbook terverifikasi.',
                'tier_level' => 1,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 1,
                'color' => '#2563EB',
                'icon_name' => 'award',
            ],
            [
                'name' => 'Konsisten',
                'description' => 'Menyelesaikan tiga pekerjaan part-time dengan bukti logbook terverifikasi.',
                'tier_level' => 2,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 3,
                'color' => '#059669',
                'icon_name' => 'star',
            ],
            [
                'name' => 'Pekerja Andal',
                'description' => 'Menyelesaikan lima pekerjaan part-time dengan bukti logbook terverifikasi.',
                'tier_level' => 3,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 5,
                'color' => '#D97706',
                'icon_name' => 'trophy',
            ],
            [
                'name' => 'Pemburu Peluang',
                'description' => 'Aktif melamar minimal sepuluh lowongan paruh waktu di ParuhKita.',
                'tier_level' => 4,
                'criteria_type' => 'total_applications',
                'criteria_target' => 10,
                'color' => '#DC2626',
                'icon_name' => 'shield',
            ],
            [
                'name' => 'Profesional',
                'description' => 'Menyelesaikan sepuluh pekerjaan part-time dengan bukti logbook terverifikasi.',
                'tier_level' => 5,
                'criteria_type' => 'completed_part_times',
                'criteria_target' => 10,
                'color' => '#7C3AED',
                'icon_name' => 'crown',
            ],
        ];

        $isLegacy = fn ($query) => $query
            ->whereIn('name', self::LEGACY_BADGE_NAMES)
            ->orWhereIn('criteria_type', self::LEGACY_CRITERIA_TYPES);

        UserBadge::query()
            ->whereHas('badge', $isLegacy)
            ->delete();

        Badge::query()
            ->where($isLegacy)
            ->delete();

        foreach ($ranks as $rank) {
            $rank['criteria_label'] = $this->labelFor($rank['criteria_type'], $rank['criteria_target']);
            Badge::updateOrCreate(
                ['name' => $rank['name']],
                $rank
            );
        }

        $budi = User::where('email', 'mahasiswa@paruhkita.test')->first();
        if ($budi) {
            app(BadgeAwardService::class)->evaluateForStudent($budi->id);
        }

        $this->command?->info('Master rank/badge dan pencapaian demo mahasiswa berhasil disiapkan.');
    }

    private function labelFor(string $criteriaType, int $target): string
    {
        return match ($criteriaType) {
            'completed_part_times' => "Menyelesaikan {$target} pekerjaan part-time",
            'total_applications' => "Melamar minimal {$target} lowongan",
            default => "Minimal {$target} pencapaian",
        };
    }
}
