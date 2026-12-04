<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_logbooks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('merchant_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('job_application_id')->nullable()->constrained('job_applications')->nullOnDelete();
            $table->string('job_title');
            $table->string('merchant_name');
            $table->string('merchant_location')->nullable();
            $table->date('work_date');
            $table->string('start_time', 5);
            $table->string('end_time', 5);
            $table->decimal('duration_hours', 5, 2);
            $table->text('activity_description');
            $table->string('evidence_path', 500)->nullable();
            $table->string('evidence_name')->nullable();
            $table->string('status', 30)->default('pending');
            $table->text('merchant_note')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['merchant_id', 'status']);
            $table->index('work_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('work_logbooks');
    }
};
