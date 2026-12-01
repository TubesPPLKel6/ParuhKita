<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudentMaterialProgress extends Model
{
    protected $table = 'student_material_progress';

    protected $fillable = [
        'user_id',
        'education_material_id',
        'status',
        'is_bookmarked',
        'personal_note',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'is_bookmarked' => 'boolean',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function material()
    {
        return $this->belongsTo(EducationMaterial::class, 'education_material_id');
    }
}
