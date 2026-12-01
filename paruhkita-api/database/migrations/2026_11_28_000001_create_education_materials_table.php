<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('education_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by_user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->boolean('is_official')->default(false);
            $table->string('title', 160);
            $table->string('slug', 180)->unique();
            $table->enum('category', [
                'pembuatan_cv',
                'pengembangan_portofolio',
                'wawancara',
                'komunikasi_profesional',
                'hak_pekerja',
            ]);
            $table->enum('format', ['artikel', 'video', 'checklist'])->default('artikel');
            $table->enum('level', ['pemula', 'menengah', 'lanjutan'])->default('pemula');
            $table->unsignedSmallInteger('estimated_minutes')->default(5);
            $table->string('summary', 300);
            $table->longText('content');
            $table->string('resource_url', 255)->nullable();
            $table->json('key_takeaways')->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();

            $table->index(['category', 'is_published']);
            $table->index(['created_by_user_id', 'is_official']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('education_materials');
    }
};
