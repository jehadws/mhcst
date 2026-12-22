<?php

use App\Enums\UserRole;
use App\Models\CmsApplication;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\CmsSubjectRegistrationService;
use Illuminate\Support\Facades\Mail;
use Spatie\Permission\Models\Role;

function planTestProgram(CmsDepartment $department, string $slug, string $name): CmsProgram
{
    return CmsProgram::create([
        'department_id' => $department->id,
        'slug' => $slug,
        'name' => $name,
        'degree_title' => $name,
    ]);
}

function planTestSubject(?int $departmentId, string $code, string $semester = 'first'): CmsSubject
{
    return CmsSubject::create([
        'department_id' => $departmentId,
        'code' => $code,
        'name' => "Subject {$code}",
        'credits' => 3,
        'semester' => $semester,
    ]);
}

function planTestStudent(CmsDepartment $department, ?CmsProgram $program, string $suffix = '1'): array
{
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    $user = User::factory()->create();
    $user->assignRole(UserRole::Student->value);

    $level = CmsLevel::create([
        'department_id' => $department->id,
        'program_id' => $program?->id,
        'year' => 1,
        'section' => 'P'.$suffix,
        'capacity' => 25,
    ]);

    $student = CmsStudent::create([
        'user_id' => $user->id,
        'student_no' => 'PLAN-000'.$suffix,
        'name' => 'Plan Student '.$suffix,
        'email' => "plan{$suffix}@test.com",
        'level_id' => $level->id,
        'program_id' => $program?->id,
        'enrollment_date' => now(),
        'status' => 'active',
    ]);

    SiteSetting::updateOrCreate(['key' => 'cms.academic_year'], ['value' => '2026-2027', 'type' => 'text']);
    SiteSetting::updateOrCreate(['key' => 'cms.current_semester'], ['value' => 'first', 'type' => 'text']);

    return [$user, $student, $level];
}

test('once a program has a study plan, only its plan subjects are available, including shared ones', function () {
    $department = CmsDepartment::create(['name' => 'Computer Technologies']);
    $it = planTestProgram($department, 'it', 'IT');
    $ai = planTestProgram($department, 'ai', 'AI');

    $itOnly = planTestSubject($department->id, 'IT101');
    $aiOnly = planTestSubject($department->id, 'AI101');
    $shared = planTestSubject(null, 'ENG101');
    $unplanned = planTestSubject($department->id, 'ZZ999');

    $it->subjects()->attach([$itOnly->id => ['type' => 'required'], $shared->id => ['type' => 'required']]);
    $ai->subjects()->attach([$aiOnly->id => ['type' => 'required'], $shared->id => ['type' => 'required']]);

    [, $itStudent] = planTestStudent($department, $it, '1');
    [, $aiStudent] = planTestStudent($department, $ai, '2');

    $service = app(CmsSubjectRegistrationService::class);

    expect($service->availableFor($itStudent)->pluck('code')->all())->toBe(['ENG101', 'IT101']);
    expect($service->availableFor($aiStudent)->pluck('code')->all())->toBe(['AI101', 'ENG101']);
    expect($service->evaluate($itStudent, [$unplanned->id]))->not->toBeEmpty();
});

test('registering a subject outside the program plan is rejected', function () {
    $department = CmsDepartment::create(['name' => 'Computer Technologies']);
    $it = planTestProgram($department, 'it', 'IT');
    $planned = planTestSubject($department->id, 'IT201');
    $outside = planTestSubject($department->id, 'AI201');
    $it->subjects()->attach($planned->id, ['type' => 'required']);

    [$user] = planTestStudent($department, $it);

    $this->actingAs($user)
        ->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$outside->id]])
        ->assertSessionHasErrors('subject_ids');

    expect(CmsEnrollment::count())->toBe(0);

    $this->actingAs($user)
        ->post(route('dashboard.subject-registration.store'), ['subject_ids' => [$planned->id]])
        ->assertRedirect();

    expect(CmsEnrollment::count())->toBe(1);
});

test('a program without a loaded plan keeps the legacy department scoping', function () {
    $department = CmsDepartment::create(['name' => 'Legacy Dept']);
    $program = planTestProgram($department, 'legacy-1', 'Legacy');
    $other = CmsDepartment::create(['name' => 'Other Dept']);

    planTestSubject($department->id, 'L100');
    planTestSubject($other->id, 'O100');

    [, $student] = planTestStudent($department, $program);

    expect(app(CmsSubjectRegistrationService::class)->availableFor($student)->pluck('code')->all())->toBe(['L100']);
});

