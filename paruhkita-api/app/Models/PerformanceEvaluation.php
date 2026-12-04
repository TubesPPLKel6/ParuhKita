<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class PerformanceEvaluation extends Model
{
    public const STATUS_DRAFT = 'draft';

    public const STATUS_PUBLISHED = 'published';

    public const EDIT_WINDOW_DAYS = 7;

    protected $fillable = [
        'merchant_profile_id',
        'job_application_id',
        'student_user_id',
        'rating',
        'note',
        'status',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'published_at' => 'datetime',
        ];
    }

    public function merchantProfile()
    {
        return $this->belongsTo(MerchantProfile::class);
    }

    public function jobApplication()
    {
        return $this->belongsTo(JobApplication::class);
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_user_id');
    }

    public function isPublished(): bool
    {
        return $this->status === self::STATUS_PUBLISHED;
    }

    public function editDeadline(): ?Carbon
    {
        if (!$this->isPublished()) {
            return null;
        }

        return ($this->published_at ?? $this->updated_at)?->copy()->addDays(self::EDIT_WINDOW_DAYS);
    }

    public function isEditable(): bool
    {
        if (!$this->isPublished()) {
            return true;
        }

        $deadline = $this->editDeadline();

        return $deadline !== null && now()->lt($deadline);
    }

    public function canDelete(): bool
    {
        return !$this->isPublished();
    }
}
