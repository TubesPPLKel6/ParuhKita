<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('education_materials', function (Blueprint $table) {
            $table->json('modules')->nullable()->after('content');
            $table->json('quiz_questions')->nullable()->after('modules');
            $table->json('practice_task')->nullable()->after('quiz_questions');
            $table->unsignedTinyInteger('passing_score')->default(70)->after('practice_task');
        });

        Schema::table('student_material_progress', function (Blueprint $table) {
            $table->unsignedTinyInteger('quiz_score')->nullable()->after('personal_note');
            $table->unsignedSmallInteger('quiz_attempts')->default(0)->after('quiz_score');
            $table->boolean('quiz_passed')->default(false)->after('quiz_attempts');
            $table->json('quiz_answers')->nullable()->after('quiz_passed');
            $table->boolean('practice_completed')->default(false)->after('quiz_answers');
            $table->text('practice_submission')->nullable()->after('practice_completed');
        });
    }

    public function down(): void
    {
        Schema::table('student_material_progress', function (Blueprint $table) {
            $table->dropColumn([
                'quiz_score',
                'quiz_attempts',
                'quiz_passed',
                'quiz_answers',
                'practice_completed',
                'practice_submission',
            ]);
        });

        Schema::table('education_materials', function (Blueprint $table) {
            $table->dropColumn([
                'modules',
                'quiz_questions',
                'practice_task',
                'passing_score',
            ]);
        });
    }
};