test('a student without a program keeps the legacy department scoping', function () {
    $department = CmsDepartment::create(['name' => 'No Program Dept']);
    planTestSubject($department->id, 'N100');

    [, $student] = planTestStudent($department, null);

    expect(app(CmsSubjectRegistrationService::class)->availableFor($student)->pluck('code')->all())->toBe(['N100']);
});

test('subjects can be created without an owning department', function () {
    $admin = createAdminUser();

    $this->actingAs($admin)->post(route('cms.subjects.store'), [
        'code' => 'GEN100',
        'name' => 'General Subject',
        'credits' => 2,
        'has_lab' => false,
        'semester' => 'first',
    ])->assertRedirect(route('cms.subjects.index'));

    expect(CmsSubject::where('code', 'GEN100')->value('department_id'))->toBeNull();
});

test('accepting an application stamps the program on the application and the student', function () {
    Mail::fake();

    $department = CmsDepartment::create(['name' => 'Admission Programs']);
    $program = planTestProgram($department, 'adm', 'Admission Program');
    $level = CmsLevel::create([
        'department_id' => $department->id,
        'program_id' => $program->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 25,
    ]);

    $this->post(route('student.register.store'), [
        'name' => 'Program Applicant',
        'email' => 'program.applicant@test.com',
        'password' => 'Password1!',
        'password_confirmation' => 'Password1!',
        'phone' => '0912345678',
        'gender' => 'male',
        'birth_date' => '2003-01-01',
        'city' => 'Tripoli',
        'department_id' => $department->id,
        'program_id' => $program->id,
        'company' => '',
    ])->assertRedirect(route('application.status'));

    $application = CmsApplication::firstOrFail();
    expect($application->program_id)->toBe($program->id)
        ->and($application->level_id)->toBeNull();

    $admin = createAdminUser();
    $this->actingAs($admin)
        ->post(route('cms.applications.accept', $application), ['level_id' => $level->id])
        ->assertRedirect();

    $application->refresh();
    $student = CmsStudent::where('user_id', $application->user_id)->firstOrFail();

    expect($application->status)->toBe('accepted')
        ->and($application->level_id)->toBe($level->id)
        ->and($application->reviewed_by)->toBe($admin->id)
        ->and($student->program_id)->toBe($program->id)
        ->and($student->level_id)->toBe($level->id);
});

test('levels with the same year and section can exist in different programs of one department', function () {
    $admin = createAdminUser();
    $department = CmsDepartment::create(['name' => 'Computer Technologies']);
    $it = planTestProgram($department, 'it', 'IT');
    $ai = planTestProgram($department, 'ai', 'AI');
    $otherDepartment = CmsDepartment::create(['name' => 'Safety']);
    $foreignProgram = planTestProgram($otherDepartment, 'safety', 'Safety');

    $payload = fn (int $programId) => [
        'department_id' => $department->id,
        'program_id' => $programId,
        'year' => 1,
        'section' => 'A',
        'capacity' => 25,
    ];

    $this->actingAs($admin)->post(route('cms.levels.store'), $payload($it->id))->assertSessionHasNoErrors();
    $this->actingAs($admin)->post(route('cms.levels.store'), $payload($ai->id))->assertSessionHasNoErrors();
    $this->actingAs($admin)->post(route('cms.levels.store'), $payload($it->id))->assertSessionHasErrors('section');
    $this->actingAs($admin)->post(route('cms.levels.store'), $payload($foreignProgram->id))->assertSessionHasErrors('program_id');

    expect(CmsLevel::where('department_id', $department->id)->count())->toBe(2);
});

