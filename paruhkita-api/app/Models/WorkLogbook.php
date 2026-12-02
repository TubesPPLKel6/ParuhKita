<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WorkLogbook extends Model
{
    protected $fillable = [
        'user_id',
        'merchant_id',
        'job_application_id',
        'job_title',
        'merchant_name',
        'merchant_location',
        'work_date',
        'start_time',
        'end_time',
        'duration_hours',
        'activity_description',
        'evidence_path',
        'evidence_name',
        'status',
        'merchant_note',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'work_date' => 'date:Y-m-d',
        'duration_hours' => 'float',
        'verified_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function merchant()
    {
        return $this->belongsTo(User::class, 'merchant_id');
    }

    public function jobApplication()
    {
        return $this->belongsTo(JobApplication::class, 'job_application_id');
    }

    public function verifiedBy()
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
