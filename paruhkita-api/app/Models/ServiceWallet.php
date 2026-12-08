<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceWallet extends Model
{
    protected $fillable = ['user_id', 'balance', 'held_balance', 'part_time_balance'];

    protected function casts(): array
    {
        return ['balance' => 'decimal:2', 'held_balance' => 'decimal:2', 'part_time_balance' => 'decimal:2'];
    }

    public function transactions()
    {
        return $this->hasMany(ServiceWalletTransaction::class, 'wallet_id');
    }
}
