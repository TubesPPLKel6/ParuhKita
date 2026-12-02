<?php

namespace App\Services;

use App\Models\Badge;
use App\Models\UserBadge;
use App\Models\WorkLogbook;

class BadgeAwardService
{
    /**
     * Evaluasi dan berikan badge yang memenuhi kriteria berdasarkan logbook terverifikasi.
     *
     * @return array<int, array<string, mixed>>
     */
    public function evaluateForStudent(int $userId): array
    {
        $verifiedQuery = WorkLogbook::query()
            ->where('user_id', $userId)
            ->where('status', 'verified');

        $metrics = [
            'verified_shifts' => (clone $verifiedQuery)->count(),
            'verified_hours' => (float) (clone $verifiedQuery)->sum('duration_hours'),
        ];

        $ownedBadgeIds = UserBadge::query()
            ->where('user_id', $userId)
            ->pluck('badge_id')
            ->all();

        $badges = Badge::query()
            ->whereNotIn('id', $ownedBadgeIds)
            ->whereIn('criteria_type', array_keys($metrics))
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
                $awarded[] = [
                    'id' => $badge->id,
                    'name' => $badge->name,
                    'description' => $badge->description,
                    'criteria_label' => $badge->criteria_label,
                    'awarded_at' => $record->awarded_at?->toISOString(),
                ];
            }
        }

        return $awarded;
    }
}
