<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceThreadMessage extends Model
{
    protected $fillable = [
        'service_thread_id',
        'sender_id',
        'body',
        'attachment_path',
        'attachment_name',
        'attachment_mime',
    ];

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
