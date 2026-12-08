<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_bank_accounts', function (Blueprint $table) {
            $table->string('account_type', 30)->nullable()->after('account_name');
        });

        Schema::table('service_wallet_top_ups', function (Blueprint $table) {
            $table->string('bank_name', 100)->nullable()->after('virtual_account');
        });
    }

    public function down(): void
    {
        Schema::table('service_wallet_top_ups', function (Blueprint $table) {
            $table->dropColumn('bank_name');
        });

        Schema::table('service_bank_accounts', function (Blueprint $table) {
            $table->dropColumn('account_type');
        });
    }
};
