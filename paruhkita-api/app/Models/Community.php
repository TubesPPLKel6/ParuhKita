<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Community extends Model
{
    public const CATEGORIES = [
        'F&B & Barista',
        'Retail & Kasir',
        'Kreatif & Digital',
        'Event & Kampus',
        'Admin & Edukasi',
        'Umum',
    ];

    protected $fillable = [
        'creator_user_id',
        'name',
        'slug',
        'category',
        'scope_region',
        'description',
        'rules',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'creator_user_id');
    }

    public function members()
    {
        return $this->hasMany(CommunityMember::class);
    }

    public function posts()
    {
        return $this->hasMany(CommunityPost::class);
    }
}
