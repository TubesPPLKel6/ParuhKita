<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserBlock extends Model
{
    protected $fillable = [
        'blocker_id',
        'blocked_user_id',
    ];

    public static function blockedUserIdsQuery(int $blockerId): Builder
    {
        return static::query()
            ->select('blocked_user_id')
            ->where('blocker_id', $blockerId);
    }

    public function blockedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'blocked_user_id');
    }
}
