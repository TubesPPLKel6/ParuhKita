<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HelpFaq extends Model
{
    protected $fillable = [
        'category',
        'target_role',
        'question',
        'answer',
        'sort_order',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
