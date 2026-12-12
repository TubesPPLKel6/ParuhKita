<?php

namespace Tests\Feature;

use App\Models\Notification;
use App\Models\ServiceOffer;
use App\Models\ServiceWallet;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ServiceOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_merchant_can_order_student_offer_and_student_can_progress_it(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/service-offers')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Desain Konten')
            ->assertJsonPath('data.0.student.name', 'Sari Mahasiswa');
        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/service-offers?category=Kreatif&min_price=100000&max_duration=4')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $offer->id);

        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/service-offers/{$offer->id}")
            ->assertOk()
            ->assertJsonPath('data.student.skills.0', 'Desain Grafis')
            ->assertJsonPath('data.student.portfolios.0.title', 'Portofolio Poster');

        $created = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat 3 konten promosi untuk media sosial.',
                'quantity' => 3,
                'additional_info' => 'Gunakan warna brand perusahaan.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.status_label', 'Menunggu Konfirmasi')
            ->assertJsonPath('data.total_price', 450000);

        $orderId = $created->json('data.id');
        $this->assertDatabaseHas('service_orders', [
            'id' => $orderId,
            'merchant_id' => $merchant->id,
            'student_id' => $student->id,
            'service_offer_id' => $offer->id,
            'status' => 'pending',
        ]);
        $this->assertDatabaseHas('service_wallet_transactions', [
            'wallet_id' => ServiceWallet::where('user_id', $merchant->id)->value('id'),
            'reference' => 'HOLD-ORDER-' . $orderId,
            'amount' => 450000,
        ]);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $student->id,
            'type' => 'service_order',
            'title' => 'Pesanan jasa baru',
        ]);

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/student/service-orders')
            ->assertOk()
            ->assertJsonPath('data.0.id', $orderId);

        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/service-orders/{$orderId}/status", ['status' => 'accepted'])
            ->assertOk()
            ->assertJsonPath('data.status', 'accepted');
        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/service-orders/{$orderId}/status", ['status' => 'in_progress'])
            ->assertOk()
            ->assertJsonPath('data.status', 'in_progress');
        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/service-orders/{$orderId}/status", ['status' => 'completed'])
            ->assertUnprocessable();
        $delivery = $this->actingAs($student, 'sanctum')
            ->postJson("/api/v1/student/service-orders/{$orderId}/deliveries", [
                'description' => 'Hasil akhir sudah siap untuk direview merchant.',
            ]);
        $delivery->assertCreated();
        $deliveryId = $delivery->json('data.id');
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/service-orders/{$orderId}/deliveries/{$deliveryId}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'completed');
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/service-orders/{$orderId}/deliveries/{$deliveryId}/approve")
            ->assertUnprocessable();
        $this->assertSame(450000.0, (float) ServiceWallet::where('user_id', $student->id)->value('balance'));
        $this->assertSame(0.0, (float) ServiceWallet::where('user_id', $merchant->id)->value('held_balance'));
        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/service/wallet')
            ->assertOk()
            ->assertJsonPath('data.service_balance', 450000)
            ->assertJsonPath('data.transactions.0.type', 'payment')
            ->assertJsonPath('data.transactions.0.description', 'Pencairan hasil pesanan Desain Konten');

        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/service-orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.status_label', 'Selesai');
        $this->assertGreaterThanOrEqual(3, Notification::query()->where('user_id', $merchant->id)->count());

        $inbox = $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/notifications/inbox')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'service_order');
        $notificationId = $inbox->json('data.0.id');
        $this->actingAs($merchant, 'sanctum')
            ->patchJson("/api/v1/merchant/notifications/inbox/{$notificationId}/read")
            ->assertOk();
        $this->assertDatabaseHas('notifications', ['id' => $notificationId, 'is_read' => true]);
    }

    public function test_student_must_provide_a_reason_to_reject_an_order(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();
        $created = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat satu desain promosi.',
            ])
            ->assertCreated();
        $orderId = $created->json('data.id');
        $url = "/api/v1/student/service-orders/{$orderId}/status";

        $this->actingAs($student, 'sanctum')
            ->patchJson($url, ['status' => 'rejected'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['student_note'])
            ->assertJsonPath('errors.student_note.0', 'Alasan penolakan wajib diisi.');
        $this->actingAs($student, 'sanctum')
            ->patchJson($url, ['status' => 'rejected', 'student_note' => '   '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['student_note']);
        $this->assertDatabaseHas('service_orders', [
            'id' => $orderId,
            'status' => 'pending',
            'student_note' => null,
        ]);

        $reason = 'Jadwal pengerjaan berbenturan dengan kegiatan kuliah.';
        $this->actingAs($student, 'sanctum')
            ->patchJson($url, ['status' => 'rejected', 'student_note' => $reason])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath('data.student_note', $reason);
        $this->actingAs($merchant, 'sanctum')
            ->getJson("/api/v1/merchant/service-orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.student_note', $reason);

        $merchantWallet = ServiceWallet::where('user_id', $merchant->id)->firstOrFail();
        $this->assertSame(10000000.0, (float) $merchantWallet->balance);
        $this->assertSame(0.0, (float) $merchantWallet->held_balance);
    }

    public function test_service_order_chat_is_listed_for_both_participants_only(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();
        $created = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat materi promosi.',
                'quantity' => 1,
            ])
            ->assertCreated();
        $orderId = $created->json('data.id');

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/messages')
            ->assertOk()
            ->assertJsonPath('data.0.conversation_type', 'service_order')
            ->assertJsonPath('data.0.service_order_id', $orderId);

        $this->actingAs($student, 'sanctum')
            ->postJson("/api/v1/service-orders/{$orderId}/messages", ['body' => 'Saya mulai mengerjakan.'])
            ->assertCreated()
            ->assertJsonPath('data.sender_id', $student->id)
            ->assertJsonPath('data.sender_name', $student->name);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/messages')
            ->assertOk()
            ->assertJsonPath('data.0.conversation_type', 'service_order')
            ->assertJsonPath('data.0.service_order_id', $orderId)
            ->assertJsonPath('data.0.service_title', 'Desain Konten');

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/messages')
            ->assertOk()
            ->assertJsonPath('data.0.conversation_type', 'service_order')
            ->assertJsonPath('data.0.other_user.name', 'Merchant Contoh');

        $otherMerchant = $this->makeUser('other-order-merchant@test.local', 'merchant');
        $this->actingAs($otherMerchant, 'sanctum')
            ->getJson('/api/v1/messages')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_personal_block_prevents_new_service_order_chat_messages(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();
        $order = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat materi promosi.',
                'quantity' => 1,
            ])
            ->assertCreated();
        $orderId = $order->json('data.id');

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/blocks', ['user_id' => $student->id])
            ->assertCreated();
        $this->actingAs($student, 'sanctum')
            ->postJson("/api/v1/service-orders/{$orderId}/messages", ['body' => 'Pesan baru ditolak.'])
            ->assertForbidden();
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/service-orders/{$orderId}/messages", ['body' => 'Balasan baru ditolak.'])
            ->assertForbidden();
    }

    public function test_merchant_can_edit_or_cancel_only_pending_orders_and_cannot_order_unavailable_offers(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();
        $create = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat desain logo.',
            ])
            ->assertCreated();
        $orderId = $create->json('data.id');

        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/service-orders/{$orderId}", [
                'requirements' => 'Buat 2 konsep desain logo.',
                'quantity' => 2,
            ])
            ->assertOk()
            ->assertJsonPath('data.quantity', 2);
        $this->assertSame(9700000.0, (float) ServiceWallet::where('user_id', $merchant->id)->value('balance'));
        $this->assertSame(300000.0, (float) ServiceWallet::where('user_id', $merchant->id)->value('held_balance'));

        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/service-orders/{$orderId}/status", ['status' => 'accepted'])
            ->assertOk();
        $this->actingAs($merchant, 'sanctum')
            ->putJson("/api/v1/merchant/service-orders/{$orderId}", ['quantity' => 4])
            ->assertUnprocessable();
        $this->actingAs($merchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/service-orders/{$orderId}")
            ->assertUnprocessable();

        $secondOffer = $this->makeOffer($student, ['title' => 'Jasa Foto Produk']);
        $this->actingAs($student, 'sanctum')
            ->deleteJson("/api/v1/student/service-offers/{$secondOffer->id}")
            ->assertOk();
        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/merchant/service-offers')
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $secondOffer->id,
                'requirements' => 'Foto produk baru.',
            ])
            ->assertUnprocessable();

        $this->actingAs($merchant, 'sanctum')
            ->deleteJson("/api/v1/merchant/service-orders/{$orderId}")
            ->assertUnprocessable();
    }

    public function test_only_resource_owners_can_manage_offers_and_orders(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();
        $otherStudent = $this->makeUser('other-student@test.local', 'mahasiswa');
        $otherMerchant = $this->makeUser('other-merchant@test.local', 'merchant');

        $order = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat poster.',
            ])
            ->assertCreated();
        $orderId = $order->json('data.id');

        $this->actingAs($otherStudent, 'sanctum')
            ->putJson("/api/v1/student/service-offers/{$offer->id}", [
                'title' => 'Mengubah penawaran orang lain',
                'category' => 'Desain',
                'description' => 'Tidak boleh.',
                'price' => 150000,
                'duration_days' => 5,
            ])
            ->assertNotFound();
        $this->actingAs($otherMerchant, 'sanctum')
            ->getJson("/api/v1/merchant/service-orders/{$orderId}")
            ->assertNotFound();
        $this->actingAs($otherStudent, 'sanctum')
            ->patchJson("/api/v1/student/service-orders/{$orderId}/status", ['status' => 'accepted'])
            ->assertNotFound();
        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/merchant/service-offers')
            ->assertForbidden();
    }

    public function test_student_can_manage_own_service_offers(): void
    {
        $student = $this->makeUser('offer-owner@test.local', 'mahasiswa');

        $created = $this->actingAs($student, 'sanctum')
            ->postJson('/api/v1/student/service-offers', [
                'title' => 'Jasa Ilustrasi',
                'category' => 'Kreatif',
                'description' => 'Ilustrasi digital sesuai brief.',
                'offered_skills' => ['Ilustrasi Digital', 'Adobe Illustrator'],
                'supporting_info' => 'Maksimal 2 kali revisi minor.',
                'portfolio_ids' => [],
                'price' => 225000,
                'duration_days' => 7,
            ])
            ->assertCreated()
            ->assertJsonPath('data.is_available', true);
        $offerId = $created->json('data.id');

        $this->actingAs($student, 'sanctum')
            ->getJson("/api/v1/student/service-offers/{$offerId}")
            ->assertOk()
            ->assertJsonPath('data.offered_skills.0', 'Ilustrasi Digital')
            ->assertJsonPath('data.supporting_info', 'Maksimal 2 kali revisi minor.');

        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/student/service-offers/{$offerId}", [
                'title' => 'Jasa Ilustrasi Digital',
                'category' => 'Kreatif',
                'description' => 'Ilustrasi digital sesuai brief.',
                'price' => 250000,
                'duration_days' => 5,
                'is_available' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.is_available', false);

        $this->assertDatabaseHas('notifications', [
            'user_id' => $student->id,
            'type' => 'service_offer',
            'title' => 'Penawaran jasa berhasil ditambahkan',
        ]);
        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/service-offers/{$offerId}/activate")
            ->assertOk()
            ->assertJsonPath('data.is_available', true);
        $this->actingAs($student, 'sanctum')
            ->deleteJson("/api/v1/student/service-offers/{$offerId}/permanent")
            ->assertOk();
    }

    public function test_wallet_topup_credits_balance_only_after_owner_confirms_once(): void
    {
        [, $merchant] = $this->makeMarketplace();

        $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/service/wallet/topup', ['amount' => 25000])
            ->assertUnprocessable();
        $this->actingAs($merchant, 'sanctum')
            ->putJson('/api/v1/service/bank-account', [
                'bank_name' => 'Bank Contoh',
                'account_number' => '1234567890',
                'account_name' => 'Merchant Contoh',
                'account_type' => 'savings',
            ])
            ->assertOk()
            ->assertJsonPath('data.account_type', 'savings');

        $created = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/service/wallet/topup', ['amount' => 25000])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.bank_name', 'Bank Contoh');
        $topUpId = $created->json('data.id');

        $this->assertSame(10000000.0, (float) ServiceWallet::where('user_id', $merchant->id)->value('balance'));
        $this->assertDatabaseHas('service_wallet_top_ups', [
            'id' => $topUpId,
            'user_id' => $merchant->id,
            'status' => 'pending',
        ]);

        $otherMerchant = $this->makeUser('other-topup@test.local', 'merchant');
        $this->actingAs($otherMerchant, 'sanctum')
            ->postJson("/api/v1/service/wallet/topup/{$topUpId}/confirm")
            ->assertNotFound();

        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/service/wallet/topup/{$topUpId}/confirm")
            ->assertOk()
            ->assertJsonPath('data.balance', 10025000);
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/service/wallet/topup/{$topUpId}/confirm")
            ->assertUnprocessable();

        $this->assertSame(10025000.0, (float) ServiceWallet::where('user_id', $merchant->id)->value('balance'));
        $this->assertDatabaseCount('service_wallet_transactions', 1);
    }

    public function test_order_cannot_be_completed_when_merchant_escrow_is_missing(): void
    {
        [$student, $merchant, $offer] = $this->makeMarketplace();
        $created = $this->actingAs($merchant, 'sanctum')
            ->postJson('/api/v1/merchant/service-orders', [
                'service_offer_id' => $offer->id,
                'requirements' => 'Buat satu desain promosi.',
            ])
            ->assertCreated();
        $orderId = $created->json('data.id');

        $this->actingAs($student, 'sanctum')
            ->patchJson("/api/v1/student/service-orders/{$orderId}/status", ['status' => 'accepted'])
            ->assertOk();
        $delivery = $this->actingAs($student, 'sanctum')
            ->postJson("/api/v1/student/service-orders/{$orderId}/deliveries", [
                'description' => 'Hasil final.',
            ])
            ->assertCreated();

        ServiceWallet::where('user_id', $merchant->id)->update(['held_balance' => 0]);
        $this->actingAs($merchant, 'sanctum')
            ->postJson("/api/v1/merchant/service-orders/{$orderId}/deliveries/{$delivery->json('data.id')}/approve")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('escrow');

        $this->assertDatabaseHas('service_orders', ['id' => $orderId, 'status' => 'accepted']);
        $this->assertSame(0.0, (float) ServiceWallet::where('user_id', $student->id)->value('balance'));
    }

    public function test_student_can_save_account_type_for_withdrawal_account(): void
    {
        $student = $this->makeUser('student-bank@test.local', 'mahasiswa');
        $account = [
            'bank_name' => 'Bank Contoh',
            'account_number' => '9876543210',
            'account_name' => 'Sari Mahasiswa',
            'account_type' => 'current',
        ];

        $this->actingAs($student, 'sanctum')
            ->putJson('/api/v1/service/bank-account', $account)
            ->assertOk()
            ->assertJsonPath('data.account_type', 'current');
        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/service/bank-account')
            ->assertOk()
            ->assertJsonPath('data.account_type', 'current');
    }

    private function makeMarketplace(): array
    {
        $student = $this->makeUser('sari-student@test.local', 'mahasiswa');
        $student->studentProfile()->create([
            'university' => 'Universitas Contoh',
            'major' => 'Desain Komunikasi Visual',
            'bio' => 'Mahasiswa desain.',
        ]);
        $student->studentSkills()->create(['skill_name' => 'Desain Grafis']);
        $student->studentPortfolios()->create([
            'title' => 'Portofolio Poster',
            'description' => 'Kumpulan desain poster.',
            'file_url' => 'https://example.test/portfolio.pdf',
        ]);

        $merchant = $this->makeUser('merchant-order@test.local', 'merchant');
        $merchant->merchantProfile()->create([
            'merchant_name' => 'Toko Contoh',
            'category' => 'Retail',
            'is_verified' => true,
            'verification_status' => 'approved',
        ]);
        ServiceWallet::create([
            'user_id' => $merchant->id,
            'balance' => 10000000,
            'held_balance' => 0,
            'part_time_balance' => 0,
        ]);

        return [$student, $merchant, $this->makeOffer($student)];
    }

    private function makeOffer(User $student, array $attributes = []): ServiceOffer
    {
        return ServiceOffer::create($attributes + [
            'student_id' => $student->id,
            'title' => 'Desain Konten',
            'category' => 'Kreatif',
            'description' => 'Desain konten promosi untuk media sosial.',
            'price' => 150000,
            'duration_days' => 4,
            'is_available' => true,
        ]);
    }

    private function makeUser(string $email, string $role): User
    {
        return User::create([
            'name' => $role === 'merchant' ? 'Merchant Contoh' : 'Sari Mahasiswa',
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
            'account_status' => 'active',
        ]);
    }
}
