<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTerm;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

test('student portal pages agree on profile, department_en, average, and isolate students from each other', function () {
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    CmsTerm::create([
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'is_active' => true,
    ]);

    $department = CmsDepartment::create([
        'name' => 'قسم تقنيات الحاسوب',
        'name_en' => 'Computer Technologies',
    ]);

    $program = CmsProgram::create([
        'department_id' => $department->id,
        'slug' => 'it-portal-check',
        'name' => 'تقنية المعلومات',
        'name_en' => 'Information Technology',
        'degree_title' => 'بكالوريوس',
        'degree_title_en' => 'B.Sc. in IT',
        'duration_years' => 4,
        'total_units' => 6,
    ]);

    $level = CmsLevel::create([
        'department_id' => $department->id,
        'program_id' => $program->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 25,
    ]);

    $userA = User::factory()->create(['is_active' => true]);
    $userA->assignRole(UserRole::Student->value);
    $studentA = CmsStudent::create([
        'user_id' => $userA->id,
        'student_no' => '20261001',
        'name' => 'Student Alpha',
        'email' => 'alpha@test.local',
        'level_id' => $level->id,
        'program_id' => $program->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $userB = User::factory()->create(['is_active' => true]);
    $userB->assignRole(UserRole::Student->value);
    $studentB = CmsStudent::create([
        'user_id' => $userB->id,
        'student_no' => '20261002',
        'name' => 'Student Beta',
        'email' => 'beta@test.local',
        'level_id' => $level->id,
        'program_id' => $program->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $sub1 = CmsSubject::create([
        'department_id' => $department->id,
        'code' => 'CS101',
        'name' => 'مقدمة برمجة',
        'name_en' => 'Intro to Programming',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);
    $sub2 = CmsSubject::create([
        'department_id' => $department->id,
        'code' => 'CS102',
        'name' => 'قواعد بيانات',
        'name_en' => 'Databases',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);

    DB::table('cms_program_subject')->insert([
        ['program_id' => $program->id, 'subject_id' => $sub1->id, 'type' => 'required', 'study_year' => 1, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $program->id, 'subject_id' => $sub2->id, 'type' => 'required', 'study_year' => 1, 'created_at' => now(), 'updated_at' => now()],
    ]);

    // Student A: 1 completed (90) + 1 active (70) => shared average = 80.0
    $enrA1 = CmsEnrollment::create([
        'student_id' => $studentA->id,
        'subject_id' => $sub1->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'completed',
        'source' => 'admin',
    ]);
    CmsGrade::create(['enrollment_id' => $enrA1->id, 'midterm' => 90, 'final' => 90, 'assignments' => 90, 'projects' => 90, 'participation' => 90]);

    $enrA2 = CmsEnrollment::create([
        'student_id' => $studentA->id,
        'subject_id' => $sub2->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
        'source' => 'admin',
    ]);
    CmsGrade::create(['enrollment_id' => $enrA2->id, 'midterm' => 70, 'final' => 70, 'assignments' => 70, 'projects' => 70, 'participation' => 70]);

    // Student B: completed score 50 — must never leak into Student A's pages
    $enrB1 = CmsEnrollment::create([
        'student_id' => $studentB->id,
        'subject_id' => $sub1->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'completed',
        'source' => 'admin',
    ]);
    CmsGrade::create(['enrollment_id' => $enrB1->id, 'midterm' => 50, 'final' => 50, 'assignments' => 50, 'projects' => 50, 'participation' => 50]);

    // Active-term vs old-term schedule
    CmsSchedule::create([
        'subject_id' => $sub1->id,
        'level_id' => $level->id,
        'day' => 'saturday',
        'start_time' => '09:00',
        'end_time' => '10:30',
        'room' => 'Current Room',
        'type' => 'lecture',
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ]);
    CmsSchedule::create([
        'subject_id' => $sub2->id,
        'level_id' => $level->id,
        'day' => 'sunday',
        'start_time' => '11:00',
        'end_time' => '12:30',
        'room' => 'Old Term Room',
        'type' => 'lecture',
        'academic_year' => '2024-2025',
        'semester' => 'second',
    ]);

    // Dashboard: shared student profile + average 80 (both completed & active)
    $this->actingAs($userA)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('studentProfile.student_no', '20261001')
            ->where('studentProfile.department_en', 'Computer Technologies')
            ->where('stats.gpa', 80)
        );

    // My Grades: same profile + same average 80 + name_en
    $this->actingAs($userA)->get('/dashboard/my-grades')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('student.department_en', 'Computer Technologies')
            ->where('gpa', 80)
            ->has('grades', 2)
            ->where('grades.0.subject.name_en', 'Intro to Programming')
        );

    // My Progress: same overall average 80 + completed-only 90
    $this->actingAs($userA)->get('/dashboard/my-progress')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('student.department_en', 'Computer Technologies')
            ->where('summary.gpa', 80)
            ->where('summary.completed_gpa', 90)
            ->where('summary.completed_units', 3)
            ->where('summary.in_progress_units', 3)
        );

    // My Courses: same profile + name_en
    $this->actingAs($userA)->get('/dashboard/my-courses')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('student.department_en', 'Computer Technologies')
            ->has('enrollments', 2)
        );

    // My Schedule: active term only (excludes 2024-2025 second semester)
    $this->actingAs($userA)->get('/dashboard/my-schedule')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('student.department_en', 'Computer Technologies')
            ->has('sessions', 1)
            ->where('sessions.0.room', 'Current Room')
        );

    // My Transcript: same student, average 80.00, no Student B data
    $this->actingAs($userA)->get('/dashboard/my-transcript')
        ->assertOk()
        ->assertSee('20261001', false)
        ->assertSee('80.00', false)
        ->assertDontSee('20261002', false);

    // My ID Card: renders Student A only
    $this->actingAs($userA)->get('/dashboard/my-id-card')
        ->assertOk()
        ->assertSee('20261001', false)
        ->assertDontSee('20261002', false);

    // Student B appeal against Student A's enrollment is forbidden (404)
    $this->actingAs($userB)->post('/dashboard/grade-appeals', [
        'enrollment_id' => $enrA1->id,
        'kind' => 'grade_review',
        'submitted_via' => 'registrar',
        'reason' => 'Attempting to appeal another student grade',
    ])->assertNotFound();

    // Audit command passes with zero mismatches
    $this->artisan('cms:audit-data')->assertSuccessful();
});

test('self-registration hides other-year and inactive subjects and rejects direct posts while allowing same-year retakes', function () {
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    CmsTerm::create([
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'is_active' => true,
        'subject_registration_open' => true,
    ]);

    $dept = CmsDepartment::create(['name' => 'CT Dept', 'name_en' => 'Computer Technologies']);
    $prog = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'it-self-reg-year',
        'name' => 'IT',
        'degree_title' => 'B.Sc.',
        'duration_years' => 4,
    ]);
    $year2 = CmsLevel::create(['department_id' => $dept->id, 'program_id' => $prog->id, 'year' => 2, 'section' => 'A', 'capacity' => 25]);

    $user = User::factory()->create(['is_active' => true]);
    $user->assignRole(UserRole::Student->value);
    $student = CmsStudent::create([
        'user_id' => $user->id,
        'student_no' => '20262002',
        'name' => 'Year 2 Student',
        'email' => 'y2@test.local',
        'level_id' => $year2->id,
        'program_id' => $prog->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $y1 = CmsSubject::create(['department_id' => $dept->id, 'code' => 'CT101', 'name' => 'Year 1 Course', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $y2Open = CmsSubject::create(['department_id' => $dept->id, 'code' => 'IT202', 'name' => 'Year 2 Open', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $y2Current = CmsSubject::create(['department_id' => $dept->id, 'code' => 'IT201', 'name' => 'Year 2 Current', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $y2PrevCompleted = CmsSubject::create(['department_id' => $dept->id, 'code' => 'IT203', 'name' => 'Year 2 Prev Completed', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $y2Inactive = CmsSubject::create(['department_id' => $dept->id, 'code' => 'IT299', 'name' => 'Year 2 Inactive', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => false]);
    $y3 = CmsSubject::create(['department_id' => $dept->id, 'code' => 'IT301', 'name' => 'Year 3 Course', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);

    DB::table('cms_program_subject')->insert([
        ['program_id' => $prog->id, 'subject_id' => $y1->id, 'type' => 'required', 'study_year' => 1, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $y2Open->id, 'type' => 'required', 'study_year' => 2, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $y2Current->id, 'type' => 'required', 'study_year' => 2, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $y2PrevCompleted->id, 'type' => 'required', 'study_year' => 2, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $y2Inactive->id, 'type' => 'required', 'study_year' => 2, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $y3->id, 'type' => 'required', 'study_year' => 3, 'created_at' => now(), 'updated_at' => now()],
    ]);

    // Already enrolled this term (blocked)
    CmsEnrollment::create([
        'student_id' => $student->id,
        'subject_id' => $y2Current->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
        'source' => 'admin',
    ]);

    // Completed in a previous term (same-year retake still allowed)
    CmsEnrollment::create([
        'student_id' => $student->id,
        'subject_id' => $y2PrevCompleted->id,
        'academic_year' => '2025-2026',
        'semester' => 'first',
        'status' => 'completed',
        'source' => 'admin',
    ]);

    $this->actingAs($user)->get(route('dashboard.subject-registration.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('subjects', 2)
            ->where('subjects.0.code', 'IT202')
            ->where('subjects.1.code', 'IT203')
        );

    $this->actingAs($user)->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$y1->id]])
        ->assertSessionHasErrors('subject_ids');

    $this->actingAs($user)->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$y3->id]])
        ->assertSessionHasErrors('subject_ids');

    $this->actingAs($user)->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$y2Current->id]])
        ->assertSessionHasErrors('subject_ids');

    $this->actingAs($user)->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$y2Inactive->id]])
        ->assertSessionHasErrors('subject_ids');

    $this->actingAs($user)->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$y2Open->id]])
        ->assertSessionHasNoErrors();
});
