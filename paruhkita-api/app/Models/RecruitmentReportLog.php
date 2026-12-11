<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RecruitmentReportLog extends Model
{
    protected $fillable = [
        'recruitment_report_id',
        'admin_id',
        'status',
        'action_summary',
        'notified_merchant',
    ];

    protected $casts = [
        'notified_merchant' => 'boolean',
    ];

    public function recruitmentReport()
    {
        return $this->belongsTo(RecruitmentReport::class);
    }

    public function admin()
    {
        return $this->belongsTo(User::class, 'admin_id');
    }
}
