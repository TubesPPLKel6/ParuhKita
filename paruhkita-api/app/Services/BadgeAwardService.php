<?php

namespace App\Services;

use App\Models\Badge;
use App\Models\Notification;
use App\Models\User;
use App\Models\UserBadge;

class BadgeAwardService
{
    /**
     * Evaluasi dan berikan badge/rank yang memenuhi kriteria mahasiswa.
     *
     * Mendukung kriteria rank baru (completed_part_times, total_applications)
     * sekaligus kriteria legacy (verified_shifts, verified_hours) agar data
     * TUB-181 tetap kompatibel.
     *
     * @return array<int, array<string, mixed>>
     */
    public function evaluateForStudent(int $userId): array
    {
        $user = User::find($userId);

        if (! $user) {
            return [];
        }

        $metrics = $user->badgeMetrics();

        $ownedBadgeIds = UserBadge::query()
            ->where('user_id', $userId)
            ->pluck('badge_id')
            ->all();

        $badges = Badge::query()
            ->whereNotIn('id', $ownedBadgeIds)
            ->whereIn('criteria_type', array_keys($metrics))
            ->orderBy('tier_level')
            ->orderBy('criteria_target')
            ->get();

        $awarded = [];

        foreach ($badges as $badge) {
            $currentValue = $metrics[$badge->criteria_type] ?? 0;

            if ($currentValue < $badge->criteria_target) {
                continue;
            }

            $record = UserBadge::firstOrCreate(
                [
                    'user_id' => $userId,
                    'badge_id' => $badge->id,
                ],
                ['awarded_at' => now()]
            );

            if ($record->wasRecentlyCreated) {
                Notification::create([
                    'user_id' => $userId,
                    'type' => 'badge_awarded',
                    'title' => 'Selamat! Badge Baru Diperoleh',
                    'message' => "Kamu berhasil mencapai tingkat badge \"{$badge->name}\" (Level {$badge->tier_level}).",
                ]);

                $awarded[] = [
                    'id' => $badge->id,
                    'name' => $badge->name,
                    'description' => $badge->description,
                    'icon_path' => $badge->icon_path,
                    'color' => $badge->color,
                    'icon_name' => $badge->icon_name,
                    'tier_level' => (int) $badge->tier_level,
                    'criteria_label' => $badge->criteria_label,
                    'awarded_at' => $record->awarded_at?->toISOString(),
                ];
            }
        }

        return $awarded;
    }
}
