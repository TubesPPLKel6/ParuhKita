<?php

namespace Database\Seeders;

use App\Models\ServiceOffer;
use App\Models\ServiceOrder;
use App\Models\ServiceWallet;
use App\Models\ServiceWalletTransaction;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ServiceMarketplaceDemoSeeder extends Seeder
{
    public function run(): void
    {
        $student = User::where('email', 'mahasiswa@paruhkita.test')->firstOrFail();
        $merchant = User::where('email', 'merchant@paruhkita.test')->firstOrFail();
        ServiceWallet::firstOrCreate(
            ['user_id' => $merchant->id],
            ['balance' => 1500000, 'held_balance' => 0, 'part_time_balance' => 0],
        );

        $offers = [];
        foreach ([
            'social-design' => [
                'title' => 'Desain Konten Media Sosial',
                'category' => 'Desain & Kreatif',
                'description' => 'Paket desain konten Instagram untuk promosi produk, termasuk 5 desain feed yang siap dipublikasikan.',
                'price' => 150000,
                'duration_days' => 3,
                'is_available' => true,
            ],
            'landing-page' => [
                'title' => 'Pembuatan Landing Page UMKM',
                'category' => 'Web Development',
                'description' => 'Landing page responsif untuk memperkenalkan usaha, menampilkan produk, dan mengarahkan pelanggan untuk menghubungi bisnis.',
                'price' => 750000,
                'duration_days' => 7,
                'is_available' => true,
            ],
            'video-editing' => [
                'title' => 'Editing Video Reels Produk',
                'category' => 'Video & Editing',
                'description' => 'Editing video pendek vertikal untuk promosi produk, termasuk pemotongan klip, teks, musik, dan transisi sederhana.',
                'price' => 250000,
                'duration_days' => 2,
                'is_available' => false,
            ],
        ] as $key => $offerData) {
            $offers[$key] = ServiceOffer::updateOrCreate(
                ['student_id' => $student->id, 'title' => $offerData['title']],
                $offerData
            );
        }

        foreach ([
            [
                'offer' => 'landing-page',
                'requirements' => 'Buat landing page sederhana untuk promosi menu dan informasi kontak Warung Bu Dewi.',
                'additional_info' => 'Pesanan demo dengan status menunggu respons mahasiswa.',
                'status' => 'pending',
                'accepted_at' => null,
                'completed_at' => null,
            ],
            [
                'offer' => 'video-editing',
                'requirements' => 'Edit video promosi produk berdurasi sekitar 30 detik untuk Instagram Reels.',
                'additional_info' => 'Pesanan demo yang sudah selesai; penawaran kemudian dinonaktifkan.',
                'status' => 'completed',
                'accepted_at' => now()->subDays(4),
                'completed_at' => now()->subDays(2),
            ],
        ] as $orderData) {
            $offer = $offers[$orderData['offer']];
            $order = ServiceOrder::firstOrCreate(
                [
                    'merchant_id' => $merchant->id,
                    'student_id' => $student->id,
                    'service_offer_id' => $offer->id,
                    'requirements' => $orderData['requirements'],
                ],
                [
                    'service_title' => $offer->title,
                    'service_category' => $offer->category,
                    'unit_price' => $offer->price,
                    'duration_days' => $offer->duration_days,
                    'quantity' => 1,
                    'additional_info' => $orderData['additional_info'],
                    'status' => $orderData['status'],
                    'accepted_at' => $orderData['accepted_at'],
                    'completed_at' => $orderData['completed_at'],
                ]
            );
            if ($order->wasRecentlyCreated) {
                $this->fundDemoOrder($order);
            }
        }

        $this->command?->info('Data demo penawaran jasa siap: penawaran baru, pesanan menunggu, dan riwayat selesai.');
    }

    private function fundDemoOrder(ServiceOrder $order): void
    {
        DB::transaction(function () use ($order) {
            $amount = (float) $order->unit_price * (int) $order->quantity;
            $merchantWallet = ServiceWallet::where('user_id', $order->merchant_id)
                ->lockForUpdate()
                ->firstOrFail();
            if ((float) $merchantWallet->balance < $amount) {
                throw new \RuntimeException("Saldo demo tidak mencukupi untuk mendanai pesanan jasa #{$order->id}.");
            }

            $merchantWallet->decrement('balance', $amount);
            $merchantWallet->increment('held_balance', $amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $merchantWallet->id,
                'type' => 'hold',
                'source' => 'service',
                'amount' => $amount,
                'reference' => 'HOLD-ORDER-' . $order->id,
                'description' => "Saldo demo ditangguhkan untuk {$order->service_title}",
            ]);

            if ($order->status !== 'completed') {
                return;
            }

            $studentWallet = ServiceWallet::firstOrCreate(
                ['user_id' => $order->student_id],
                ['balance' => 0, 'held_balance' => 0, 'part_time_balance' => 0],
            );
            $merchantWallet->decrement('held_balance', $amount);
            $studentWallet->increment('balance', $amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $studentWallet->id,
                'type' => 'payment',
                'source' => 'service',
                'amount' => $amount,
                'reference' => 'SETTLE-' . $order->id,
                'description' => "Pencairan demo untuk pesanan {$order->service_title}",
            ]);
        });
    }
}
