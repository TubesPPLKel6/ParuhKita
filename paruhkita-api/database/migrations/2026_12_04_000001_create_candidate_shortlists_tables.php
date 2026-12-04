<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('candidate_shortlists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_profile_id')->constrained()->cascadeOnDelete();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index(['merchant_profile_id', 'updated_at']);
        });

        Schema::create('candidate_shortlist_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('candidate_shortlist_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->text('note')->nullable();
            $table->timestamps();

            $table->unique(['candidate_shortlist_id', 'student_user_id'], 'shortlist_student_unique');
            $table->index('student_user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('candidate_shortlist_items');
        Schema::dropIfExists('candidate_shortlists');
    }
};
