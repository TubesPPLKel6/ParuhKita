<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $attributes = [
        'account_status' => 'active',
    ];

    protected $fillable = [
        'name',
        'email',
        'password',
        'email_verified_at',
        'role',
        'account_status',
        'phone',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // Relasi
    public function studentProfile()
    {
        return $this->hasOne(StudentProfile::class);
    }

    public function merchantProfile()
    {
        return $this->hasOne(MerchantProfile::class);
    }

    public function studentSkills()
    {
        return $this->hasMany(StudentSkill::class);
    }

    public function studentAvailabilities()
    {
        return $this->hasMany(StudentAvailability::class);
    }

    public function studentCvs()
    {
        return $this->hasMany(StudentCv::class);
    }

    public function studentPortfolios()
    {
        return $this->hasMany(StudentPortfolio::class);
    }

    public function userBadges()
    {
        return $this->hasMany(UserBadge::class);
    }

    public function badges()
    {
        return $this->belongsToMany(Badge::class, 'user_badges')
            ->withPivot('awarded_at')
            ->withTimestamps();
    }

    public function workLogbooks()
    {
        return $this->hasMany(WorkLogbook::class, 'user_id');
    }

    public function merchantWorkLogbooks()
    {
        return $this->hasMany(WorkLogbook::class, 'merchant_id');
    }
}
