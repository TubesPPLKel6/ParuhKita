<?php

namespace App\Console\Commands;

use App\Models\ServiceDelivery;
use App\Models\ServiceOrder;
use App\Models\ServiceWallet;
use App\Models\ServiceWalletTransaction;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireServiceOrders extends Command
{
    protected $signature = 'service:expire';
    protected $description = 'Batalkan pesanan lewat 5 hari dan selesaikan hasil lewat 10 hari';

    public function handle(): int
    {
        $pendingExpired = ServiceOrder::where('status', 'pending')
            ->whereNotNull('response_deadline_at')
            ->where('response_deadline_at', '<=', now())
            ->get();

        foreach ($pendingExpired as $order) {
            DB::transaction(function () use ($order) {
                $order = ServiceOrder::whereKey($order->id)->lockForUpdate()->first();
                if ($order->status !== 'pending') return;
                $order->update(['status' => 'cancelled']);
                $this->refund($order);
            });
        }

        $deliveriesExpired = ServiceDelivery::whereIn('status', ['submitted', 'revision_requested'])
            ->whereHas('order', function ($query) {
                $query->whereIn('status', ['accepted', 'in_progress'])
                    ->whereNotNull('delivery_deadline_at')
                    ->where('delivery_deadline_at', '<=', now());
            })
            ->with('order')
            ->get();

        foreach ($deliveriesExpired as $delivery) {
            DB::transaction(function () use ($delivery) {
                $order = ServiceOrder::whereKey($delivery->service_order_id)->lockForUpdate()->first();
                if (! in_array($order->status, ['accepted', 'in_progress'], true)) return;
                $delivery->update(['status' => 'approved']);
                $order->update(['status' => 'completed', 'completed_at' => now()]);
                $this->settle($order);
            });
        }

        $this->info('Expired service orders and deliveries processed.');
        return self::SUCCESS;
    }

    private function refund(ServiceOrder $order): void
    {
        $amount = (float) $order->unit_price * (int) $order->quantity;
        $wallet = ServiceWallet::firstOrCreate(['user_id' => $order->merchant_id], ['balance' => 0, 'held_balance' => 0]);
        $reference = 'REFUND-' . $order->id;
        if (ServiceWalletTransaction::where('reference', $reference)->exists()) {
            return;
        }
        if ((float) $wallet->held_balance >= $amount) {
            $wallet->decrement('held_balance', $amount);
            $wallet->increment('balance', $amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $wallet->id,
                'type' => 'refund',
                'source' => 'service',
                'amount' => $amount,
                'reference' => $reference,
                'description' => 'Saldo dikembalikan karena pesanan tidak ditanggapi 5 hari',
            ]);
            return;
        }

        throw new \RuntimeException("Saldo escrow tidak mencukupi untuk mengembalikan pesanan jasa #{$order->id}.");
    }

    private function settle(ServiceOrder $order): void
    {
        $amount = (float) $order->unit_price * (int) $order->quantity;
        $merchantWallet = ServiceWallet::firstOrCreate(['user_id' => $order->merchant_id], ['balance' => 0, 'held_balance' => 0]);
        $studentWallet = ServiceWallet::firstOrCreate(['user_id' => $order->student_id], ['balance' => 0, 'held_balance' => 0]);
        $reference = 'SETTLE-' . $order->id;
        if (ServiceWalletTransaction::where('reference', $reference)->exists()) {
            return;
        }
        if ((float) $merchantWallet->held_balance >= $amount) {
            $merchantWallet->decrement('held_balance', $amount);
            $studentWallet->increment('balance', $amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $studentWallet->id,
                'type' => 'payment',
                'source' => 'service',
                'amount' => $amount,
                'reference' => $reference,
                'description' => 'Saldo diterima otomatis karena revisi/hasil tidak ditanggapi 10 hari',
            ]);
            return;
        }

        throw new \RuntimeException("Saldo escrow tidak mencukupi untuk pesanan jasa #{$order->id}.");
    }
}
