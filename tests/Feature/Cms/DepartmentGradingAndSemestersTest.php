<?php

use App\Enums\UserRole;
use App\Models\CmsAssessmentComponent;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsGradeScale;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

test('grade calculator uses per-department assessment weights and grade scales with global fallback', function () {
    $ctDept = CmsDepartment::create(['name' => 'CT']);
    $admDept = CmsDepartment::create(['name' => 'Admin & Financial']);
    $oilDept = CmsDepartment::create(['name' => 'Oil & Gas']);

    // Global default: 30 / 20 / 50, pass at 65
    CmsAssessmentComponent::create(['department_id' => null, 'code' => 'midterm', 'name' => 'Midterm', 'weight_percent' => 30, 'sort_order' => 1]);
    CmsAssessmentComponent::create(['department_id' => null, 'code' => 'coursework', 'name' => 'Coursework', 'weight_percent' => 20, 'sort_order' => 2]);
    CmsAssessmentComponent::create(['department_id' => null, 'code' => 'final', 'name' => 'Final', 'weight_percent' => 50, 'sort_order' => 3]);

    CmsGradeScale::create(['department_id' => null, 'letter' => 'A', 'min_score' => 90, 'max_score' => 100, 'gpa_points' => 4.0, 'is_passing' => true, 'sort_order' => 1]);
    CmsGradeScale::create(['department_id' => null, 'letter' => 'D', 'min_score' => 65, 'max_score' => 89.99, 'gpa_points' => 1.0, 'is_passing' => true, 'sort_order' => 2]);
    CmsGradeScale::create(['department_id' => null, 'letter' => 'F', 'min_score' => 0, 'max_score' => 64.99, 'gpa_points' => 0.0, 'is_passing' => false, 'sort_order' => 3]);

    // Admin & Financial override: 30 / 10 / 60
    CmsAssessmentComponent::create(['department_id' => $admDept->id, 'code' => 'midterm', 'name' => 'Midterm', 'weight_percent' => 30, 'sort_order' => 1]);
    CmsAssessmentComponent::create(['department_id' => $admDept->id, 'code' => 'coursework', 'name' => 'Coursework', 'weight_percent' => 10, 'sort_order' => 2]);
    CmsAssessmentComponent::create(['department_id' => $admDept->id, 'code' => 'final', 'name' => 'Final', 'weight_percent' => 60, 'sort_order' => 3]);

    // Oil & Gas override: 0 / 40 / 60, pass at 50
    CmsAssessmentComponent::create(['department_id' => $oilDept->id, 'code' => 'midterm', 'name' => 'Midterm', 'weight_percent' => 0, 'sort_order' => 1]);
    CmsAssessmentComponent::create(['department_id' => $oilDept->id, 'code' => 'coursework', 'name' => 'Coursework', 'weight_percent' => 40, 'sort_order' => 2]);
    CmsAssessmentComponent::create(['department_id' => $oilDept->id, 'code' => 'final', 'name' => 'Final', 'weight_percent' => 60, 'sort_order' => 3]);

    CmsGradeScale::create(['department_id' => $oilDept->id, 'letter' => 'D', 'min_score' => 50, 'max_score' => 89.99, 'gpa_points' => 1.0, 'is_passing' => true, 'sort_order' => 1]);
    CmsGradeScale::create(['department_id' => $oilDept->id, 'letter' => 'F', 'min_score' => 0, 'max_score' => 49.99, 'gpa_points' => 0.0, 'is_passing' => false, 'sort_order' => 2]);

    $makeGrade = function (CmsDepartment $dept, string $code, float $mid, float $cw, float $fin): CmsGrade {
        $prog = CmsProgram::create(['department_id' => $dept->id, 'slug' => 'p-'.$code, 'name' => $code, 'degree_title' => 'B.Sc.', 'duration_years' => 4]);
        $lvl = CmsLevel::create(['department_id' => $dept->id, 'program_id' => $prog->id, 'semester_number' => 1, 'section' => 'A', 'capacity' => 25]);
        $stu = CmsStudent::create(['student_no' => 'S-'.$code, 'name' => $code, 'level_id' => $lvl->id, 'program_id' => $prog->id, 'enrollment_date' => '2026-09-15', 'status' => 'active']);
        $sub = CmsSubject::create(['department_id' => $dept->id, 'code' => $code, 'name' => $code, 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
        $enr = CmsEnrollment::create(['student_id' => $stu->id, 'subject_id' => $sub->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'active', 'source' => 'admin']);

        return CmsGrade::create([
            'enrollment_id' => $enr->id,
            'midterm' => $mid,
            'assignments' => $cw,
            'projects' => $cw,
            'participation' => $cw,
            'final' => $fin,
        ]);
    };

    // CT inherits global 30/20/50 -> 50*0.3 + 50*0.2 + 60*0.5 = 15+10+30 = 55 -> F (< 65)
    $ctGrade = $makeGrade($ctDept, 'CT55', 50, 50, 60);
    expect((float) $ctGrade->total)->toBe(55.0)
        ->and($ctGrade->grade_letter)->toBe('F');

    // Admin/Financial 30/10/60 -> 50*0.3 + 50*0.1 + 100*0.6 = 15+5+60 = 80 -> D (global scale 65..89.99)
    $admGrade = $makeGrade($admDept, 'ADM80', 50, 50, 100);
    expect((float) $admGrade->total)->toBe(80.0)
        ->and($admGrade->grade_letter)->toBe('D');

    // Oil & Gas 0/40/60 -> 90*0 + 50*0.4 + 60*0.6 = 20+36 = 56 -> D (Oil & Gas passes at 50!)
    $oilGrade = $makeGrade($oilDept, 'OIL56', 90, 50, 60);
    expect((float) $oilGrade->total)->toBe(56.0)
        ->and($oilGrade->grade_letter)->toBe('D');
});

test('cohorts support separate semester 1 and semester 2 groups in the same program and enforce uniqueness per semester', function () {
    Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole(UserRole::Admin->value);

    $dept = CmsDepartment::create(['name' => 'OSH']);
    $prog = CmsProgram::create(['department_id' => $dept->id, 'slug' => 'osh-sem', 'name' => 'OSH', 'degree_title' => 'B.Sc.', 'duration_years' => 4, 'semesters_count' => 8]);

    // Semester 1 Group A (year auto-derived as 1)
    $this->actingAs($admin)->post('/cms/levels', [
        'department_id' => $dept->id,
        'program_id' => $prog->id,
        'semester_number' => 1,
        'section' => 'A',
        'capacity' => 25,
    ])->assertSessionHasNoErrors();

    // Semester 2 Group A in the same program & same year (1) is now allowed!
    $this->actingAs($admin)->post('/cms/levels', [
        'department_id' => $dept->id,
        'program_id' => $prog->id,
        'semester_number' => 2,
        'section' => 'A',
        'capacity' => 25,
    ])->assertSessionHasNoErrors();

    // Duplicate Semester 2 Group A is rejected
    $this->actingAs($admin)->post('/cms/levels', [
        'department_id' => $dept->id,
        'program_id' => $prog->id,
        'semester_number' => 2,
        'section' => 'A',
        'capacity' => 25,
    ])->assertSessionHasErrors('section');

    // Semester 9 exceeds program's 8 semesters
    $this->actingAs($admin)->post('/cms/levels', [
        'department_id' => $dept->id,
        'program_id' => $prog->id,
        'semester_number' => 9,
        'section' => 'A',
        'capacity' => 25,
    ])->assertSessionHasErrors('semester_number');

    expect(CmsLevel::where('program_id', $prog->id)->orderBy('semester_number')->pluck('year', 'semester_number')->all())
        ->toBe([1 => 1, 2 => 1]);
});

test('my grades exposes only the student department grading rules', function () {
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    $deptA = CmsDepartment::create(['name' => 'Dept A']);
    $deptB = CmsDepartment::create(['name' => 'Dept B']);

    CmsAssessmentComponent::create(['department_id' => $deptA->id, 'code' => 'final', 'name' => 'Final A', 'weight_percent' => 60, 'sort_order' => 1]);
    CmsAssessmentComponent::create(['department_id' => $deptB->id, 'code' => 'final', 'name' => 'Final B', 'weight_percent' => 50, 'sort_order' => 1]);

    $prog = CmsProgram::create(['department_id' => $deptA->id, 'slug' => 'prog-a-grades', 'name' => 'Prog A', 'degree_title' => 'B.Sc.']);
    $lvl = CmsLevel::create(['department_id' => $deptA->id, 'program_id' => $prog->id, 'semester_number' => 3, 'section' => 'A', 'capacity' => 25]);

    $user = User::factory()->create(['is_active' => true]);
    $user->assignRole(UserRole::Student->value);
    CmsStudent::create(['user_id' => $user->id, 'student_no' => 'GRD-A1', 'name' => 'Student A', 'level_id' => $lvl->id, 'program_id' => $prog->id, 'enrollment_date' => '2026-09-15', 'status' => 'active']);

    $this->actingAs($user)->get('/dashboard/my-grades')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('assessmentComponents', 1)
            ->where('assessmentComponents.0.name', 'Final A')
            ->where('assessmentComponents.0.weight_percent', 60)
        );
});
