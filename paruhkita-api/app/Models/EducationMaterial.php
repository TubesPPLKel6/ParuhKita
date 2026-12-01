<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EducationMaterial extends Model
{
    public const CATEGORIES = [
        'pembuatan_cv' => 'Pembuatan CV',
        'pengembangan_portofolio' => 'Pengembangan Portofolio',
        'wawancara' => 'Wawancara Kerja',
        'komunikasi_profesional' => 'Komunikasi Profesional',
        'hak_pekerja' => 'Hak Pekerja',
    ];

    public const FORMATS = ['artikel', 'video', 'checklist'];
    public const LEVELS = ['pemula', 'menengah', 'lanjutan'];

    protected $fillable = [
        'created_by_user_id',
        'is_official',
        'title',
        'slug',
        'category',
        'format',
        'level',
        'estimated_minutes',
        'summary',
        'content',
        'resource_url',
        'key_takeaways',
        'is_published',
    ];

    protected $casts = [
        'is_official' => 'boolean',
        'is_published' => 'boolean',
        'estimated_minutes' => 'integer',
        'key_takeaways' => 'array',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function progresses()
    {
        return $this->hasMany(StudentMaterialProgress::class);
    }
}
