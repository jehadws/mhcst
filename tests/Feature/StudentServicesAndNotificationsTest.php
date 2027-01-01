<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsDocumentRequest;
use App\Models\CmsEnrollment;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\CmsTerm;
use App\Models\User;
use App\Models\UserNotification;
use Inertia\Testing\AssertableInertia;
use Spatie\Permission\Models\Role;

test('in-app notifications, digital id card, and document request queue work end-to-end', function () {
    $this->withoutVite();

    $adminRole = Role::firstOrCreate(['name' => UserRole::Admin->value, 'guard_name' => 'web']);
    $teacherRole = Role::firstOrCreate(['name' => UserRole::Teacher->value, 'guard_name' => 'web']);
    $studentRole = Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    $dept = CmsDepartment::forceCreate(['name' => 'CS', 'is_active' => true]);
    $program = CmsProgram::forceCreate([
        'department_id' => $dept->id,
        'slug' => 'cs-bsc',
        'name' => 'CS BSc',
        'degree_title' => 'BSc CS',
        'is_active' => true,
    ]);
    $level = CmsLevel::forceCreate([
        'department_id' => $dept->id,
        'program_id' => $program->id,
        'year' => 1,
        'section' => 'A',
        'capacity' => 25,
    ]);
    $term = CmsTerm::forceCreate([
        'academic_year' => '2026/2027',
        'semester' => 'first',
        'is_active' => true,
    ]);
    $subject = CmsSubject::forceCreate([
        'department_id' => $dept->id,
        'code' => 'CS101',
        'name' => 'Programming I',
        'credits' => 3,
        'semester' => 'first',
        'is_active' => true,
    ]);

    $adminUser = User::factory()->create(['is_active' => true]);
    $adminUser->assignRole($adminRole);

    $teacherUser = User::factory()->create(['is_active' => true]);
    $teacherUser->assignRole($teacherRole);
    $teacher = CmsTeacher::forceCreate([
        'user_id' => $teacherUser->id,
        'department_id' => $dept->id,
        'name' => 'Dr. One',
        'status' => 'active',
    ]);
    CmsSchedule::forceCreate([
        'subject_id' => $subject->id,
        'teacher_id' => $teacher->id,
        'level_id' => $level->id,
        'term_id' => $term->id,
        'academic_year' => '2026/2027',
        'semester' => 'first',
        'day' => 'sunday',
        'start_time' => '09:00',
        'end_time' => '10:30',
        'type' => 'lecture',
    ]);

    $studentUser = User::factory()->create(['is_active' => true]);
    $studentUser->assignRole($studentRole);
    $student = CmsStudent::forceCreate([
        'user_id' => $studentUser->id,
        'level_id' => $level->id,
        'program_id' => $program->id,
        'student_no' => '20269999',
        'name' => 'Ali Test',
        'enrollment_date' => now()->toDateString(),
        'status' => 'active',
    ]);

    CmsEnrollment::forceCreate([
        'student_id' => $student->id,
        'subject_id' => $subject->id,
        'term_id' => $term->id,
        'academic_year' => '2026/2027',
        'semester' => 'first',
        'status' => 'active',
    ]);

    // Student can view own digital ID card
    $this->actingAs($studentUser)
        ->get('/dashboard/my-id-card')
        ->assertOk()
        ->assertSee('20269999', false)
        ->assertSee('Ali Test', false);

    // Non-student cannot access student digital ID card
    $this->actingAs($teacherUser)
        ->get('/dashboard/my-id-card')
        ->assertForbidden();

    // Posting a subject announcement notifies enrolled student in-app
    $this->actingAs($teacherUser)
        ->post('/cms/announcements', [
            'subject_id' => $subject->id,
            'title' => 'Lab Tomorrow',
            'body' => 'Bring your laptop.',
            'priority' => 'important',
            'pinned' => false,
        ])
        ->assertRedirect();

    $this->actingAs($studentUser)
        ->getJson('/dashboard/notifications')
        ->assertOk()
        ->assertJsonPath('unread_count', 1)
        ->assertJsonPath('notifications.0.type', 'announcement');

    // Student submits an official document request
    $this->actingAs($studentUser)
        ->post('/dashboard/document-requests', [
            'type' => 'enrollment_letter',
            'notes' => 'For scholarship application',
        ])
        ->assertRedirect();

    $docRequest = CmsDocumentRequest::firstOrFail();

    $this->actingAs($studentUser)
        ->get('/dashboard/document-requests')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('dashboard/student/document-requests')
            ->has('requests', 1));

    // Teacher cannot access admin document request queue
    $this->actingAs($teacherUser)
        ->get('/cms/document-requests')
        ->assertForbidden();

    // Admin sees and marks document request ready -> notifies student
    $this->actingAs($adminUser)
        ->get('/cms/document-requests')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('cms/document-requests/index')
            ->has('requests.data', 1));

    $this->actingAs($adminUser)
        ->patch("/cms/document-requests/{$docRequest->id}", [
            'status' => 'ready',
            'admin_notes' => 'Pick up at Room 102',
        ])
        ->assertRedirect();

    expect($docRequest->fresh()->status)->toBe('ready');
    expect($docRequest->fresh()->ready_at)->not->toBeNull();

    // Student now has 2 unread notifications; mark one read, then mark all read
    $notification = UserNotification::where('user_id', $studentUser->id)->where('type', 'document_request')->firstOrFail();

    $this->actingAs($studentUser)
        ->postJson("/dashboard/notifications/{$notification->id}/read")
        ->assertOk()
        ->assertJsonPath('unread_count', 1);

    // Other users cannot mark someone else's notification read
    $this->actingAs($teacherUser)
        ->postJson("/dashboard/notifications/{$notification->id}/read")
        ->assertForbidden();

    $this->actingAs($studentUser)
        ->postJson('/dashboard/notifications/read-all')
        ->assertOk()
        ->assertJsonPath('unread_count', 0);
});
