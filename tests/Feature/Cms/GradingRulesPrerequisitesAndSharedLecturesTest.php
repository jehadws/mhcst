<?php

use App\Enums\UserRole;
use App\Models\CmsAssessmentComponent;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGradeScale;
use App\Models\CmsLevel;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);
});

test('admin can save and reset per-department grading rules with validation', function () {
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole(UserRole::Admin->value);

    $studentUser = User::factory()->create(['is_active' => true]);
    $studentUser->assignRole(UserRole::Student->value);

    $dept = CmsDepartment::create(['name' => 'قسم تقنيات النفط والغاز', 'name_en' => 'Oil & Gas']);

    // Non-admin forbidden
    $this->actingAs($studentUser)->put('/cms/grading-rules', [
        'department_id' => $dept->id,
        'components' => [['code' => 'final', 'name' => 'Final', 'weight_percent' => 100]],
        'scales' => [['letter' => 'A', 'min_score' => 50, 'max_score' => 100, 'gpa_points' => 4, 'is_passing' => true]],
    ])->assertForbidden();

    // Reject weights not summing to 100
    $this->actingAs($admin)->put('/cms/grading-rules', [
        'department_id' => $dept->id,
        'components' => [
            ['code' => 'coursework', 'name' => 'أعمال فصلية', 'weight_percent' => 30],
            ['code' => 'final', 'name' => 'نهائي', 'weight_percent' => 60],
        ],
        'scales' => [
            ['letter' => 'A', 'min_score' => 50, 'max_score' => 100, 'gpa_points' => 4, 'is_passing' => true],
            ['letter' => 'F', 'min_score' => 0, 'max_score' => 49.99, 'gpa_points' => 0, 'is_passing' => false],
        ],
    ])->assertSessionHasErrors('components');

    // Reject overlapping grade scale ranges
    $this->actingAs($admin)->put('/cms/grading-rules', [
        'department_id' => $dept->id,
        'components' => [['code' => 'final', 'name' => 'نهائي', 'weight_percent' => 100]],
        'scales' => [
            ['letter' => 'A', 'min_score' => 60, 'max_score' => 100, 'gpa_points' => 4, 'is_passing' => true],
            ['letter' => 'B', 'min_score' => 40, 'max_score' => 65, 'gpa_points' => 3, 'is_passing' => true],
        ],
    ])->assertSessionHasErrors('scales');

    // Valid per-department save
    $this->actingAs($admin)->put('/cms/grading-rules', [
        'department_id' => $dept->id,
        'components' => [
            ['code' => 'coursework', 'name' => 'أعمال فصلية', 'weight_percent' => 40, 'max_score' => 100],
            ['code' => 'final', 'name' => 'نهائي', 'weight_percent' => 60, 'max_score' => 100],
        ],
        'scales' => [
            ['letter' => 'A', 'min_score' => 85, 'max_score' => 100, 'gpa_points' => 4, 'is_passing' => true],
            ['letter' => 'D', 'min_score' => 50, 'max_score' => 84.99, 'gpa_points' => 1, 'is_passing' => true],
            ['letter' => 'F', 'min_score' => 0, 'max_score' => 49.99, 'gpa_points' => 0, 'is_passing' => false],
        ],
    ])->assertSessionHasNoErrors();

    expect(CmsAssessmentComponent::where('department_id', $dept->id)->count())->toBe(2);
    expect(CmsGradeScale::where('department_id', $dept->id)->count())->toBe(3);

    // Settings page exposes the saved rules
    $this->actingAs($admin)->get('/cms/settings')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('gradingRules.components', 2)
            ->has('gradingRules.scales', 3)
        );

    // Reset back to college-wide default
    $this->actingAs($admin)->delete("/cms/grading-rules/{$dept->id}")->assertRedirect();
    expect(CmsAssessmentComponent::where('department_id', $dept->id)->count())->toBe(0);
    expect(CmsGradeScale::where('department_id', $dept->id)->count())->toBe(0);
});

