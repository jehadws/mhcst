<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Shared / combined lectures: allow one schedule row to serve multiple cohorts
        // (e.g., ENG111, ARB101, STA109, MTH103 in Room 15/19).
        Schema::create('cms_schedule_level', function (Blueprint $table) {
            $table->id();
            $table->foreignId('schedule_id')->constrained('cms_schedules')->cascadeOnDelete();
            $table->foreignId('level_id')->constrained('cms_levels')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['schedule_id', 'level_id'], 'cms_schedule_level_unique');
        });

        // Final exam schedule per cohort / term.
        Schema::create('cms_exams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->foreignId('program_id')->nullable()->constrained('cms_programs')->nullOnDelete();
            $table->foreignId('level_id')->nullable()->constrained('cms_levels')->nullOnDelete();
            $table->foreignId('subject_id')->constrained('cms_subjects')->cascadeOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained('cms_teachers')->nullOnDelete();
            $table->foreignId('facility_id')->nullable()->constrained('cms_facilities')->nullOnDelete();
            $table->string('academic_year', 20);
            $table->string('semester', 20);
            $table->date('exam_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->string('room', 80)->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['academic_year', 'semester', 'exam_date'], 'cms_exams_term_date_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_exams');
        Schema::dropIfExists('cms_schedule_level');
    }
};
