<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('community_posts', function (Blueprint $table) {
            $table->enum('visibility', ['public', 'private'])
                ->default('public')
                ->after('topic');

            $table->index(['community_id', 'visibility']);
        });
    }

    public function down(): void
    {
        Schema::table('community_posts', function (Blueprint $table) {
            $table->dropIndex(['community_id', 'visibility']);
            $table->dropColumn('visibility');
        });
    }
};
