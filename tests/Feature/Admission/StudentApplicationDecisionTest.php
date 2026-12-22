<?php

use App\Enums\UserRole;
use App\Mail\CmsNotificationMail;
use App\Models\CmsApplication;
use App\Models\CmsApplicationDocument;
use App\Models\CmsDepartment;
use App\Models\CmsDocumentType;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Spatie\Permission\Models\Role;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function decisionDeptAndLevel(): array
{
    $department = CmsDepartment::create(['name' => 'Decision Dept', 'description' => 'Application decision testing']);
    $program = CmsProgram::create([
        'department_id' => $department->id,
        'slug' => 'decision-program-'.$department->id,
        'name' => 'Decision Program',
        'degree_title' => 'B.Sc. Decision',
    ]);
    $level = CmsLevel::create([
        'department_id' => $department->id,
        'program_id' => $program->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 30,
    ]);

    return [$department, $level];
}

function decisionPayload(int $departmentId, int $levelId, array $overrides = []): array
{
    return array_merge([
        'name' => 'Dina Documents',
        'email' => 'docs.applicant@test.com',
        'password' => 'Password1!',
        'password_confirmation' => 'Password1!',
        'phone' => '0912345678',
        'gender' => 'female',
        'birth_date' => '2002-05-05',
        'city' => 'Tripoli',
        'department_id' => $departmentId,
        'program_id' => CmsLevel::whereKey($levelId)->value('program_id'),
        'company' => '',
    ], $overrides);
}

function decisionRequiredType(array $overrides = []): CmsDocumentType
{
    return CmsDocumentType::create(array_merge([
        'code' => 'secondary_certificate',
        'name' => 'أصل الشهادة الثانوية',
        'applies_to' => 'all',
        'is_required' => true,
        'must_be_original' => true,
        'copies_required' => 1,
        'requires_expiry' => false,
        'sort_order' => 0,
        'is_active' => true,
    ], $overrides));
}

// ─── Registration checklist ──────────────────────────────────────────────────

test('registration lists required documents and submits without uploads', function () {
    Mail::fake();
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    [$department, $level] = decisionDeptAndLevel();
    $documentType = decisionRequiredType();

    $this->get(route('student.register'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('site/student/register', false)
            ->where('documentChecklist.0.id', $documentType->id)
            ->where('documentChecklist.0.name', $documentType->name)
            ->where('documentChecklist.0.is_required', true)
        );

    $this->post(route('student.register.store'), decisionPayload($department->id, $level->id))
        ->assertRedirect(route('application.status'));

    $applicant = User::where('email', 'docs.applicant@test.com')->firstOrFail();
    $application = CmsApplication::where('user_id', $applicant->id)->firstOrFail();
    $document = CmsApplicationDocument::query()->where('application_id', $application->id)->firstOrFail();

    expect($application->status)->toBe('submitted')
        ->and($application->program_id)->toBe($level->program_id)
        ->and($application->level_id)->toBeNull()
        ->and($document->document_type_id)->toBe($documentType->id)
        ->and($document->status)->toBe('pending')
        ->and($document->file_path)->toBeNull();
});

// ─── Decision emails ─────────────────────────────────────────────────────────

test('acceptance emails the applicant a generated password and login link', function () {
    Mail::fake();
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    [$department, $level] = decisionDeptAndLevel();

    $this->post(route('student.register.store'), decisionPayload($department->id, $level->id))
        ->assertRedirect(route('application.status'));

    $applicant = User::where('email', 'docs.applicant@test.com')->firstOrFail();
    $application = CmsApplication::where('user_id', $applicant->id)->firstOrFail();
    $originalPassword = $applicant->password;

    $this->actingAs(createAdminUser())
        ->post(route('cms.applications.accept', $application), [
            'level_id' => $level->id,
            'generate_password' => true,
        ])
        ->assertRedirect();

    $applicant->refresh();

    expect($applicant->password)->not->toBe($originalPassword)
        ->and($applicant->must_change_password)->toBeTrue();

    $student = CmsStudent::where('user_id', $applicant->id)->firstOrFail();
    expect($application->fresh()->level_id)->toBe($level->id)
        ->and($application->fresh()->program_id)->toBe($level->program_id)
        ->and($student->level_id)->toBe($level->id)
        ->and($student->program_id)->toBe($level->program_id);

    Mail::assertQueued(CmsNotificationMail::class, function (CmsNotificationMail $mail) use ($applicant) {
        return $mail->hasTo($applicant->email)
            && str_contains($mail->body, 'كلمة المرور المؤقتة:')
            && str_contains($mail->body, 'رابط الدخول:')
            && str_contains($mail->body, route('login'));
    });
});

test('acceptance requires selecting a year/section and rejects a level from another program', function () {
    Mail::fake();
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    [$department, $level] = decisionDeptAndLevel();

    $otherProgram = CmsProgram::create([
        'department_id' => $department->id,
        'slug' => 'decision-other-program',
        'name' => 'Other Decision Program',
        'degree_title' => 'B.Sc. Other',
    ]);
    $otherLevel = CmsLevel::create([
        'department_id' => $department->id,
        'program_id' => $otherProgram->id,
        'year' => 1,
        'section' => 'B',
        'capacity' => 30,
    ]);

    $this->post(route('student.register.store'), decisionPayload($department->id, $level->id))
        ->assertRedirect(route('application.status'));

    $applicant = User::where('email', 'docs.applicant@test.com')->firstOrFail();
    $application = CmsApplication::where('user_id', $applicant->id)->firstOrFail();
    $admin = createAdminUser();

    // No level selected yet.
    $this->actingAs($admin)
        ->post(route('cms.applications.accept', $application))
        ->assertInvalid('level_id');

    // Level from a different program.
    $this->actingAs($admin)
        ->post(route('cms.applications.accept', $application), ['level_id' => $otherLevel->id])
        ->assertInvalid('level_id');

    expect($application->fresh()->status)->toBe('submitted')
        ->and(CmsStudent::where('user_id', $applicant->id)->exists())->toBeFalse();

    // The level belonging to the applicant's program succeeds.
    $this->actingAs($admin)
        ->post(route('cms.applications.accept', $application), ['level_id' => $level->id])
        ->assertRedirect();

    expect($application->fresh()->status)->toBe('accepted')
        ->and($application->fresh()->level_id)->toBe($level->id);
});

test('rejection emails the applicant the admin supplied reason', function () {
    Mail::fake();
    Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    [$department, $level] = decisionDeptAndLevel();

    $this->post(route('student.register.store'), decisionPayload($department->id, $level->id))
        ->assertRedirect(route('application.status'));

    $applicant = User::where('email', 'docs.applicant@test.com')->firstOrFail();
    $application = CmsApplication::where('user_id', $applicant->id)->firstOrFail();
    $reason = 'المستندات المطلوبة غير مكتملة — شهادة الميلاد مفقودة.';

    $this->actingAs(createAdminUser())
        ->post(route('cms.applications.reject', $application), ['rejected_reason' => $reason])
        ->assertRedirect();

    Mail::assertQueued(CmsNotificationMail::class, function (CmsNotificationMail $mail) use ($applicant, $reason) {
        return $mail->hasTo($applicant->email)
            && str_contains($mail->body, $reason);
    });
});
