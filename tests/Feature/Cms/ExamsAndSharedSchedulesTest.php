<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsExam;
use App\Models\CmsFacility;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTerm;
use App\Models\User;
use App\Services\StudentPortalDataService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);
    Role::firstOrCreate(['name' => UserRole::Teacher->value, 'guard_name' => 'web']);
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);
});

test('admin manages final exams and students see only their own cohort active-term exams', function () {
    CmsTerm::create([
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'is_active' => true,
    ]);

    $dept = CmsDepartment::create(['name' => 'قسم العلوم الإدارية', 'name_en' => 'Admin Sciences']);
    $bus = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'bus-admin-exams',
        'name' => 'إدارة الأعمال',
        'name_en' => 'Business Admin',
        'degree_title' => 'بكالوريوس',
        'duration_years' => 4,
    ]);
    $mkt = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'dig-mkt-exams',
        'name' => 'التسويق الرقمي',
        'name_en' => 'Digital Marketing',
        'degree_title' => 'بكالوريوس',
        'duration_years' => 4,
    ]);

    $lvlBusS1 = CmsLevel::create([
        'department_id' => $dept->id,
        'program_id' => $bus->id,
        'year' => 1,
        'semester_number' => 1,
        'section' => 'A',
        'capacity' => 25,
    ]);
    $lvlMktS3 = CmsLevel::create([
        'department_id' => $dept->id,
        'program_id' => $mkt->id,
        'year' => 2,
        'semester_number' => 3,
        'section' => 'A',
        'capacity' => 25,
    ]);

    $sta = CmsSubject::create([
        'department_id' => $dept->id,
        'code' => 'STA109',
        'name' => 'إحصاء 1',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);
    $cis = CmsSubject::create([
        'department_id' => $dept->id,
        'code' => 'CIS281',
        'name' => 'قواعد بيانات التسويق',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);
    $room = CmsFacility::create([
        'department_id' => $dept->id,
        'code' => 'ROOM-EX-15',
        'type' => 'classroom',
        'name' => 'قاعة (15)',
        'capacity' => 35,
        'is_active' => true,
    ]);

    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole(UserRole::Admin->value);

    $teacherUser = User::factory()->create(['is_active' => true]);
    $teacherUser->assignRole(UserRole::Teacher->value);

    $studentUser = User::factory()->create(['is_active' => true]);
    $studentUser->assignRole(UserRole::Student->value);
    CmsStudent::create([
        'user_id' => $studentUser->id,
        'student_no' => '20263001',
        'name' => 'طالب إدارة الأعمال',
        'email' => 'bus-student@test.local',
        'level_id' => $lvlBusS1->id,
        'program_id' => $bus->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    // Reject cohort/program mismatch
    $this->actingAs($admin)->post('/cms/exams', [
        'program_id' => $bus->id,
        'level_id' => $lvlMktS3->id,
        'subject_id' => $sta->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'exam_date' => '2026-01-23',
        'start_time' => '09:00',
        'end_time' => '11:00',
    ])->assertSessionHasErrors('level_id');

    // Create active-term exam for student's cohort (program_id inferred from level)
    $this->actingAs($admin)->post('/cms/exams', [
        'level_id' => $lvlBusS1->id,
        'subject_id' => $sta->id,
        'facility_id' => $room->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'exam_date' => '2026-01-23',
        'start_time' => '09:00',
        'end_time' => '11:00',
    ])->assertSessionHasNoErrors();

    $busExam = CmsExam::where('subject_id', $sta->id)->firstOrFail();
    expect($busExam->program_id)->toBe($bus->id);

    // Create exam for another cohort and another exam for an inactive term
    CmsExam::create([
        'program_id' => $mkt->id,
        'level_id' => $lvlMktS3->id,
        'subject_id' => $cis->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'exam_date' => '2026-01-23',
        'start_time' => '09:00',
        'end_time' => '11:00',
    ]);
    CmsExam::create([
        'program_id' => $bus->id,
        'level_id' => $lvlBusS1->id,
        'subject_id' => $cis->id,
        'academic_year' => '2025-2026',
        'semester' => 'second',
        'exam_date' => '2026-06-10',
        'start_time' => '09:00',
        'end_time' => '11:00',
    ]);

    // Admin sees all 3 exams
    $this->actingAs($admin)->get('/cms/exams')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('exams', 3));

    // Student sees only their active-term cohort exam
    $this->actingAs($studentUser)->get('/dashboard/my-exams')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('student.student_no', '20263001')
            ->has('exams', 1)
            ->where('exams.0.subject.code', 'STA109')
            ->where('exams.0.room', 'قاعة (15)')
        );

    // Access control boundaries
    $this->actingAs($studentUser)->get('/cms/exams')->assertForbidden();
    $this->actingAs($teacherUser)->get('/dashboard/my-exams')->assertForbidden();

    // Admin can delete exam
    $this->actingAs($admin)->delete("/cms/exams/{$busExam->id}")->assertRedirect();
    expect(CmsExam::find($busExam->id))->toBeNull();
});

