<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_offers', function (Blueprint $table) {
            $table->json('offered_skills')->nullable()->after('description');
            $table->text('supporting_info')->nullable()->after('offered_skills');
            $table->json('portfolio_ids')->nullable()->after('supporting_info');
        });
    }

    public function down(): void
    {
        Schema::table('service_offers', function (Blueprint $table) {
            $table->dropColumn(['offered_skills', 'supporting_info', 'portfolio_ids']);
        });
    }
};
