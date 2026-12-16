<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * PART 3 — Running the college day to day.
 *
 * NOTE: no fees, payments or refunds anywhere — finance stays outside the
 * system by design. The brochure's fee table belongs in cms_pages content.
 * Withdrawal and enrollment suspension are modeled as ACADEMIC events
 * (cms_student_status_changes), not financial ones.
 */
return new class extends Migration
{
    public function up(): void
    {
        // ---------- term calendar ----------
        Schema::table('cms_terms', function (Blueprint $table) {
            $table->date('classes_start_at')->nullable();
            $table->date('classes_end_at')->nullable();
            $table->date('midterm_starts_at')->nullable();
            $table->date('final_exams_start_at')->nullable();
            $table->date('grades_due_at')->nullable();
        });

        // ---------- assessment: 30% midterm / 20% coursework+labs / 50% final ----------
        Schema::create('cms_assessment_components', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();          // midterm | coursework | final
            $table->string('name');
            $table->unsignedTinyInteger('weight_percent');
            $table->decimal('max_score', 5, 2)->default(100);
            $table->unsignedTinyInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // letter grade -> score range -> GPA points (college fills in its official scale)
        Schema::create('cms_grade_scales', function (Blueprint $table) {
            $table->id();
            $table->string('letter', 5)->unique();
            $table->decimal('min_score', 5, 2);
            $table->decimal('max_score', 5, 2);
            $table->decimal('gpa_points', 3, 2);
            $table->boolean('is_passing')->default(true);
            $table->unsignedTinyInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // ---------- student status history (suspension of enrollment, withdrawal, return, graduation) ----------
        Schema::create('cms_student_status_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->string('from_status', 20);
            $table->string('to_status', 20);
            $table->text('reason')->nullable();
            $table->date('effective_date');
            $table->string('supporting_document')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['student_id', 'effective_date'], 'cms_status_changes_student_idx');
        });

        // ---------- grade review requests and grievances (التظلم) ----------
        Schema::create('cms_grade_appeals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->foreignId('enrollment_id')->nullable()->constrained('cms_enrollments')->nullOnDelete();
            $table->enum('kind', ['grade_review', 'grievance'])->default('grade_review');
            $table->enum('submitted_via', ['registrar', 'department'])->default('registrar');
            $table->text('reason');
            $table->enum('status', ['submitted', 'under_review', 'accepted', 'rejected'])->default('submitted');
            $table->text('resolution')->nullable();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at'], 'cms_grade_appeals_status_idx');
        });

        // ---------- code of conduct / academic integrity ----------
        Schema::create('cms_conduct_cases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->enum('type', ['academic_integrity', 'behavior', 'attendance', 'other']);
            $table->text('description');
            $table->date('incident_date')->nullable();
            $table->enum('status', ['open', 'decided', 'dismissed'])->default('open');
            $table->text('decision')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();
        });

        // ---------- student support: excellence / remedial programs, accommodations, health ----------
        Schema::create('cms_student_support_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->enum('type', ['excellence_program', 'remedial_program', 'accommodation', 'health_service', 'counseling']);
            $table->text('notes')->nullable();                 // sensitive: restrict by permission
            $table->date('opened_at');
            $table->date('closed_at')->nullable();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // ---------- advising office hours ----------
        Schema::create('cms_office_hours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained('cms_teachers')->cascadeOnDelete();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->enum('day', ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday']);
            $table->time('start_time');
            $table->time('end_time');
            $table->string('location', 100)->nullable();
            $table->timestamps();
        });

        // ---------- scientific activities and programming competitions ----------
        Schema::create('cms_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->nullable()->constrained('cms_departments')->nullOnDelete();
            $table->string('title');
            $table->enum('type', ['competition', 'workshop', 'seminar', 'trip', 'other'])->default('other');
            $table->text('description')->nullable();
            $table->string('location')->nullable();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at')->nullable();
            $table->boolean('is_public')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['starts_at', 'is_public'], 'cms_activities_calendar_idx');
        });

        Schema::create('cms_activity_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('activity_id')->constrained('cms_activities')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->string('result')->nullable();              // rank / award
            $table->timestamps();

            $table->unique(['activity_id', 'student_id'], 'cms_activity_participants_unique');
        });

        // ---------- partners: training providers, employers (e.g. International Safety Company) ----------
        Schema::create('cms_partners', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('name_en')->nullable();
            $table->enum('type', ['training_provider', 'employer', 'industry', 'government', 'academic'])->default('training_provider');
            $table->text('description')->nullable();
            $table->string('contact_name')->nullable();
            $table->string('contact_phone', 30)->nullable();
            $table->string('contact_email')->nullable();
            $table->date('agreement_signed_at')->nullable();
            $table->date('agreement_expires_at')->nullable();
            $table->string('agreement_file')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('cms_department_partner', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('cms_departments')->cascadeOnDelete();
            $table->foreignId('partner_id')->constrained('cms_partners')->cascadeOnDelete();
            $table->text('scope')->nullable();                 // e.g. practical side of fire-fighting training
            $table->timestamps();

            $table->unique(['department_id', 'partner_id'], 'cms_department_partner_unique');
        });

        // ---------- field training (5 units) — details hang off the enrollment in that subject ----------
        Schema::create('cms_field_trainings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->unique()->constrained('cms_enrollments')->cascadeOnDelete();
            $table->foreignId('partner_id')->nullable()->constrained('cms_partners')->nullOnDelete();
            $table->foreignId('academic_supervisor_id')->nullable()->constrained('cms_teachers')->nullOnDelete();
            $table->string('site_supervisor')->nullable();
            $table->date('starts_on')->nullable();
            $table->date('ends_on')->nullable();
            $table->unsignedSmallInteger('hours_completed')->default(0);
            $table->enum('status', ['planned', 'active', 'completed', 'cancelled'])->default('planned');
            $table->decimal('evaluation_score', 5, 2)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // ---------- graduation project (6 units, after 100 passed units) ----------
        Schema::create('cms_graduation_projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('program_id')->constrained('cms_programs')->cascadeOnDelete();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->foreignId('supervisor_id')->nullable()->constrained('cms_teachers')->nullOnDelete();
            $table->enum('status', ['proposed', 'approved', 'in_progress', 'submitted', 'completed', 'rejected'])->default('proposed');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('defended_at')->nullable();
            $table->timestamps();
        });

        Schema::create('cms_graduation_project_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('cms_graduation_projects')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->foreignId('enrollment_id')->nullable()->constrained('cms_enrollments')->nullOnDelete();
            $table->string('role', 60)->nullable();
            $table->timestamps();

            $table->unique(['project_id', 'student_id'], 'cms_graduation_project_members_unique');
        });

        // ---------- graduate employment (direct-hire partnerships objective) ----------
        Schema::create('cms_graduate_outcomes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->foreignId('partner_id')->nullable()->constrained('cms_partners')->nullOnDelete();
            $table->string('employer_name')->nullable();
            $table->string('job_title')->nullable();
            $table->date('started_on')->nullable();
            $table->enum('source', ['department_partnership', 'self_reported', 'other'])->default('self_reported');
            $table->string('notes')->nullable();
            $table->timestamps();
        });

        // ---------- learning resources: textbooks, journals, databases (no loan tracking) ----------
        Schema::create('cms_resources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->nullable()->constrained('cms_subjects')->nullOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('cms_departments')->nullOnDelete();
            $table->enum('type', ['textbook', 'reference', 'journal', 'database', 'ebook']);
            $table->string('title');
            $table->string('author')->nullable();
            $table->string('isbn', 20)->nullable();
            $table->string('url')->nullable();
            $table->boolean('is_digital')->default(false);
            $table->boolean('is_required')->default(false);
            $table->unsignedSmallInteger('copies_available')->nullable();
            $table->timestamps();
        });

        // ---------- published brochure editions (النشرة التعريفية) ----------
        Schema::create('cms_brochures', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('cms_departments')->cascadeOnDelete();
            $table->string('academic_year', 20);               // 2026/2027
            $table->string('edition', 30)->default('1');
            $table->string('file_path')->nullable();
            $table->foreignId('approved_by_teacher_id')->nullable()->constrained('cms_teachers')->nullOnDelete(); // head signs
            $table->date('approved_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->unique(['department_id', 'academic_year', 'edition'], 'cms_brochures_unique');
        });
    }

    public function down(): void
    {
        foreach ([
            'cms_brochures', 'cms_resources', 'cms_graduate_outcomes', 'cms_graduation_project_members',
            'cms_graduation_projects', 'cms_field_trainings', 'cms_department_partner', 'cms_partners',
            'cms_activity_participants', 'cms_activities', 'cms_office_hours', 'cms_student_support_records',
            'cms_conduct_cases', 'cms_grade_appeals', 'cms_student_status_changes', 'cms_grade_scales',
            'cms_assessment_components',
        ] as $tableName) {
            Schema::dropIfExists($tableName);
        }

        Schema::table('cms_terms', function (Blueprint $table) {
            $table->dropColumn([
                'classes_start_at', 'classes_end_at', 'midterm_starts_at',
                'final_exams_start_at', 'grades_due_at',
            ]);
        });
    }
};
