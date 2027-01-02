<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsLevel;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

test('top students report uses credit-weighted average and excludes dropped enrollments', function () {
    Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);

    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole(UserRole::Admin->value);

    $dept = CmsDepartment::create(['name' => 'قسم تقنيات الحاسوب']);
    $level = CmsLevel::create(['department_id' => $dept->id, 'year' => 1, 'semester_number' => 1, 'section' => 'A', 'capacity' => 25]);

    $student = CmsStudent::create([
        'student_no' => '20266001',
        'name' => 'طالب متفوق',
        'email' => 'top@test.local',
        'level_id' => $level->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $heavy = CmsSubject::create(['department_id' => $dept->id, 'code' => 'CS400', 'name' => 'مادة 4 وحدات', 'credits' => 4, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $light = CmsSubject::create(['department_id' => $dept->id, 'code' => 'CS100', 'name' => 'مادة وحدة', 'credits' => 1, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);
    $dropped = CmsSubject::create(['department_id' => $dept->id, 'code' => 'CS099', 'name' => 'مادة مسقطة', 'credits' => 3, 'has_lab' => false, 'semester' => 'first', 'is_active' => true]);

    // Weighted average = (90*4 + 60*1) / 5 = 420 / 5 = 84.0 (NOT unweighted 75.0 or including dropped 100!)
    $e1 = CmsEnrollment::create(['student_id' => $student->id, 'subject_id' => $heavy->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'completed', 'source' => 'admin']);
    CmsGrade::create(['enrollment_id' => $e1->id, 'midterm' => 90, 'final' => 90, 'assignments' => 90, 'projects' => 90, 'participation' => 90]);

    $e2 = CmsEnrollment::create(['student_id' => $student->id, 'subject_id' => $light->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'active', 'source' => 'admin']);
    CmsGrade::create(['enrollment_id' => $e2->id, 'midterm' => 60, 'final' => 60, 'assignments' => 60, 'projects' => 60, 'participation' => 60]);

    $e3 = CmsEnrollment::create(['student_id' => $student->id, 'subject_id' => $dropped->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'dropped', 'source' => 'admin']);
    CmsGrade::create(['enrollment_id' => $e3->id, 'midterm' => 100, 'final' => 100, 'assignments' => 100, 'projects' => 100, 'participation' => 100]);

    $this->actingAs($admin)->get('/cms/reports/top-students')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('topStudents', 1)
            ->where('topStudents.0.gpa_average', 84)
        );
});