test('admin manages subject prerequisites and prevents self and circular dependencies', function () {
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole(UserRole::Admin->value);

    $dept = CmsDepartment::create(['name' => 'قسم تقنيات الحاسوب', 'name_en' => 'Computer Tech']);

    $cs101 = CmsSubject::create([
        'department_id' => $dept->id,
        'code' => 'CS101',
        'name' => 'برمجة 1',
        'credits' => 3,
        'theory_hours' => 3,
        'practical_hours' => 0,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);

    $this->actingAs($admin)->post('/cms/subjects', [
        'department_id' => $dept->id,
        'code' => 'CS102',
        'name' => 'برمجة 2',
        'credits' => 3,
        'theory_hours' => 3,
        'practical_hours' => 0,
        'has_lab' => false,
        'semester' => 'second',
        'prerequisite_ids' => [$cs101->id],
    ])->assertSessionHasNoErrors();

    $cs102 = CmsSubject::where('code', 'CS102')->firstOrFail();
    expect($cs102->prerequisites()->pluck('cms_subjects.id')->all())->toBe([$cs101->id]);

    // Reject self-prerequisite
    $this->actingAs($admin)->put("/cms/subjects/{$cs102->id}", [
        'department_id' => $dept->id,
        'code' => 'CS102',
        'name' => 'برمجة 2',
        'credits' => 3,
        'theory_hours' => 3,
        'practical_hours' => 0,
        'has_lab' => false,
        'semester' => 'second',
        'prerequisite_ids' => [$cs102->id],
    ])->assertSessionHasErrors('prerequisite_ids');

    // Reject circular dependency CS101 -> CS102 -> CS101
    $this->actingAs($admin)->put("/cms/subjects/{$cs101->id}", [
        'department_id' => $dept->id,
        'code' => 'CS101',
        'name' => 'برمجة 1',
        'credits' => 3,
        'theory_hours' => 3,
        'practical_hours' => 0,
        'has_lab' => false,
        'semester' => 'first',
        'prerequisite_ids' => [$cs102->id],
    ])->assertSessionHasErrors('prerequisite_ids');

    $this->actingAs($admin)->get('/cms/subjects')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('subjects.data.0.code', fn ($c) => in_array($c, ['CS101', 'CS102'], true))
        );
});

test('admin attaches shared cohorts to schedules, filters by secondary cohort, and includes both in roster', function () {
    $admin = User::factory()->create(['is_active' => true]);
    $admin->assignRole(UserRole::Admin->value);

    $deptA = CmsDepartment::create(['name' => 'قسم تقنيات الحاسوب']);
    $deptB = CmsDepartment::create(['name' => 'قسم العلوم الإدارية']);

    $lvlA = CmsLevel::create(['department_id' => $deptA->id, 'year' => 1, 'semester_number' => 1, 'section' => 'A', 'capacity' => 30]);
    $lvlB = CmsLevel::create(['department_id' => $deptB->id, 'year' => 1, 'semester_number' => 1, 'section' => 'A', 'capacity' => 30]);

    $sharedSub = CmsSubject::create([
        'department_id' => null,
        'code' => 'ENG111',
        'name' => 'اللغة الإنجليزية 1',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);
    $deptSub = CmsSubject::create([
        'department_id' => $deptA->id,
        'code' => 'CS113',
        'name' => 'أساسيات البرمجة',
        'credits' => 3,
        'has_lab' => false,
        'semester' => 'first',
        'is_active' => true,
    ]);

    // Department-specific subject cannot be shared across departments
    $this->actingAs($admin)->post('/cms/schedules', [
        'subject_id' => $deptSub->id,
        'level_id' => $lvlA->id,
        'shared_level_ids' => [$lvlB->id],
        'day' => 'saturday',
        'start_time' => '09:00',
        'end_time' => '11:00',
        'room' => 'قاعة (15)',
        'type' => 'lecture',
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ])->assertSessionHasErrors('shared_level_ids');

    // Shared general subject can combine cohorts from different departments
    $this->actingAs($admin)->post('/cms/schedules', [
        'subject_id' => $sharedSub->id,
        'level_id' => $lvlA->id,
        'shared_level_ids' => [$lvlB->id],
        'day' => 'monday',
        'start_time' => '12:00',
        'end_time' => '14:00',
        'room' => 'قاعة (15)',
        'type' => 'lecture',
        'academic_year' => '2026-2027',
        'semester' => 'first',
    ])->assertSessionHasNoErrors();

    $schedule = CmsSchedule::where('subject_id', $sharedSub->id)->firstOrFail();
    expect($schedule->levels()->pluck('cms_levels.id')->all())->toBe([$lvlB->id]);

    // Index filter by secondary cohort includes the shared schedule
    $this->actingAs($admin)->get("/cms/schedules?level_id={$lvlB->id}")
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('schedules', 1));

    // Printable roster includes enrolled students from both cohorts
    $stuA = CmsStudent::create([
        'student_no' => '20265001',
        'name' => 'طالب حاسوب',
        'email' => 'stu-a@test.local',
        'level_id' => $lvlA->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);
    $stuB = CmsStudent::create([
        'student_no' => '20265002',
        'name' => 'طالب إدارة',
        'email' => 'stu-b@test.local',
        'level_id' => $lvlB->id,
        'enrollment_date' => '2026-09-15',
        'status' => 'active',
    ]);
    foreach ([$stuA, $stuB] as $student) {
        CmsEnrollment::create([
            'student_id' => $student->id,
            'subject_id' => $sharedSub->id,
            'academic_year' => '2026-2027',
            'semester' => 'first',
            'status' => 'active',
            'source' => 'admin',
        ]);
    }

    $this->actingAs($admin)->get("/cms/schedules/{$schedule->id}/roster")
        ->assertOk()
        ->assertSee('20265001', false)
        ->assertSee('20265002', false);
});
