<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_wallets', function (Blueprint $table) {
            $table->decimal('held_balance', 14, 2)->default(0)->after('balance');
        });
        Schema::table('service_orders', function (Blueprint $table) {
            $table->timestamp('response_deadline_at')->nullable()->after('completed_at');
            $table->timestamp('delivery_deadline_at')->nullable()->after('response_deadline_at');
        });
    }

    public function down(): void
    {
        Schema::table('service_orders', function (Blueprint $table) {
            $table->dropColumn(['response_deadline_at', 'delivery_deadline_at']);
        });
        Schema::table('service_wallets', function (Blueprint $table) {
            $table->dropColumn('held_balance');
        });
    }
};
