<?php

namespace Database\Seeders;

use App\Models\Badge;
use App\Models\User;
use App\Models\UserBadge;
use Illuminate\Database\Seeder;

class BadgeSeeder extends Seeder
{
    public function run(): void
    {
        $badges = [
            [
                'name' => '5 Shift Terverifikasi',
                'description' => 'Menyelesaikan 5 shift yang telah diverifikasi merchant.',
                'criteria_type' => 'verified_shifts',
                'criteria_target' => 5,
                'criteria_label' => 'Minimal 5 shift terverifikasi',
            ],
            [
                'name' => 'Pekerja Tepat Waktu',
                'description' => 'Hadir tepat waktu pada 5 shift kerja.',
                'criteria_type' => 'on_time_shifts',
                'criteria_target' => 5,
                'criteria_label' => 'Minimal 5 shift tepat waktu',
            ],
            [
                'name' => '20 Shift Terverifikasi',
                'description' => 'Menyelesaikan 20 shift yang telah diverifikasi merchant.',
                'criteria_type' => 'verified_shifts',
                'criteria_target' => 20,
                'criteria_label' => 'Minimal 20 shift terverifikasi',
            ],
            [
                'name' => '100 Jam Kerja',
                'description' => 'Mengumpulkan 100 jam kerja yang telah diverifikasi merchant.',
                'criteria_type' => 'verified_hours',
                'criteria_target' => 100,
                'criteria_label' => 'Minimal 100 jam terverifikasi',
            ],
        ];

        $masterBadges = [];
        foreach ($badges as $badge) {
            $masterBadges[$badge['name']] = Badge::firstOrCreate(
                ['name' => $badge['name']],
                $badge
            );
        }

        $budi = User::where('email', 'mahasiswa@paruhkita.test')->first();
        if ($budi) {
            $this->award($budi, $masterBadges['5 Shift Terverifikasi'], now()->subMonths(2));
            $this->award($budi, $masterBadges['Pekerja Tepat Waktu'], now()->subMonth());
        }

        $anotherStudent = User::query()
            ->where('role', 'mahasiswa')
            ->where('email', '!=', 'mahasiswa@paruhkita.test')
            ->orderBy('id')
            ->first();

        if ($anotherStudent) {
            $this->award($anotherStudent, $masterBadges['5 Shift Terverifikasi'], now()->subWeeks(3));
        }

        $this->command?->info('Master badge dan contoh pencapaian mahasiswa berhasil disiapkan.');
    }

    private function award(User $user, Badge $badge, $awardedAt): void
    {
        UserBadge::firstOrCreate(
            ['user_id' => $user->id, 'badge_id' => $badge->id],
            ['awarded_at' => $awardedAt]
        );
    }
}
