<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('service_offer_id')->constrained('service_offers')->restrictOnDelete();
            $table->string('service_title', 150);
            $table->string('service_category', 100);
            $table->decimal('unit_price', 12, 2);
            $table->unsignedSmallInteger('duration_days');
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->text('requirements');
            $table->text('additional_info')->nullable();
            $table->text('student_note')->nullable();
            $table->string('status', 30)->default('pending');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['merchant_id', 'status']);
            $table->index(['student_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_orders');
    }
};
