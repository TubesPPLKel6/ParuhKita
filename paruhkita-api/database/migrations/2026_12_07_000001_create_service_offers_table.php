<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 150);
            $table->string('category', 100);
            $table->text('description');
            $table->decimal('price', 12, 2);
            $table->unsignedSmallInteger('duration_days');
            $table->boolean('is_available')->default(true);
            $table->timestamps();

            $table->index(['is_available', 'category']);
            $table->index(['student_id', 'is_available']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_offers');
    }
};
