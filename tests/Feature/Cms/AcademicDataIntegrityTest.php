<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsFacility;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

function integrityAdmin(): User
{
    $user = User::factory()->create(['is_active' => true]);
    Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);
    $user->assignRole(UserRole::Admin->value);

    return $user;
}

test('student validation enforces program match, active advisor in department, birth date, and graduation units', function () {
    $admin = integrityAdmin();

    $deptA = CmsDepartment::create(['name' => 'Computer Technologies']);
    $deptB = CmsDepartment::create(['name' => 'Oil & Gas']);

    $progA = CmsProgram::create([
        'department_id' => $deptA->id,
        'slug' => 'it-integrity',
        'name' => 'IT',
        'degree_title' => 'B.Sc.',
        'duration_years' => 4,
        'total_units' => 120,
    ]);
    $progB = CmsProgram::create([
        'department_id' => $deptB->id,
        'slug' => 'osh-integrity',
        'name' => 'OSH',
        'degree_title' => 'B.Sc.',
        'duration_years' => 4,
        'total_units' => 120,
    ]);

    $levelA1 = CmsLevel::create([
        'department_id' => $deptA->id,
        'program_id' => $progA->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 25,
    ]);

    $resignedTeacher = CmsTeacher::create([
        'name' => 'Former Teacher',
        'department_id' => $deptA->id,
        'status' => 'resigned',
    ]);
    $otherDeptTeacher = CmsTeacher::create([
        'name' => 'Other Dept Teacher',
        'department_id' => $deptB->id,
        'status' => 'active',
    ]);

    // Mismatched program vs group
    $this->actingAs($admin)->post('/cms/students', [
        'student_no' => 'INT-001',
        'name' => 'Mismatch Student',
        'level_id' => $levelA1->id,
        'program_id' => $progB->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ])->assertSessionHasErrors('program_id');

    // Birth date after enrollment date
    $this->actingAs($admin)->post('/cms/students', [
        'student_no' => 'INT-002',
        'name' => 'Future Birth',
        'level_id' => $levelA1->id,
        'enrollment_date' => '2026-09-15',
        'birth_date' => '2027-01-01',
        'status' => 'active',
    ])->assertSessionHasErrors('birth_date');

    // Resigned advisor
    $this->actingAs($admin)->post('/cms/students', [
        'student_no' => 'INT-003',
        'name' => 'Resigned Advisor',
        'level_id' => $levelA1->id,
        'advisor_id' => $resignedTeacher->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ])->assertSessionHasErrors('advisor_id');

    // Cross-department advisor
    $this->actingAs($admin)->post('/cms/students', [
        'student_no' => 'INT-004',
        'name' => 'Wrong Dept Advisor',
        'level_id' => $levelA1->id,
        'advisor_id' => $otherDeptTeacher->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ])->assertSessionHasErrors('advisor_id');

    // Graduated without completed units
    $this->actingAs($admin)->post('/cms/students', [
        'student_no' => 'INT-005',
        'name' => 'Early Grad',
        'level_id' => $levelA1->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'graduated',
    ])->assertSessionHasErrors('status');

    // Auto-derives program_id from level when omitted
    $this->actingAs($admin)->post('/cms/students', [
        'student_no' => 'INT-006',
        'name' => 'Valid Student',
        'level_id' => $levelA1->id,
        'enrollment_date' => '2026-09-15',
        'birth_date' => '2006-05-01',
        'status' => 'active',
    ])->assertSessionHasNoErrors();

    expect(CmsStudent::where('student_no', 'INT-006')->first()->program_id)->toBe($progA->id);
});

