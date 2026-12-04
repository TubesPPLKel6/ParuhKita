<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('badges', function (Blueprint $table) {
            $table->string('color', 20)->default('#2563EB')->after('icon_path');
            $table->string('icon_name', 50)->default('award')->after('color');
        });

        $palette = [
            1 => ['color' => '#2563EB', 'icon_name' => 'award'],
            2 => ['color' => '#059669', 'icon_name' => 'star'],
            3 => ['color' => '#D97706', 'icon_name' => 'trophy'],
            4 => ['color' => '#DC2626', 'icon_name' => 'shield'],
            5 => ['color' => '#7C3AED', 'icon_name' => 'crown'],
        ];

        foreach ($palette as $tier => $visual) {
            DB::table('badges')
                ->where('tier_level', $tier)
                ->update($visual);
        }
    }

    public function down(): void
    {
        Schema::table('badges', function (Blueprint $table) {
            $table->dropColumn(['color', 'icon_name']);
        });
    }
};
