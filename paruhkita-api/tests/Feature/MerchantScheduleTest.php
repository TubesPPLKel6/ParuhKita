<?php

namespace Tests\Feature;

use App\Models\InterviewSchedule;
use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\MerchantProfile;
use App\Models\StudentAvailability;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MerchantScheduleTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    public function test_past_schedules_are_not_included_in_upcoming_section(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-04 10:00:00', 'Asia/Jakarta'));

        [$merchant, $profile] = $this->createMerchant();
        $student = $this->createStudent();
        $job = $this->createJob($profile);
        $application = $this->makeApplication($job, $student);

        $pastDate = $this->createSchedule($profile, $job, $application, '2026-12-03', '09:00', '10:00');
        $todayPast = $this->createSchedule($profile, $job, $application, '2026-12-04', '08:00', '09:00');
        $todayUpcoming = $this->createSchedule($profile, $job, $application, '2026-12-04', '14:00', '15:00');
        $tomorrow = $this->createSchedule($profile, $job, $application, '2026-12-05', '09:00', '10:00');
        $finished = $this->createSchedule($profile, $job, $application, '2026-12-06', '09:00', '10:00', 'selesai');

        $response = $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/schedules')
            ->assertOk()
            ->assertJsonCount(2, 'data.upcoming');

        $upcomingIds = collect($response->json('data.upcoming'))->pluck('id')->all();

        $this->assertContains($todayUpcoming->id, $upcomingIds);
        $this->assertContains($tomorrow->id, $upcomingIds);
        $this->assertNotContains($pastDate->id, $upcomingIds);
        $this->assertNotContains($todayPast->id, $upcomingIds);
        $this->assertNotContains($finished->id, $upcomingIds);
    }

    public function test_merchant_cannot_create_or_reschedule_schedule_to_a_past_date(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-04 10:00:00', 'Asia/Jakarta'));

        [$merchant, $profile] = $this->createMerchant();
        $student = $this->createStudent();
        $job = $this->createJob($profile);
        $application = $this->makeApplication($job, $student);
        $existing = $this->createSchedule($profile, $job, $application, '2026-12-05', '09:00', '10:00');

        $payload = [
            'job_application_id' => $application->id,
            'interview_type' => 'tatap_muka',
            'scheduled_date' => '2026-12-03',
            'start_time' => '13:00',
            'end_time' => '14:00',
            'location' => 'Kantor Pusat',
        ];

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/schedules', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['scheduled_date']);

        // Tanggal klien bisa lebih maju dari jam server (mis. server tertinggal beberapa hari).
        $payload['scheduled_date'] = '2026-12-05';
        $payload['client_today'] = '2026-12-07';
        $payload['start_time'] = '15:00';
        $payload['end_time'] = '15:30';

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/schedules', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['scheduled_date']);

        unset($payload['client_today']);
        $payload['scheduled_date'] = '2026-12-04';
        $payload['start_time'] = '16:00';
        $payload['end_time'] = '17:00';

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/schedules', $payload)
            ->assertCreated();

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/schedules/{$existing->id}", [
                'scheduled_date' => '2026-12-03',
                'start_time' => '09:00',
                'end_time' => '10:00',
                'location' => 'Kantor Pusat',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['scheduled_date']);
    }

    public function test_schedule_date_must_match_candidate_availability_day(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-04 10:00:00', 'Asia/Jakarta'));

        [$merchant, $profile] = $this->createMerchant();
        $student = $this->createStudent();
        StudentAvailability::create([
            'user_id' => $student->id,
            'day_of_week' => 'Rabu',
            'start_time' => '09:00',
            'end_time' => '17:00',
            'hours_per_day' => 8,
        ]);

        $job = $this->createJob($profile);
        $application = $this->makeApplication($job, $student);

        $payload = [
            'job_application_id' => $application->id,
            'interview_type' => 'tatap_muka',
            'scheduled_date' => '2026-12-05',
            'start_time' => '09:00',
            'end_time' => '09:30',
            'location' => 'Kantor Pusat',
            'availability_label' => 'Rabu, 09.00 – 17.00',
        ];

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/schedules', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['scheduled_date']);

        $payload['scheduled_date'] = '2026-12-09';

        $created = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/schedules', $payload)
            ->assertCreated();

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/schedules/{$created->json('data.id')}", [
                'scheduled_date' => '2026-12-10',
                'start_time' => '09:00',
                'end_time' => '09:30',
                'location' => 'Kantor Pusat',
                'availability_label' => 'Rabu, 09.00 – 17.00',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['scheduled_date']);
    }

    /**
     * @return array{0: User, 1: MerchantProfile}
     */
    private function createMerchant(): array
    {
        $user = User::create([
            'name' => 'Merchant Jadwal',
            'email' => 'merchant-schedule@test.local',
            'password' => Hash::make('password123'),
            'role' => 'merchant',
        ]);

        $profile = MerchantProfile::create([
            'user_id' => $user->id,
            'merchant_name' => 'Kopi Jadwal',
            'category' => 'F&B',
            'description' => 'Usaha demo',
            'phone' => '08123456789',
            'address' => 'Yogyakarta',
            'is_verified' => true,
        ]);

        return [$user, $profile];
    }

    private function createStudent(): User
    {
        return User::create([
            'name' => 'Budi Santoso',
            'email' => 'student-schedule@test.local',
            'password' => Hash::make('password123'),
            'role' => 'mahasiswa',
        ]);
    }

    private function createJob(MerchantProfile $profile): JobPost
    {
        return JobPost::create([
            'merchant_profile_id' => $profile->id,
            'title' => 'Barista Paruh Waktu',
            'category' => 'Food & Beverage',
            'location' => 'Yogyakarta',
            'schedule' => 'Senin - Jumat, 09:00 - 14:00',
            'wage' => 'Rp 25.000/jam',
            'quota' => 2,
            'description' => 'Membuat kopi.',
            'status' => 'active',
        ]);
    }

    private function makeApplication(JobPost $job, User $student): JobApplication
    {
        return JobApplication::create([
            'job_post_id' => $job->id,
            'user_id' => $student->id,
            'status' => 'interview',
        ]);
    }

    private function createSchedule(
        MerchantProfile $profile,
        JobPost $job,
        JobApplication $application,
        string $date,
        string $start,
        string $end,
        string $status = 'dikonfirmasi'
    ): InterviewSchedule {
        return InterviewSchedule::create([
            'merchant_profile_id' => $profile->id,
            'job_post_id' => $job->id,
            'job_application_id' => $application->id,
            'user_id' => $application->user_id,
            'interview_type' => 'tatap_muka',
            'scheduled_date' => $date,
            'start_time' => $start,
            'end_time' => $end,
            'location' => 'Kantor Pusat',
            'status' => $status,
        ]);
    }
}