test('enrollment validation restricts inactive subjects, cross-department courses, study plan membership, and year mismatches', function () {
    $admin = integrityAdmin();

    $deptA = CmsDepartment::create(['name' => 'CT Dept']);
    $deptB = CmsDepartment::create(['name' => 'OSH Dept']);
    $progA = CmsProgram::create([
        'department_id' => $deptA->id,
        'slug' => 'it-enr-int',
        'name' => 'IT',
        'degree_title' => 'B.Sc.',
        'duration_years' => 4,
    ]);
    $levelY2 = CmsLevel::create([
        'department_id' => $deptA->id,
        'program_id' => $progA->id,
        'year' => 2,
        'section' => 'A',
        'capacity' => 25,
    ]);
    $student = CmsStudent::create([
        'student_no' => 'ENR-INT-1',
        'name' => 'Year Two Student',
        'level_id' => $levelY2->id,
        'program_id' => $progA->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $y1Subj = CmsSubject::create(['department_id' => $deptA->id, 'code' => 'CT101-I', 'name' => 'Y1 Intro', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $y2Subj = CmsSubject::create(['department_id' => $deptA->id, 'code' => 'CT201-I', 'name' => 'Y2 DB', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $unplannedSubj = CmsSubject::create(['department_id' => $deptA->id, 'code' => 'CT999-I', 'name' => 'Unplanned', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $otherDeptSubj = CmsSubject::create(['department_id' => $deptB->id, 'code' => 'OSH101-I', 'name' => 'Safety', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $inactiveSubj = CmsSubject::create(['department_id' => $deptA->id, 'code' => 'CT000-I', 'name' => 'Archived', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => false]);

    DB::table('cms_program_subject')->insert([
        ['program_id' => $progA->id, 'subject_id' => $y1Subj->id, 'type' => 'required', 'study_year' => 1, 'created_at' => now(), 'updated_at' => now()],
        ['program_id' => $progA->id, 'subject_id' => $y2Subj->id, 'type' => 'required', 'study_year' => 2, 'created_at' => now(), 'updated_at' => now()],
    ]);

    // Inactive subject blocked
    $this->actingAs($admin)->post('/cms/enrollments', [
        'student_id' => $student->id,
        'subject_id' => $inactiveSubj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
    ])->assertSessionHasErrors('subject_id');

    // Cross-department blocked
    $this->actingAs($admin)->post('/cms/enrollments', [
        'student_id' => $student->id,
        'subject_id' => $otherDeptSubj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
    ])->assertSessionHasErrors('subject_id');

    // Subject outside study plan blocked
    $this->actingAs($admin)->post('/cms/enrollments', [
        'student_id' => $student->id,
        'subject_id' => $unplannedSubj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
    ])->assertSessionHasErrors('subject_id');

    // Year mismatch blocked without exception
    $this->actingAs($admin)->post('/cms/enrollments', [
        'student_id' => $student->id,
        'subject_id' => $y1Subj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
    ])->assertSessionHasErrors('subject_id');

    // Bulk enroll also blocks year mismatch
    $this->actingAs($admin)->post('/cms/enrollments/bulk', [
        'level_id' => $levelY2->id,
        'subject_id' => $y1Subj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ])->assertSessionHasErrors('subject_id');

    // Year mismatch allowed with explicit exception + reason
    $this->actingAs($admin)->post('/cms/enrollments', [
        'student_id' => $student->id,
        'subject_id' => $y1Subj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
        'allow_exception' => true,
        'exception_reason' => 'Student retaking failed Year 1 course',
    ])->assertSessionHasNoErrors();

    // Matching year allowed cleanly
    $this->actingAs($admin)->post('/cms/enrollments', [
        'student_id' => $student->id,
        'subject_id' => $y2Subj->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
    ])->assertSessionHasNoErrors();

    expect(CmsEnrollment::where('student_id', $student->id)->count())->toBe(2);
});

test('level, schedule, subject, and department validations block invalid combinations', function () {
    $admin = integrityAdmin();

    $deptA = CmsDepartment::create(['name' => 'Dept A']);
    $deptB = CmsDepartment::create(['name' => 'Dept B']);
    $progA = CmsProgram::create([
        'department_id' => $deptA->id,
        'slug' => 'prog-a-int',
        'name' => 'Prog A',
        'degree_title' => 'B.Sc.',
        'duration_years' => 4,
    ]);
    $level = CmsLevel::create([
        'department_id' => $deptA->id,
        'program_id' => $progA->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 2,
    ]);
    CmsStudent::create(['student_no' => 'CAP-1', 'name' => 'S1', 'level_id' => $level->id, 'program_id' => $progA->id, 'enrollment_date' => '2026-09-15', 'status' => 'active']);
    CmsStudent::create(['student_no' => 'CAP-2', 'name' => 'S2', 'level_id' => $level->id, 'program_id' => $progA->id, 'enrollment_date' => '2026-09-15', 'status' => 'active']);

    // Level year > program duration
    $this->actingAs($admin)->post('/cms/levels', [
        'department_id' => $deptA->id,
        'program_id' => $progA->id,
        'year' => 5,
        'section' => 'B',
        'capacity' => 25,
    ])->assertSessionHasErrors('year');

    // Level capacity < current students
    $this->actingAs($admin)->put("/cms/levels/{$level->id}", [
        'department_id' => $deptA->id,
        'program_id' => $progA->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 1,
    ])->assertSessionHasErrors('capacity');

    // Subject has_lab mismatch with practical_hours
    $this->actingAs($admin)->post('/cms/subjects', [
        'department_id' => $deptA->id,
        'code' => 'LAB-ERR-1',
        'name' => 'Bad Lab',
        'credits' => 3,
        'practical_hours' => 0,
        'has_lab' => true,
        'semester' => 'first',
    ])->assertSessionHasErrors('practical_hours');

    // Schedule lab in regular classroom & cross-dept subject
    $classroom = CmsFacility::create(['name' => 'Room 101', 'type' => 'classroom', 'capacity' => 30, 'is_active' => true]);
    $subjA = CmsSubject::create(['department_id' => $deptA->id, 'code' => 'SCH-A1', 'name' => 'Subj A', 'credits' => 3, 'has_lab' => true, 'practical_hours' => 2, 'semester' => 'first', 'is_active' => true]);
    $subjB = CmsSubject::create(['department_id' => $deptB->id, 'code' => 'SCH-B1', 'name' => 'Subj B', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);

    $this->actingAs($admin)->post('/cms/schedules', [
        'subject_id' => $subjA->id,
        'level_id' => $level->id,
        'facility_id' => $classroom->id,
        'day' => 'sunday',
        'start_time' => '09:00',
        'end_time' => '11:00',
        'type' => 'lab',
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ])->assertSessionHasErrors('facility_id');

    $this->actingAs($admin)->post('/cms/schedules', [
        'subject_id' => $subjB->id,
        'level_id' => $level->id,
        'day' => 'sunday',
        'start_time' => '09:00',
        'end_time' => '11:00',
        'type' => 'lecture',
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ])->assertSessionHasErrors('subject_id');

    // Department head cannot be resigned teacher
    $resigned = CmsTeacher::create(['name' => 'Old Head', 'status' => 'resigned']);
    $this->actingAs($admin)->post('/cms/departments', [
        'name' => 'New Dept',
        'head_id' => $resigned->id,
    ])->assertSessionHasErrors('head_id');
});

test('cms:audit-data reports legacy mismatches and passes when clean', function () {
    $this->artisan('cms:audit-data')->assertSuccessful();

    $dept = CmsDepartment::create(['name' => 'Audit Dept']);
    $prog = CmsProgram::create(['department_id' => $dept->id, 'slug' => 'audit-prog', 'name' => 'Audit Prog', 'degree_title' => 'B.Sc.', 'duration_years' => 4]);
    $lvl = CmsLevel::create(['department_id' => $dept->id, 'program_id' => $prog->id, 'year' => 2, 'section' => 'A', 'capacity' => 25]);
    $stu = CmsStudent::create(['student_no' => 'AUD-1', 'name' => 'Audit Student', 'level_id' => $lvl->id, 'program_id' => $prog->id, 'enrollment_date' => '2026-09-15', 'status' => 'active']);
    $sub = CmsSubject::create(['department_id' => $dept->id, 'code' => 'AUD101', 'name' => 'Year 1 Course', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    DB::table('cms_program_subject')->insert(['program_id' => $prog->id, 'subject_id' => $sub->id, 'type' => 'required', 'study_year' => 1, 'created_at' => now(), 'updated_at' => now()]);
    CmsEnrollment::create(['student_id' => $stu->id, 'subject_id' => $sub->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'active', 'source' => 'admin']);

    $this->artisan('cms:audit-data')->assertFailed();
});
