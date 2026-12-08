<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceOffer extends Model
{
    protected $fillable = [
        'student_id',
        'title',
        'category',
        'description',
        'offered_skills',
        'supporting_info',
        'portfolio_ids',
        'price',
        'duration_days',
        'is_available',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'duration_days' => 'integer',
            'is_available' => 'boolean',
            'offered_skills' => 'array',
            'portfolio_ids' => 'array',
        ];
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function orders()
    {
        return $this->hasMany(ServiceOrder::class);
    }
}