test('shared lecture linked via cms_schedule_level appears for both primary and secondary cohorts', function () {
    CmsTerm::create([
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'is_active' => true,
    ]);

    $dept = CmsDepartment::create(['name' => 'القسم العام', 'name_en' => 'General Studies']);
    $progA = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'prog-shared-a',
        'name' => 'أمن سيبراني',
        'degree_title' => 'بكالوريوس',
        'duration_years' => 4,
    ]);
    $progB = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'prog-shared-b',
        'name' => 'إدارة أعمال',
        'degree_title' => 'بكالوريوس',
        'duration_years' => 4,
    ]);

    $lvlPrimary = CmsLevel::create([
        'department_id' => $dept->id,
        'program_id' => $progA->id,
        'year' => 1,
        'semester_number' => 1,
        'section' => 'A',
        'capacity' => 30,
    ]);
    $lvlSecondary = CmsLevel::create([
        'department_id' => $dept->id,
        'program_id' => $progB->id,
        'year' => 1,
        'semester_number' => 1,
        'section' => 'A',
        'capacity' => 30,
    ]);

    $eng = CmsSubject::create([
        'department_id' => null,
        'code' => 'ENG111',
        'name' => 'اللغة الإنجليزية (1)',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);

    $schedule = CmsSchedule::create([
        'subject_id' => $eng->id,
        'level_id' => $lvlPrimary->id,
        'day' => 'monday',
        'start_time' => '12:00',
        'end_time' => '14:00',
        'room' => 'قاعة (15)',
        'type' => 'lecture',
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ]);
    $schedule->levels()->attach($lvlSecondary->id);

    $userPrimary = User::factory()->create(['is_active' => true]);
    $userPrimary->assignRole(UserRole::Student->value);
    $studentPrimary = CmsStudent::create([
        'user_id' => $userPrimary->id,
        'student_no' => '20264001',
        'name' => 'طالب أول',
        'email' => 'primary@test.local',
        'level_id' => $lvlPrimary->id,
        'program_id' => $progA->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $userSecondary = User::factory()->create(['is_active' => true]);
    $userSecondary->assignRole(UserRole::Student->value);
    $studentSecondary = CmsStudent::create([
        'user_id' => $userSecondary->id,
        'student_no' => '20264002',
        'name' => 'طالب مشترك',
        'email' => 'secondary@test.local',
        'level_id' => $lvlSecondary->id,
        'program_id' => $progB->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);

    $portalService = app(StudentPortalDataService::class);
    expect($portalService->activeTermSchedules($studentPrimary)->pluck('id')->all())->toBe([$schedule->id]);
    expect($portalService->activeTermSchedules($studentSecondary)->pluck('id')->all())->toBe([$schedule->id]);

    $this->actingAs($userSecondary)->get('/dashboard/my-schedule')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('sessions', 1)
            ->where('sessions.0.subject.code', 'ENG111')
            ->where('sessions.0.room', 'قاعة (15)')
        );
});
