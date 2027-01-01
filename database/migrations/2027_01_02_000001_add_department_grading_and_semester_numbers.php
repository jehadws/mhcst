<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Per-department assessment weights (NULL = college-wide default).
        Schema::table('cms_assessment_components', function (Blueprint $table) {
            $table->dropUnique(['code']);
            $table->foreignId('department_id')->nullable()->after('id')->constrained('cms_departments')->nullOnDelete();
            $table->unique(['department_id', 'code'], 'cms_assessment_dept_code_unique');
        });

        // 2. Per-department grade & passing scale (NULL = college-wide default).
        Schema::table('cms_grade_scales', function (Blueprint $table) {
            $table->dropUnique(['letter']);
            $table->foreignId('department_id')->nullable()->after('id')->constrained('cms_departments')->nullOnDelete();
            $table->unique(['department_id', 'letter'], 'cms_grade_scales_dept_letter_unique');
        });

        // 3. Real semester-numbered cohorts (1..8) on cms_levels, keeping `year`
        //    derived (ceil(semester_number / 2)) for backward compatibility.
        Schema::table('cms_levels', function (Blueprint $table) {
            $table->unsignedTinyInteger('semester_number')->nullable()->after('year');
            $table->index(['program_id', 'year', 'section'], 'cms_levels_program_year_idx');
        });

        // Backfill existing cohorts deterministically (Year 1 -> Sem 1, Year 2 -> Sem 3, ...).
        DB::table('cms_levels')
            ->whereNull('semester_number')
            ->orderBy('id')
            ->chunkById(100, function ($rows) {
                foreach ($rows as $row) {
                    $sem = max(1, min(8, (((int) $row->year) - 1) * 2 + 1));
                    DB::table('cms_levels')->where('id', $row->id)->update(['semester_number' => $sem]);
                }
            });

        Schema::table('cms_levels', function (Blueprint $table) {
            $table->dropUnique('cms_levels_program_year_section_unique');
            $table->unique(['program_id', 'semester_number', 'section'], 'cms_levels_program_semester_section_unique');
        });

        // 4. Real plan semester (1..8) on cms_program_subject.
        Schema::table('cms_program_subject', function (Blueprint $table) {
            $table->unsignedTinyInteger('semester_number')->nullable()->after('study_year');
            $table->index(['program_id', 'semester_number'], 'cms_program_subject_semester_idx');
        });
    }

    public function down(): void
    {
        Schema::table('cms_program_subject', function (Blueprint $table) {
            $table->dropIndex('cms_program_subject_semester_idx');
            $table->dropColumn('semester_number');
        });

        Schema::table('cms_levels', function (Blueprint $table) {
            $table->dropUnique('cms_levels_program_semester_section_unique');
            $table->dropIndex('cms_levels_program_year_idx');
            $table->unique(['program_id', 'year', 'section'], 'cms_levels_program_year_section_unique');
            $table->dropColumn('semester_number');
        });

        Schema::table('cms_grade_scales', function (Blueprint $table) {
            $table->dropUnique('cms_grade_scales_dept_letter_unique');
            $table->dropConstrainedForeignId('department_id');
            $table->unique('letter');
        });

        Schema::table('cms_assessment_components', function (Blueprint $table) {
            $table->dropUnique('cms_assessment_dept_code_unique');
            $table->dropConstrainedForeignId('department_id');
            $table->unique('code');
        });
    }
};
