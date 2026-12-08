<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceOrder extends Model
{
    public const STATUSES = [
        'pending' => 'Menunggu Konfirmasi',
        'accepted' => 'Diterima',
        'rejected' => 'Ditolak',
        'in_progress' => 'Sedang Dikerjakan',
        'completed' => 'Selesai',
        'cancelled' => 'Dibatalkan',
    ];

    protected $fillable = [
        'merchant_id',
        'student_id',
        'service_offer_id',
        'service_title',
        'service_category',
        'unit_price',
        'duration_days',
        'quantity',
        'requirements',
        'additional_info',
        'student_note',
        'status',
        'accepted_at',
        'completed_at',
        'response_deadline_at',
        'delivery_deadline_at',
    ];

    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
            'duration_days' => 'integer',
            'quantity' => 'integer',
            'accepted_at' => 'datetime',
            'completed_at' => 'datetime',
            'response_deadline_at' => 'datetime',
            'delivery_deadline_at' => 'datetime',
        ];
    }

    public function offer()
    {
        return $this->belongsTo(ServiceOffer::class, 'service_offer_id');
    }

    public function merchant()
    {
        return $this->belongsTo(User::class, 'merchant_id');
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function thread()
    {
        return $this->hasOne(ServiceThread::class, 'service_order_id');
    }
}
