<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditExportRequest extends Model
{
    protected $hidden = ['file_path'];

    protected $fillable = [
        'requested_by',
        'start_date',
        'end_date',
        'category',
        'action_type',
        'actor_role',
        'format',
        'status',
        'file_path',
        'error_message',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'completed_at' => 'datetime',
        ];
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }
}
