<?php

use App\Enums\UserRole;
use App\Models\CmsApplication;
use App\Models\CmsApplicationDocument;
use App\Models\CmsAssessmentComponent;
use App\Models\CmsBrochure;
use App\Models\CmsDepartment;
use App\Models\CmsDocumentType;
use App\Models\CmsEnrollment;
use App\Models\CmsFacility;
use App\Models\CmsFieldTraining;
use App\Models\CmsGradeAppeal;
use App\Models\CmsGradeScale;
use App\Models\CmsGraduationProject;
use App\Models\CmsLevel;
use App\Models\CmsOfficeHour;
use App\Models\CmsPartner;
use App\Models\CmsProgram;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use Database\Seeders\CollegeBrochureSeeder;
use Illuminate\Support\Facades\Mail;

test('college brochure seeder populates departments, programs, facilities, partners, documents, and grading scale idempotently', function () {
    $this->seed(CollegeBrochureSeeder::class);
    $this->seed(CollegeBrochureSeeder::class);

    expect(CmsDepartment::count())->toBe(2)
        ->and(CmsProgram::count())->toBe(4)
        ->and(CmsProgram::where('slug', 'it')->value('total_units'))->toBe(144)
        ->and(CmsProgram::where('slug', 'cybersecurity')->value('total_units'))->toBe(151)
        ->and(CmsProgram::where('slug', 'ai')->value('total_units'))->toBe(143)
        ->and(CmsFacility::count())->toBe(4)
        ->and(CmsPartner::where('name', 'شركة السلامة الدولية')->exists())->toBeTrue()
        ->and(CmsDocumentType::count())->toBe(11)
        ->and(CmsAssessmentComponent::sum('weight_percent'))->toBe(100)
        ->and(CmsAssessmentComponent::where('code', 'midterm')->value('weight_percent'))->toBe(30)
        ->and(CmsAssessmentComponent::where('code', 'coursework')->value('weight_percent'))->toBe(20)
        ->and(CmsAssessmentComponent::where('code', 'final')->value('weight_percent'))->toBe(50)
        ->and(CmsGradeScale::count())->toBe(7)
        ->and(CmsBrochure::count())->toBe(2);
});

test('admin can manage programs and attach subjects to a program study plan', function () {
    $admin = createAdminUser();
    $dept = CmsDepartment::create(['name' => 'Computer Technologies']);
    $subject = CmsSubject::create([
        'department_id' => null,
        'code' => 'GEN101',
        'name' => 'Arabic Language',
        'credits' => 2,
        'semester' => 'first',
    ]);

    $this->actingAs($admin)->post(route('cms.programs.store'), [
        'department_id' => $dept->id,
        'name' => 'شعبة تقنية المعلومات',
        'name_en' => 'Information Technology',
        'degree_title' => 'بكالوريوس في تقنية المعلومات',
        'duration_years' => 4,
        'semesters_count' => 8,
        'total_units' => 144,
        'accreditation_status' => 'accredited',
    ])->assertRedirect(route('cms.programs.index'));

    $program = CmsProgram::firstOrFail();

    $this->actingAs($admin)->post(route('cms.programs.subjects.sync', $program), [
        'subject_id' => $subject->id,
        'type' => 'required',
        'category' => 'humanities',
        'study_year' => 1,
    ])->assertRedirect();

    expect($program->subjects()->count())->toBe(1);

    $this->actingAs($admin)->get(route('cms.programs.show', $program))->assertOk();

    $this->actingAs($admin)
        ->from(route('cms.programs.show', $program))
        ->put(route('cms.programs.update', $program), [
            'department_id' => $dept->id,
            'name' => 'شعبة تقنية المعلومات',
            'name_en' => 'Information Technology',
            'degree_title' => 'بكالوريوس في تقنية المعلومات',
            'duration_years' => 4,
            'semesters_count' => 8,
            'total_units' => 140,
            'careers' => ['Software Engineer', 'Network Admin'],
            'accreditation_status' => 'accredited',
            'accepts_applications' => true,
            'is_active' => true,
        ])
        ->assertRedirect(route('cms.programs.show', $program));

    expect($program->fresh()->total_units)->toBe(140)
        ->and($program->fresh()->careers)->toBe(['Software Engineer', 'Network Admin']);

    $this->actingAs($admin)->delete(route('cms.programs.subjects.detach', [$program, $subject]))->assertRedirect();

    expect($program->subjects()->count())->toBe(0);
});

