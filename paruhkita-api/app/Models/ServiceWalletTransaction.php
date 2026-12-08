<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceWalletTransaction extends Model
{
    protected $fillable = ['wallet_id', 'type', 'source', 'amount', 'reference', 'description'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2'];
    }
}
