<?php

namespace Tests\Feature;

use App\Models\ServiceOffer;
use App\Models\ServiceOrder;
use App\Models\ServiceWallet;
use App\Models\ServiceWalletTransaction;
use App\Models\User;
use Database\Seeders\ServiceMarketplaceDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ServiceMarketplaceDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_service_marketplace_demo_seeder_creates_varied_idempotent_examples(): void
    {
        $student = User::create([
            'name' => 'Budi Santoso',
            'email' => 'mahasiswa@paruhkita.test',
            'password' => 'password123',
            'role' => 'mahasiswa',
        ]);
        User::create([
            'name' => 'Warung Bu Dewi',
            'email' => 'merchant@paruhkita.test',
            'password' => 'password123',
            'role' => 'merchant',
        ]);

        $this->seed(ServiceMarketplaceDemoSeeder::class);
        $this->seed(ServiceMarketplaceDemoSeeder::class);

        $this->assertDatabaseCount('service_offers', 3);
        $this->assertDatabaseCount('service_orders', 2);
        $this->assertDatabaseHas('service_offers', [
            'student_id' => $student->id,
            'title' => 'Desain Konten Media Sosial',
            'is_available' => true,
        ]);
        $this->assertDatabaseHas('service_orders', [
            'service_title' => 'Pembuatan Landing Page UMKM',
            'status' => 'pending',
        ]);
        $this->assertDatabaseHas('service_orders', [
            'service_title' => 'Editing Video Reels Produk',
            'status' => 'completed',
        ]);
        $this->assertSame(
            0,
            ServiceOffer::where('title', 'Desain Konten Media Sosial')->firstOrFail()->orders()->count()
        );
        $this->assertSame(1, ServiceOrder::where('status', 'pending')->count());
        $merchantWallet = ServiceWallet::where('user_id', User::where('email', 'merchant@paruhkita.test')->value('id'))->firstOrFail();
        $studentWallet = ServiceWallet::where('user_id', $student->id)->firstOrFail();
        $this->assertSame(750000.0, (float) $merchantWallet->held_balance);
        $this->assertSame(250000.0, (float) $studentWallet->balance);
        $this->assertDatabaseCount('service_wallet_transactions', 3);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/service-offers')
            ->assertOk()
            ->assertJsonFragment([
                'title' => 'Desain Konten Media Sosial',
                'orders_count' => 0,
            ])
            ->assertJsonFragment([
                'title' => 'Pembuatan Landing Page UMKM',
                'orders_count' => 1,
            ]);
    }
}