test('international and transfer applicant gets tailored document checklist and admin can verify documents', function () {
    Mail::fake();
    $this->seed(CollegeBrochureSeeder::class);

    $dept = CmsDepartment::where('slug', 'computer-technologies')->firstOrFail();
    $program = CmsProgram::where('slug', 'cybersecurity')->firstOrFail();
    $level = CmsLevel::create([
        'department_id' => $dept->id,
        'program_id' => $program->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 25,
    ]);

    $this->post(route('student.register.store'), [
        'name' => 'International Transfer',
        'email' => 'intl.transfer@test.com',
        'password' => 'Password1!',
        'password_confirmation' => 'Password1!',
        'phone' => '0911112233',
        'gender' => 'male',
        'birth_date' => '2003-04-10',
        'applicant_type' => 'transfer',
        'is_international' => true,
        'passport_no' => 'P998877',
        'previous_qualification' => 'technical_diploma',
        'department_id' => $dept->id,
        'program_id' => $program->id,
        'company' => '',
    ])->assertRedirect(route('application.status'));

    $application = CmsApplication::firstOrFail();
    expect($application->applicant_type)->toBe('transfer')
        ->and($application->is_international)->toBeTrue()
        ->and($application->program_id)->toBe($program->id)
        ->and($application->level_id)->toBeNull();

    // 5 'all' + 3 'international' + 2 'transfer' = 10 documents (excludes 'local' national_id)
    expect($application->documents()->count())->toBe(10);

    $admin = createAdminUser();
    $doc = $application->documents()->firstOrFail();

    $this->actingAs($admin)->patch(route('cms.applications.documents.update', [$application, $doc]), [
        'status' => 'verified',
        'copies_received' => 1,
        'original_received' => true,
    ])->assertRedirect();

    expect($doc->fresh()->status)->toBe('verified')
        ->and($doc->fresh()->verified_by)->toBe($admin->id);

    $this->actingAs($admin)
        ->post(route('cms.applications.accept', $application), ['level_id' => $level->id])
        ->assertRedirect();

    $student = CmsStudent::where('user_id', $application->user_id)->firstOrFail();
    expect($student->is_international)->toBeTrue()
        ->and($student->admission_type)->toBe('transfer')
        ->and(CmsApplicationDocument::where('application_id', $application->id)->where('student_id', $student->id)->count())->toBe(10);
});

test('student can submit grade appeal and admin can resolve it and record status changes', function () {
    $studentUser = createUserWithRoles([UserRole::Student->value]);
    $otherUser = createUserWithRoles([UserRole::Student->value]);
    $admin = createAdminUser();

    $dept = CmsDepartment::create(['name' => 'Safety']);
    $level = CmsLevel::create(['department_id' => $dept->id, 'year' => 1, 'section' => 'A', 'capacity' => 25]);
    $subject = CmsSubject::create(['department_id' => $dept->id, 'code' => 'OSH101', 'name' => 'Safety', 'credits' => 3, 'semester' => 'first']);
    $student = CmsStudent::create([
        'user_id' => $studentUser->id,
        'student_no' => '20260001',
        'name' => 'Test Student',
        'level_id' => $level->id,
        'enrollment_date' => now(),
        'status' => 'active',
    ]);
    $enrollment = CmsEnrollment::create([
        'student_id' => $student->id,
        'subject_id' => $subject->id,
        'academic_year' => '2026-2027',
        'semester' => 'first',
        'status' => 'active',
    ]);

    $this->actingAs($otherUser)->post(route('dashboard.grade-appeals.store'), [
        'enrollment_id' => $enrollment->id,
        'kind' => 'grade_review',
        'submitted_via' => 'registrar',
        'reason' => 'Not my enrollment',
    ])->assertNotFound();

    $this->actingAs($studentUser)->post(route('dashboard.grade-appeals.store'), [
        'enrollment_id' => $enrollment->id,
        'kind' => 'grade_review',
        'submitted_via' => 'department',
        'reason' => 'Please review my final exam score.',
    ])->assertRedirect();

    $appeal = CmsGradeAppeal::firstOrFail();
    expect($appeal->status)->toBe('submitted');

    $this->actingAs($admin)->patch(route('cms.grade-appeals.resolve', $appeal), [
        'status' => 'accepted',
        'resolution' => 'Score verified and adjusted.',
    ])->assertRedirect();

    expect($appeal->fresh()->status)->toBe('accepted')
        ->and($appeal->fresh()->resolved_by)->toBe($admin->id);

    $this->actingAs($admin)->post(route('cms.status-changes.store'), [
        'student_id' => $student->id,
        'to_status' => 'suspended',
        'effective_date' => '2026-10-15',
        'reason' => 'Approved enrollment suspension',
    ])->assertRedirect();

    expect($student->fresh()->status)->toBe('suspended');
});

