<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceDelivery extends Model
{
    protected $fillable = [
        'service_order_id',
        'student_id',
        'description',
        'attachment_path',
        'attachment_name',
        'status',
    ];

    public function order()
    {
        return $this->belongsTo(ServiceOrder::class, 'service_order_id');
    }

    public function revisions()
    {
        return $this->hasMany(ServiceRevisionRequest::class);
    }
}
