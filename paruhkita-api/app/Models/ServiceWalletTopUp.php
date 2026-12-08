<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceWalletTopUp extends Model
{
    protected $fillable = [
        'user_id',
        'amount',
        'reference',
        'virtual_account',
        'bank_name',
        'status',
        'paid_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_at' => 'datetime',
        ];
    }
}
