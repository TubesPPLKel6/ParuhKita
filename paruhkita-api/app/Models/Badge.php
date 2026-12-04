<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Badge extends Model
{
    protected $fillable = [
        'name',
        'description',
        'icon_path',
        'color',
        'icon_name',
        'criteria_type',
        'criteria_target',
        'criteria_label',
        'tier_level',
    ];

    protected $casts = [
        'criteria_target' => 'integer',
        'tier_level' => 'integer',
    ];

    public function userBadges()
    {
        return $this->hasMany(UserBadge::class);
    }

    public function users()
    {
        return $this->belongsToMany(User::class, 'user_badges')
            ->withPivot('awarded_at')
            ->withTimestamps();
    }
}
