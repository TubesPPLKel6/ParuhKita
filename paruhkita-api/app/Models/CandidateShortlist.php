<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CandidateShortlist extends Model
{
    protected $fillable = [
        'merchant_profile_id',
        'name',
        'description',
    ];

    public function merchantProfile()
    {
        return $this->belongsTo(MerchantProfile::class);
    }

    public function items()
    {
        return $this->hasMany(CandidateShortlistItem::class);
    }
}
