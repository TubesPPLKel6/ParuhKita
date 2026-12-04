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
        'quiz_score',
        'quiz_attempts',
        'quiz_passed',
        'quiz_answers',
        'practice_completed',
        'practice_submission',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'is_bookmarked' => 'boolean',
        'quiz_score' => 'integer',
        'quiz_attempts' => 'integer',
        'quiz_passed' => 'boolean',
        'quiz_answers' => 'array',
        'practice_completed' => 'boolean',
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
