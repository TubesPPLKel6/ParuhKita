<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('communities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('creator_user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('slug', 160)->unique();
            $table->string('category', 80);
            $table->string('scope_region', 80)->default('Nasional');
            $table->text('description');
            $table->text('rules')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['category', 'is_active']);
        });

        Schema::create('community_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')
                ->constrained('communities')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->enum('role', ['owner', 'member'])->default('member');
            $table->timestamp('joined_at')->useCurrent();
            $table->timestamps();

            $table->unique(['community_id', 'user_id'], 'cm_community_user_unique');
        });

        Schema::create('community_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('community_id')
                ->nullable()
                ->constrained('communities')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->string('topic', 80);
            $table->string('title', 160);
            $table->text('content');
            $table->string('reference_url', 255)->nullable();
            $table->boolean('is_pinned')->default(false);
            $table->timestamps();

            $table->index(['community_id', 'is_pinned', 'created_at']);
            $table->index('topic');
        });

        Schema::create('community_post_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')
                ->constrained('community_posts')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->text('content');
            $table->timestamps();
        });

        Schema::create('community_post_likes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')
                ->constrained('community_posts')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['post_id', 'user_id'], 'cpl_post_user_unique');
        });

        Schema::create('community_post_bookmarks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')
                ->constrained('community_posts')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['post_id', 'user_id'], 'cpb_post_user_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('community_post_bookmarks');
        Schema::dropIfExists('community_post_likes');
        Schema::dropIfExists('community_post_comments');
        Schema::dropIfExists('community_posts');
        Schema::dropIfExists('community_members');
        Schema::dropIfExists('communities');
    }
};
