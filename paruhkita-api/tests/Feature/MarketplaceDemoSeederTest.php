<?php

namespace Tests\Feature;

use App\Models\MerchantProfile;
use App\Models\User;
use Database\Seeders\MarketplaceDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MarketplaceDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_marketplace_demo_seeder_populates_jobs_applications_and_active_work_idempotently(): void
    {
        $merchant = User::create([
            'name' => 'Warung Bu Dewi',
            'email' => 'merchant@paruhkita.test',
            'password' => 'password123',
            'role' => 'merchant',
        ]);
        MerchantProfile::create([
            'user_id' => $merchant->id,
            'merchant_name' => 'Warung Bu Dewi',
            'category' => 'Makanan & Minuman',
            'address' => 'Jl. Kaliurang, Yogyakarta',
        ]);

        $this->seed(MarketplaceDemoSeeder::class);
        $this->seed(MarketplaceDemoSeeder::class);

        $this->assertDatabaseCount('job_posts', 4);
        $this->assertDatabaseCount('job_applications', 6);
        $this->assertDatabaseCount('work_logbooks', 1);
        $this->assertDatabaseHas('job_applications', [
            'user_id' => User::where('email', 'rina.demo@paruhkita.test')->value('id'),
            'status' => 'accepted',
        ]);
        $this->assertDatabaseHas('job_applications', ['status' => 'pending']);
        $this->assertDatabaseHas('job_applications', ['status' => 'reviewing']);
        $this->assertDatabaseHas('job_applications', ['status' => 'interview']);
        $this->assertDatabaseHas('job_applications', ['status' => 'trial']);
        $this->assertDatabaseHas('job_applications', ['status' => 'rejected']);
        $this->assertDatabaseHas('work_logbooks', [
            'user_id' => User::where('email', 'rina.demo@paruhkita.test')->value('id'),
            'merchant_id' => $merchant->id,
            'status' => 'pending',
        ]);
    }
}
