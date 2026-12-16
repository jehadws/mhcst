<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
 * PART 1 — Academic structure.
 *
 *   cms_departments (قسم)  1 ── * cms_programs (شعبة / درجة)
 *   cms_programs *── * cms_subjects   via cms_program_subject (study plan)
 *   Capacity (25 per practical group) stays on cms_levels.capacity — the existing
 *   CmsEnrollmentCapacityService / CmsAdmissionService already lock and count on it.
 *
 * Existing data is preserved: every current department gets one "legacy-N"
 * program, and levels / applications / students / subjects are re-pointed to it.
 * Merge or rename these in the admin UI (or via CollegeBrochureSeeder).
 */
return new class extends Migration
{
    public function up(): void
    {
        // ---------- departments: brochure identity (vision, mission, contact) ----------
        Schema::table('cms_departments', function (Blueprint $table) {
            $table->string('name_en')->nullable();
            $table->string('slug')->nullable()->unique();
            $table->text('vision')->nullable();
            $table->text('mission')->nullable();
            $table->json('objectives')->nullable();          // strategic objectives (list of strings)
            $table->string('address')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
        });

        // ---------- programs (الشعب): one degree each ----------
        Schema::create('cms_programs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('cms_departments')->cascadeOnDelete();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('name_en')->nullable();
            $table->string('degree_title');                  // بكالوريوس في تقنية المعلومات
            $table->string('degree_title_en')->nullable();   // B.Sc. in Information Technology
            $table->text('description')->nullable();
            $table->string('image')->nullable();
            $table->unsignedTinyInteger('duration_years')->default(4);
            $table->unsignedTinyInteger('semesters_count')->default(8);
            $table->unsignedSmallInteger('total_units')->nullable();            // 144 / 151 / 143
            $table->unsignedTinyInteger('field_training_units')->nullable();    // 5
            $table->unsignedTinyInteger('graduation_project_units')->nullable(); // 6
            $table->unsignedSmallInteger('project_min_units')->nullable();      // 100 units passed first
            $table->unsignedTinyInteger('min_credits_per_term')->nullable();    // overrides config (12)
            $table->unsignedTinyInteger('max_credits_per_term')->nullable();    // overrides config (18)
            $table->string('instruction_languages', 20)->default('ar,en');
            $table->json('careers')->nullable();             // آفاق العمل (list of strings)
            $table->enum('accreditation_status', ['none', 'pending', 'accredited'])->default('none');
            $table->date('accredited_at')->nullable();
            $table->string('accreditation_ref')->nullable();
            $table->boolean('accepts_applications')->default(true);
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->softDeletes();
        });

        // ---------- subjects: shared across programs, hours + language ----------
        Schema::table('cms_subjects', function (Blueprint $table) {
            $table->dropForeign(['department_id']);
        });
        Schema::table('cms_subjects', function (Blueprint $table) {
            $table->foreignId('department_id')->nullable()->change();   // NULL = college-wide (general) subject
        });
        Schema::table('cms_subjects', function (Blueprint $table) {
            $table->foreign('department_id')->references('id')->on('cms_departments')->nullOnDelete();
            $table->string('name_en')->nullable();
            $table->unsignedTinyInteger('theory_hours')->default(0);     // 1 unit = 1 theory hr or 2 practical hrs
            $table->unsignedTinyInteger('practical_hours')->default(0);
            $table->enum('instruction_language', ['ar', 'en', 'both'])->default('both');
            $table->boolean('is_active')->default(true);
        });

        // ---------- study plan ----------
        Schema::create('cms_program_subject', function (Blueprint $table) {
            $table->id();
            $table->foreignId('program_id')->constrained('cms_programs')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('cms_subjects')->cascadeOnDelete();
            $table->enum('type', ['required', 'elective'])->default('required');
            $table->enum('category', [
                'humanities',          // المواد الإنسانية
                'general_science',     // علوم عامة
                'general_tech',        // علوم تقنية عامة
                'foundation',          // الداعمة والتأسيسية
                'specialized',         // التخصصية
                'field_training',      // التدريب الميداني
                'graduation_project',  // مشروع التخرج
            ])->nullable();
            $table->unsignedTinyInteger('study_year')->nullable();                    // 1..4 (semester = cms_subjects.semester)
            $table->timestamps();

            $table->unique(['program_id', 'subject_id'], 'cms_program_subject_unique');
            $table->index(['program_id', 'study_year'], 'cms_program_subject_year_idx');
        });

        // ---------- facilities: labs, training ground, library, cloud environment ----------
        Schema::create('cms_facilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->nullable()->constrained('cms_departments')->nullOnDelete();
            $table->enum('type', ['lab', 'classroom', 'training_ground', 'library', 'cloud_environment', 'other']);
            $table->string('name');
            $table->string('code', 30)->nullable()->unique();
            $table->unsignedSmallInteger('capacity')->nullable();      // 25 PCs
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // ---------- teachers ----------
        Schema::table('cms_teachers', function (Blueprint $table) {
            $table->foreignId('department_id')->nullable()->constrained('cms_departments')->nullOnDelete();
            $table->string('academic_rank')->nullable();                 // أ.د / د / أ
        });

        // ---------- levels, applications, students: point at programs ----------
        Schema::table('cms_levels', function (Blueprint $table) {
            $table->foreignId('program_id')->nullable()->constrained('cms_programs')->nullOnDelete();
        });

        Schema::table('cms_applications', function (Blueprint $table) {
            $table->foreignId('program_id')->nullable()->constrained('cms_programs')->nullOnDelete();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();   // intake term
            $table->enum('applicant_type', ['new', 'transfer'])->default('new');
            $table->boolean('is_international')->default(false);
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
        });

        Schema::table('cms_students', function (Blueprint $table) {
            $table->foreignId('program_id')->nullable()->constrained('cms_programs')->nullOnDelete();
            $table->foreignId('admission_term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->foreignId('advisor_id')->nullable()->constrained('cms_teachers')->nullOnDelete(); // المرشد الأكاديمي
            $table->enum('admission_type', ['new', 'transfer'])->default('new');
            $table->boolean('is_international')->default(false);
            $table->string('nationality', 60)->nullable();
            $table->string('national_id', 30)->nullable()->unique();     // الرقم الوطني
            $table->string('passport_no', 30)->nullable()->index();
            $table->enum('previous_qualification', ['secondary_science', 'technical_diploma', 'other'])->nullable();
            $table->string('previous_institution')->nullable();
            $table->unsignedSmallInteger('qualification_year')->nullable();
            $table->date('graduated_at')->nullable();
            $table->foreignId('graduation_term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->decimal('graduation_gpa', 4, 2)->nullable();         // snapshot at graduation
        });

        // ---------- enrollments: who approved (status pending -> active already exists) ----------
        Schema::table('cms_enrollments', function (Blueprint $table) {
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
        });

        // ---------- schedules: link timetable rows to rooms ----------
        Schema::table('cms_schedules', function (Blueprint $table) {
            $table->foreignId('facility_id')->nullable()->constrained('cms_facilities')->nullOnDelete();
        });

        $this->backfillLegacyPrograms();

        // The existing UNIQUE(department_id, year, section) would forbid IT, Cyber and AI from each
        // having "Year 1 / A" inside one department. Keep a plain index for the FK, then swap the unique.
        Schema::table('cms_levels', function (Blueprint $table) {
            $table->index('department_id', 'cms_levels_department_id_idx');
        });
        Schema::table('cms_levels', function (Blueprint $table) {
            $table->dropUnique('cms_levels_dept_year_section_unique');
            $table->unique(['program_id', 'year', 'section'], 'cms_levels_program_year_section_unique');
        });
    }

    /** One "legacy" program per existing department so no row is orphaned. */
    private function backfillLegacyPrograms(): void
    {
        foreach (DB::table('cms_departments')->get() as $dept) {
            $programId = DB::table('cms_programs')->insertGetId([
                'department_id' => $dept->id,
                'slug' => 'legacy-'.$dept->id,
                'name' => $dept->name,
                'degree_title' => $dept->name,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('cms_levels')->where('department_id', $dept->id)->update(['program_id' => $programId]);
            DB::table('cms_applications')->where('department_id', $dept->id)->update(['program_id' => $programId]);

            $rows = DB::table('cms_subjects')->where('department_id', $dept->id)->pluck('id')
                ->map(fn ($subjectId) => [
                    'program_id' => $programId,
                    'subject_id' => $subjectId,
                    'type' => 'required',
                    'created_at' => now(),
                    'updated_at' => now(),
                ])->all();
            if ($rows !== []) {
                DB::table('cms_program_subject')->insert($rows);
            }
        }

        foreach (DB::table('cms_levels')->whereNotNull('program_id')->get() as $level) {
            DB::table('cms_students')->where('level_id', $level->id)->update(['program_id' => $level->program_id]);
        }
    }

    public function down(): void
    {
        // Restoring the old unique fails if programs of one department already reuse year/section labels.
        Schema::table('cms_levels', function (Blueprint $table) {
            $table->dropUnique('cms_levels_program_year_section_unique');
            $table->unique(['department_id', 'year', 'section'], 'cms_levels_dept_year_section_unique');
        });
        Schema::table('cms_levels', function (Blueprint $table) {
            $table->dropIndex('cms_levels_department_id_idx');
        });

        Schema::table('cms_schedules', function (Blueprint $table) {
            $table->dropConstrainedForeignId('facility_id');
        });

        Schema::table('cms_enrollments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn('approved_at');
        });

        Schema::table('cms_students', function (Blueprint $table) {
            $table->dropUnique(['national_id']);
            $table->dropIndex(['passport_no']);
        });

        Schema::table('cms_students', function (Blueprint $table) {
            $table->dropConstrainedForeignId('program_id');
            $table->dropConstrainedForeignId('admission_term_id');
            $table->dropConstrainedForeignId('advisor_id');
            $table->dropConstrainedForeignId('graduation_term_id');
            $table->dropColumn([
                'admission_type', 'is_international', 'nationality', 'national_id', 'passport_no',
                'previous_qualification', 'previous_institution', 'qualification_year',
                'graduated_at', 'graduation_gpa',
            ]);
        });

        Schema::table('cms_applications', function (Blueprint $table) {
            $table->dropConstrainedForeignId('program_id');
            $table->dropConstrainedForeignId('term_id');
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropColumn(['applicant_type', 'is_international', 'reviewed_at']);
        });

        Schema::table('cms_levels', function (Blueprint $table) {
            $table->dropConstrainedForeignId('program_id');
        });

        Schema::table('cms_teachers', function (Blueprint $table) {
            $table->dropConstrainedForeignId('department_id');
            $table->dropColumn('academic_rank');
        });

        Schema::dropIfExists('cms_facilities');
        Schema::dropIfExists('cms_program_subject');

        Schema::table('cms_subjects', function (Blueprint $table) {
            $table->dropColumn(['name_en', 'theory_hours', 'practical_hours', 'instruction_language', 'is_active']);
        });
        // cms_subjects.department_id stays nullable on rollback (restoring NOT NULL could fail on shared subjects).

        Schema::dropIfExists('cms_programs');

        Schema::table('cms_departments', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn([
                'name_en', 'slug', 'vision', 'mission', 'objectives', 'address',
                'email', 'phone', 'sort_order', 'is_active',
            ]);
        });
    }
};
