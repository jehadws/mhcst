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
        'level_id' => $level->id,
        'company' => '',
    ])->assertRedirect(route('application.status'));

    $application = CmsApplication::firstOrFail();
    expect($application->program_id)->toBe($program->id);

    $admin = createAdminUser();
    $this->actingAs($admin)->post(route('cms.applications.accept', $application))->assertRedirect();

    $application->refresh();
    $student = CmsStudent::where('user_id', $application->user_id)->firstOrFail();

    expect($application->status)->toBe('accepted')
        ->and($application->reviewed_by)->toBe($admin->id)
        ->and($student->program_id)->toBe($program->id);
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