test('program page sections can be created inline and duplicates are rejected per program', function () {
    $admin = createAdminUser();
    $department = CmsDepartment::create(['name' => 'Inline Sections']);
    $program = planTestProgram($department, 'inline-sections', 'Inline Sections');
    $other = planTestProgram($department, 'other-sections', 'Other Sections');

    $this->actingAs($admin)
        ->from(route('cms.programs.show', $program))
        ->post(route('cms.programs.sections.store', $program), [
            'year' => 1,
            'section' => 'A',
            'capacity' => 30,
        ])
        ->assertRedirect(route('cms.programs.show', $program))
        ->assertSessionHasNoErrors();

    expect(CmsLevel::where([
        'department_id' => $department->id,
        'program_id' => $program->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 30,
    ])->exists())->toBeTrue();

    $this->actingAs($admin)
        ->from(route('cms.programs.show', $program))
        ->post(route('cms.programs.sections.store', $program), [
            'year' => 1,
            'section' => 'A',
            'capacity' => 25,
        ])
        ->assertRedirect(route('cms.programs.show', $program))
        ->assertSessionHasErrors('section');

    expect(CmsLevel::where('program_id', $program->id)->count())->toBe(1);

    $this->actingAs($admin)
        ->from(route('cms.programs.show', $other))
        ->post(route('cms.programs.sections.store', $other), [
            'year' => 1,
            'section' => 'A',
            'capacity' => 25,
        ])
        ->assertRedirect(route('cms.programs.show', $other))
        ->assertSessionHasNoErrors();

    expect(CmsLevel::where('program_id', $other->id)->count())->toBe(1);
});

test('program page can create a subject and add it to the study plan', function () {
    $admin = createAdminUser();
    $department = CmsDepartment::create(['name' => 'Inline Subjects']);
    $program = planTestProgram($department, 'inline-subjects', 'Inline Subjects');

    $this->actingAs($admin)
        ->from(route('cms.programs.show', $program))
        ->post(route('cms.programs.subjects.store', $program), [
            'code' => 'NEW101',
            'name' => 'مقرر جديد',
            'name_en' => 'New Subject',
            'credits' => 4,
            'semester' => 'second',
            'has_lab' => true,
            'type' => 'elective',
            'category' => 'specialized',
            'study_year' => 2,
        ])
        ->assertRedirect(route('cms.programs.show', $program))
        ->assertSessionHasNoErrors();

    $subject = CmsSubject::where('code', 'NEW101')->firstOrFail();

    expect($subject->department_id)->toBe($department->id)
        ->and($subject->name_en)->toBe('New Subject')
        ->and($subject->credits)->toBe(4)
        ->and($subject->has_lab)->toBeTrue()
        ->and($subject->is_active)->toBeTrue();

    $this->assertDatabaseHas('cms_program_subject', [
        'program_id' => $program->id,
        'subject_id' => $subject->id,
        'type' => 'elective',
        'category' => 'specialized',
        'study_year' => 2,
    ]);

    $this->actingAs($admin)
        ->from(route('cms.programs.show', $program))
        ->post(route('cms.programs.subjects.store', $program), [
            'code' => 'NEW101',
            'name' => 'مقرر مكرر',
            'credits' => 3,
            'semester' => 'first',
            'type' => 'required',
        ])
        ->assertSessionHasErrors('code');

    expect(CmsSubject::where('code', 'NEW101')->count())->toBe(1);
});

test('program show filters paginated students by program and search', function () {
    $admin = createAdminUser();
    $department = CmsDepartment::create(['name' => 'Program Students']);
    $program = planTestProgram($department, 'program-students', 'Program Students');
    $other = planTestProgram($department, 'other-students', 'Other Students');

    [, $alice] = planTestStudent($department, $program, '1');
    $alice->update(['name' => 'Alice Plan']);
    [, $bob] = planTestStudent($department, $program, '2');
    $bob->update(['name' => 'Bob Plan']);
    [, $otherAlice] = planTestStudent($department, $other, '3');
    $otherAlice->update(['name' => 'Alice Other']);

    $this->actingAs($admin)
        ->get(route('cms.programs.show', [
            'program' => $program,
            'tab' => 'students',
            'student_search' => 'Alice',
        ]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('cms/programs/show')
            ->where('tab', 'students')
            ->where('student_filters.search', 'Alice')
            ->has('students.data', 1)
            ->where('students.data.0.name', 'Alice Plan')
        );

    $this->actingAs($admin)
        ->get(route('cms.programs.show', ['program' => $program, 'tab' => 'students']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('cms/programs/show')
            ->where('tab', 'students')
            ->has('students.data', 2)
            ->where('students.total', 2)
        );
});