test('graduation project requires minimum 100 passed units unless overridden and teacher manages own office hours', function () {
    $admin = createAdminUser();
    $teacherUser = createUserWithRoles([UserRole::Teacher->value]);
    $teacher = CmsTeacher::create(['user_id' => $teacherUser->id, 'name' => 'Dr. Advisor', 'status' => 'active']);

    $dept = CmsDepartment::create(['name' => 'CT']);
    $program = CmsProgram::create([
        'department_id' => $dept->id,
        'slug' => 'it-proj',
        'name' => 'IT',
        'degree_title' => 'B.Sc. IT',
        'project_min_units' => 100,
    ]);
    $level = CmsLevel::create(['department_id' => $dept->id, 'program_id' => $program->id, 'year' => 4, 'section' => 'A', 'capacity' => 25]);
    $student = CmsStudent::create([
        'student_no' => '20230001',
        'name' => 'Senior Student',
        'level_id' => $level->id,
        'program_id' => $program->id,
        'enrollment_date' => now(),
        'status' => 'active',
    ]);

    $this->actingAs($admin)->post(route('cms.graduation-projects.store'), [
        'program_id' => $program->id,
        'title' => 'AI Security Monitor',
        'supervisor_id' => $teacher->id,
        'status' => 'approved',
    ])->assertRedirect();

    $project = CmsGraduationProject::firstOrFail();

    $this->actingAs($admin)->post(route('cms.graduation-projects.members.store', $project), [
        'student_id' => $student->id,
    ])->assertSessionHasErrors('student_id');

    $this->actingAs($teacherUser)->post(route('cms.office-hours.store'), [
        'day' => 'sunday',
        'start_time' => '11:00',
        'end_time' => '13:00',
        'location' => 'Room 201',
    ])->assertRedirect();

    expect(CmsOfficeHour::where('teacher_id', $teacher->id)->count())->toBe(1);
});

test('admin can manage facilities, partners, field trainings, and public departments page renders brochure details', function () {
    $this->seed(CollegeBrochureSeeder::class);
    $admin = createAdminUser();

    $this->actingAs($admin)->post(route('cms.facilities.store'), [
        'type' => 'lab',
        'name' => 'معمل الشبكات والأمن السيبراني',
        'code' => 'LAB-CYB-01',
        'capacity' => 25,
        'is_active' => true,
    ])->assertRedirect();

    expect(CmsFacility::where('code', 'LAB-CYB-01')->exists())->toBeTrue();

    $dept = CmsDepartment::where('slug', 'occupational-safety-health')->firstOrFail();
    $partner = CmsPartner::where('name', 'شركة السلامة الدولية')->firstOrFail();
    $level = CmsLevel::create(['department_id' => $dept->id, 'year' => 3, 'section' => 'A', 'capacity' => 25]);
    $subject = CmsSubject::create(['department_id' => $dept->id, 'code' => 'OSH490', 'name' => 'Field Training', 'credits' => 5, 'semester' => 'first']);
    $student = CmsStudent::create(['student_no' => '20240010', 'name' => 'Trainee', 'level_id' => $level->id, 'enrollment_date' => now(), 'status' => 'active']);
    $enrollment = CmsEnrollment::create(['student_id' => $student->id, 'subject_id' => $subject->id, 'academic_year' => '2026-2027', 'semester' => 'first', 'status' => 'active']);

    $this->actingAs($admin)->post(route('cms.field-trainings.store'), [
        'enrollment_id' => $enrollment->id,
        'partner_id' => $partner->id,
        'hours_completed' => 120,
        'status' => 'active',
    ])->assertRedirect();

    expect(CmsFieldTraining::where('enrollment_id', $enrollment->id)->exists())->toBeTrue();

    $this->get('/departments')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('site/departments')
            ->has('departments', 2)
            ->has('documentChecklist', 11)
            ->has('assessmentComponents', 3)
        );
});
