<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CommunityPost extends Model
{
    public const TOPICS = [
        'Review Tempat Kerja',
        'Tips Wawancara & CV',
        'Info Lowongan dari Teman',
        'Diskusi Upah & Hak Pekerja',
        'Pengalaman Kerja Pertama',
        'Keluhan & Solusi Masalah Kerja',
    ];

    public const VISIBILITIES = ['public', 'private'];

    protected $fillable = [
        'community_id',
        'user_id',
        'topic',
        'visibility',
        'title',
        'content',
        'reference_url',
        'is_pinned',
    ];

    protected $casts = [
        'is_pinned' => 'boolean',
    ];

    public function community()
    {
        return $this->belongsTo(Community::class);
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function comments()
    {
        return $this->hasMany(CommunityPostComment::class, 'post_id');
    }
}
