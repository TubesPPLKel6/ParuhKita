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

    public function candidateShortlistItems()
    {
        return $this->hasMany(CandidateShortlistItem::class, 'student_user_id');
    }

    public function performanceEvaluations()
    {
        return $this->hasMany(PerformanceEvaluation::class, 'student_user_id');
    }

    public function userBadges()
    {
        return $this->hasMany(UserBadge::class);
    }

    public function notifications()
    {
        return $this->hasMany(Notification::class);
    }

    public function serviceOffers()
    {
        return $this->hasMany(ServiceOffer::class, 'student_id');
    }

    public function serviceOrdersAsStudent()
    {
        return $this->hasMany(ServiceOrder::class, 'student_id');
    }

    public function serviceOrdersAsMerchant()
    {
        return $this->hasMany(ServiceOrder::class, 'merchant_id');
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

    /**
     * Statistik pencapaian mahasiswa yang dipakai untuk evaluasi rank.
     *
     * @return array<string, int|float>
     */
    public function badgeMetrics(): array
    {
        $verifiedQuery = $this->workLogbooks()->where('status', 'verified');

        $completedPartTimes = JobApplication::query()
            ->where('user_id', $this->id)
            ->whereIn('status', ['accepted', 'completed'])
            ->whereHas('workLogbooks', fn ($query) => $query->where('status', 'verified'))
            ->count();

        return [
            'completed_part_times' => $completedPartTimes,
            'total_applications' => JobApplication::query()->where('user_id', $this->id)->count(),
            'verified_shifts' => (clone $verifiedQuery)->count(),
            'verified_hours' => (float) (clone $verifiedQuery)->sum('duration_hours'),
        ];
    }

    /**
     * Statistik ringkas untuk ditampilkan pada profil mahasiswa.
     *
     * @return array<string, int>
     */
    public function badgeStats(): array
    {
        $metrics = $this->badgeMetrics();

        return [
            'completed_part_times' => (int) $metrics['completed_part_times'],
            'total_applications' => (int) $metrics['total_applications'],
        ];
    }

    public function currentRankBadge(): ?Badge
    {
        return $this->badges()
            ->orderByDesc('tier_level')
            ->orderByDesc('criteria_target')
            ->first();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function rankPayload(): ?array
    {
        $badge = $this->currentRankBadge();

        if (! $badge) {
            return null;
        }

        return [
            'id' => $badge->id,
            'name' => $badge->name,
            'tier_level' => (int) $badge->tier_level,
            'icon_path' => $badge->icon_path,
            'icon_url' => $badge->icon_path,
            'color' => $badge->color,
            'icon_name' => $badge->icon_name,
            'criteria_label' => $badge->criteria_label,
        ];
    }
}
