<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsGradeScale;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTerm;
use App\Models\User;
use App\Services\CmsSubjectRegistrationService;
use App\Services\StudentPortalDataService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

test('subject registration enforces prerequisites and program max credits per term', function () {
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    CmsTerm::create([
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'is_active' => true,
        'subject_registration_open' => true,
    ]);

    $dept = CmsDepartment::create(['name' => 'Oil & Gas']);
    $prog = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'oil-rules-test',
        'name' => 'Oil & Gas',
        'degree_title' => 'B.Tech.',
        'duration_years' => 4,
        'max_credits_per_term' => 6,
    ]);
    $lvl = CmsLevel::create(['department_id' => $dept->id, 'program_id' => $prog->id, 'semester_number' => 1, 'section' => 'A', 'capacity' => 25]);

    $user = User::factory()->create(['is_active' => true]);
    $user->assignRole(UserRole::Student->value);
    $student = CmsStudent::create([
        'user_id' => $user->id,
        'student_no' => 'PET-RULE-1',
        'name' => 'Pet Student',
        'level_id' => $lvl->id,
        'program_id' => $prog->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $base = CmsSubject::create(['department_id' => $dept->id, 'code' => 'PET101', 'name' => 'Base', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $advanced = CmsSubject::create(['department_id' => $dept->id, 'code' => 'PET102', 'name' => 'Advanced', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $extra = CmsSubject::create(['department_id' => $dept->id, 'code' => 'PET103', 'name' => 'Extra', 'credits' => 4, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);

    DB::table('cms_program_subject')->insert([
        ['program_id' => $prog->id, 'subject_id' => $base->id, 'type' => 'required', 'study_year' => 1, 'semester_number' => 1, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $advanced->id, 'type' => 'required', 'study_year' => 1, 'semester_number' => 1, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $prog->id, 'subject_id' => $extra->id, 'type' => 'required', 'study_year' => 1, 'semester_number' => 1, 'created_at' => now(), 'updated_at' => now()],
    ]);

    // PET102 requires PET101
    $advanced->prerequisites()->attach($base->id);

    $service = app(CmsSubjectRegistrationService::class);

    // Without completing PET101, PET102 is blocked
    $problems = $service->evaluate($student, [$advanced->id]);
    expect(implode(' ', $problems))->toContain('PET101');

    // Completing PET101 unlocks PET102
    CmsEnrollment::create([
        'student_id' => $student->id,
        'subject_id' => $base->id,
        'academic_year' => '2025-2026',
        'semester' => 'first',
        'status' => 'completed',
        'source' => 'admin',
    ]);
    expect($service->evaluate($student, [$advanced->id]))->toBe([]);

    // Picking PET102 (3) + PET103 (4) = 7 > max_credits_per_term (6) is blocked
    $loadProblems = $service->evaluate($student, [$advanced->id, $extra->id]);
    expect(implode(' ', $loadProblems))->toContain('exceed the program limit (6)');
});

test('student portal calculates credit-weighted average and 4.0 GPA points', function () {
    $dept = CmsDepartment::create(['name' => 'Weighted Dept']);
    CmsGradeScale::create(['department_id' => $dept->id, 'letter' => 'A', 'min_score' => 90, 'max_score' => 100, 'gpa_points' => 4.0, 'is_passing' => true, 'sort_order' => 1]);
    CmsGradeScale::create(['department_id' => $dept->id, 'letter' => 'C', 'min_score' => 70, 'max_score' => 89.99, 'gpa_points' => 2.0, 'is_passing' => true, 'sort_order' => 2]);

    $prog = CmsProgram::create(['department_id' => $dept->id, 'slug' => 'w-prog', 'name' => 'W', 'degree_title' => 'B.Sc.']);
    $lvl = CmsLevel::create(['department_id' => $dept->id, 'program_id' => $prog->id, 'semester_number' => 1, 'section' => 'A', 'capacity' => 25]);
    $stu = CmsStudent::create(['student_no' => 'W-1', 'name' => 'W Student', 'level_id' => $lvl->id, 'program_id' => $prog->id, 'enrollment_date' => '2026-09-15', 'status' => 'active']);

    $sub4 = CmsSubject::create(['department_id' => $dept->id, 'code' => 'W4', 'name' => 'Four Credits', 'credits' => 4, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $sub2 = CmsSubject::create(['department_id' => $dept->id, 'code' => 'W2', 'name' => 'Two Credits', 'credits' => 2, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);

    $enr4 = CmsEnrollment::create(['student_id' => $stu->id, 'subject_id' => $sub4->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'completed', 'source' => 'admin']);
    CmsGrade::create(['enrollment_id' => $enr4->id, 'midterm' => 90, 'final' => 90, 'assignments' => 90, 'projects' => 90, 'participation' => 90]);

    $enr2 = CmsEnrollment::create(['student_id' => $stu->id, 'subject_id' => $sub2->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'completed', 'source' => 'admin']);
    CmsGrade::create(['enrollment_id' => $enr2->id, 'midterm' => 75, 'final' => 75, 'assignments' => 75, 'projects' => 75, 'participation' => 75]);

    $enrollments = CmsEnrollment::with(['subject', 'grade'])->where('student_id', $stu->id)->get();
    $portal = app(StudentPortalDataService::class);

    // Weighted %: (90*4 + 75*2) / 6 = 510 / 6 = 85.00 (unweighted would have been 82.50!)
    expect($portal->averageFromEnrollments($enrollments))->toBe(85.0);

    // Weighted 4.0 GPA: (4.0*4 + 2.0*2) / 6 = 20 / 6 = 3.33
    expect($portal->gpaPointsFromEnrollments($enrollments, $dept->id))->toBe(3.33);
});
