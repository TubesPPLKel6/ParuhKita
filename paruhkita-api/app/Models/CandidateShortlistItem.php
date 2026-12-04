<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CandidateShortlistItem extends Model
{
    protected $fillable = [
        'candidate_shortlist_id',
        'student_user_id',
        'note',
    ];

    public function shortlist()
    {
        return $this->belongsTo(CandidateShortlist::class, 'candidate_shortlist_id');
    }

    public function student()
    {
        return $this->belongsTo(User::class, 'student_user_id');
    }
}
