<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceRevisionRequest extends Model
{
    protected $fillable = ['service_delivery_id', 'merchant_id', 'note', 'status'];
}
