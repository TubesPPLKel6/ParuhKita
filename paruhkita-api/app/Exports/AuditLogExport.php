<?php

namespace App\Exports;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Builder;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class AuditLogExport implements FromQuery, WithHeadings, WithMapping
{
    public const CATEGORIES = [
        'all' => 'Semua kategori',
        'user_activity' => 'Aktivitas pengguna',
        'job_management' => 'Pengelolaan lowongan',
        'applications' => 'Proses lamaran',
        'administration' => 'Aktivitas administrasi',
        'other' => 'Aktivitas lainnya',
    ];

    private const USER_ACTIVITY_SUBJECTS = [
        'User',
        'StudentProfile',
        'MerchantProfile',
        'StudentAvailability',
        'StudentCv',
        'StudentPortfolio',
        'CandidateShortlist',
        'CandidateShortlistItem',
    ];

    private const JOB_MANAGEMENT_SUBJECTS = [
        'JobPost',
        'JobCategory',
        'JobSubcategory',
    ];

    private const APPLICATION_SUBJECTS = [
        'JobApplication',
        'InterviewSchedule',
        'PerformanceEvaluation',
    ];

    public function __construct(private readonly array $filters) {}

    public function query(): Builder
    {
        $query = ActivityLog::query()
            ->with('user:id,name,email')
            ->whereDate('created_at', '>=', $this->filters['start_date'])
            ->whereDate('created_at', '<=', $this->filters['end_date']);

        if ($this->filters['action_type']) {
            $query->where('action_type', $this->filters['action_type']);
        }

        if ($this->filters['actor_role']) {
            $query->where('role', $this->filters['actor_role']);
        }

        $category = $this->filters['category'] ?? 'all';
        if ($category === 'user_activity') {
            $query->whereIn('subject_type', self::USER_ACTIVITY_SUBJECTS)
                ->where('role', '!=', 'admin');
        } elseif ($category === 'job_management') {
            $query->whereIn('subject_type', self::JOB_MANAGEMENT_SUBJECTS);
        } elseif ($category === 'applications') {
            $query->whereIn('subject_type', self::APPLICATION_SUBJECTS);
        } elseif ($category === 'administration') {
            $administrativeSubjectTypes = array_merge(
                self::JOB_MANAGEMENT_SUBJECTS,
                self::APPLICATION_SUBJECTS,
            );
            $query->where('role', 'admin')
                ->where(function (Builder $builder) use ($administrativeSubjectTypes) {
                    $builder->whereNotIn('subject_type', $administrativeSubjectTypes)
                        ->orWhereNull('subject_type');
                });
        } elseif ($category === 'other') {
            $knownSubjects = array_merge(
                self::USER_ACTIVITY_SUBJECTS,
                self::JOB_MANAGEMENT_SUBJECTS,
                self::APPLICATION_SUBJECTS,
            );
            $query->where('role', '!=', 'admin')
                ->where(function (Builder $builder) use ($knownSubjects) {
                    $builder->whereNotIn('subject_type', $knownSubjects)
                        ->orWhereNull('subject_type');
                });
        }

        return $query->orderBy('created_at')->orderBy('id');
    }

    public function headings(): array
    {
        return [
            'ID Log',
            'Nama Pelaku',
            'Email Pelaku',
            'Role Pelaku',
            'Kategori',
            'Jenis Aksi',
            'Keterangan',
            'Jenis Subjek',
            'ID Subjek',
            'Waktu',
        ];
    }

    public function map($log): array
    {
        return [
            $log->id,
            $log->user?->name ?? 'Pengguna dihapus',
            $log->user?->email ?? '',
            $log->role,
            self::categoryLabelFor($log->role, $log->subject_type),
            $log->action_type,
            $log->description,
            $log->subject_type,
            $log->subject_id,
            $log->created_at?->format('Y-m-d H:i:s'),
        ];
    }

    public static function categoryLabelFor(?string $role, ?string $subjectType): string
    {
        if (in_array($subjectType, self::JOB_MANAGEMENT_SUBJECTS, true)) {
            return self::CATEGORIES['job_management'];
        }

        if (in_array($subjectType, self::APPLICATION_SUBJECTS, true)) {
            return self::CATEGORIES['applications'];
        }

        if ($role === 'admin') {
            return self::CATEGORIES['administration'];
        }

        if (in_array($subjectType, self::USER_ACTIVITY_SUBJECTS, true)) {
            return self::CATEGORIES['user_activity'];
        }

        return self::CATEGORIES['other'];
    }
}
