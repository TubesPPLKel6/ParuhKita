<?php

namespace Tests\Feature;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminDashboardTrendTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_returns_daily_summary_trend_for_selected_period(): void
    {
        Carbon::setTestNow('2026-12-12 12:00:00');

        try {
            $admin = User::create([
                'name' => 'Admin ParuhKita',
                'email' => 'dashboard.trend@test.local',
                'password' => Hash::make('password123'),
                'role' => 'admin',
            ]);
            User::create([
                'name' => 'Mahasiswa Baru',
                'email' => 'dashboard.trend.student@test.local',
                'password' => Hash::make('password123'),
                'role' => 'mahasiswa',
            ]);

            $this->actingAs($admin, 'sanctum')
                ->getJson('/api/v1/admin/dashboard?period=week')
                ->assertOk()
                ->assertJsonCount(7, 'data.summary_trend')
                ->assertJsonPath('data.summary_trend.6.users', 1)
                ->assertJsonPath('data.summary_trend.0.acceptance_rate', null)
                ->assertJsonStructure([
                    'data' => [
                        'summary_trend' => [
                            ['label', 'users', 'jobs', 'applications', 'acceptance_rate'],
                        ],
                    ],
                ]);
        } finally {
            Carbon::setTestNow();
        }
    }
}
