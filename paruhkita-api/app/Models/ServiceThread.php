<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceThread extends Model
{
    protected $fillable = ['service_order_id'];

    public function order()
    {
        return $this->belongsTo(ServiceOrder::class, 'service_order_id');
    }

    public function messages()
    {
        return $this->hasMany(ServiceThreadMessage::class);
    }

    public function latestMessage()
    {
        return $this->hasOne(ServiceThreadMessage::class)->latestOfMany();
    }
}
