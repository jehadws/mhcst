<?php

use App\Enums\UserRole;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsSubjectAnnouncement;
use App\Models\CmsSubjectMaterial;
use App\Models\CmsTeacher;
use App\Models\CmsTerm;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Spatie\Permission\Models\Role;

test('teacher scoping, material upload and download, announcements, and student degree progress work', function () {
    $this->withoutVite();
    Storage::fake('local');

    $teacherRole = Role::firstOrCreate(['name' => UserRole::Teacher->value, 'guard_name' => 'web']);
    $studentRole = Role::firstOrCreate(['name' => UserRole::Student->value, 'guard_name' => 'web']);

    $dept = CmsDepartment::forceCreate(['name' => 'CS', 'is_active' => true]);
    $program = CmsProgram::forceCreate([
        'department_id' => $dept->id,
        'slug' => 'cs-bsc',
        'name' => 'CS BSc',
        'degree_title' => 'BSc CS',
        'total_units' => 9,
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

    $s1 = CmsSubject::forceCreate(['department_id' => $dept->id, 'code' => 'CS101', 'name' => 'Programming I', 'credits' => 3, 'semester' => 'first', 'is_active' => true]);
    $s2 = CmsSubject::forceCreate(['department_id' => $dept->id, 'code' => 'CS102', 'name' => 'Databases', 'credits' => 3, 'semester' => 'first', 'is_active' => true]);
    $s3 = CmsSubject::forceCreate(['department_id' => $dept->id, 'code' => 'CS103', 'name' => 'Networks', 'credits' => 3, 'semester' => 'second', 'is_active' => true]);

    $program->subjects()->attach([
        $s1->id => ['type' => 'required', 'study_year' => 1],
        $s2->id => ['type' => 'required', 'study_year' => 1],
        $s3->id => ['type' => 'required', 'study_year' => 1],
    ]);

    $teacherUser = User::factory()->create(['is_active' => true]);
    $teacherUser->assignRole($teacherRole);
    $teacher = CmsTeacher::forceCreate(['user_id' => $teacherUser->id, 'department_id' => $dept->id, 'name' => 'Prof One', 'status' => 'active']);

    CmsSchedule::forceCreate([
        'subject_id' => $s1->id,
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
        'student_no' => '20260001',
        'name' => 'Student One',
        'enrollment_date' => now()->toDateString(),
        'status' => 'active',
    ]);

    $e1 = CmsEnrollment::forceCreate([
        'student_id' => $student->id,
        'subject_id' => $s1->id,
        'term_id' => $term->id,
        'academic_year' => '2026/2027',
        'semester' => 'first',
        'status' => 'completed',
    ]);
    CmsGrade::forceCreate([
        'enrollment_id' => $e1->id,
        'midterm' => 88,
        'final' => 88,
        'assignments' => 88,
        'projects' => 88,
        'participation' => 88,
    ]);

    CmsEnrollment::forceCreate([
        'student_id' => $student->id,
        'subject_id' => $s2->id,
        'term_id' => $term->id,
        'academic_year' => '2026/2027',
        'semester' => 'first',
        'status' => 'active',
    ]);

    // Teacher can upload material for own subject (s1)
    $this->actingAs($teacherUser)
        ->post('/cms/materials', [
            'subject_id' => $s1->id,
            'title' => 'Week 1 Slides',
            'type' => 'file',
            'file' => UploadedFile::fake()->create('week1.pdf', 120, 'application/pdf'),
            'is_published' => true,
        ])
        ->assertRedirect();

    $material = CmsSubjectMaterial::firstOrFail();
    Storage::disk('local')->assertExists($material->file_path);

    // Teacher cannot upload material for unassigned subject (s2)
    $this->actingAs($teacherUser)
        ->post('/cms/materials', [
            'subject_id' => $s2->id,
            'title' => 'Unauthorized',
            'type' => 'link',
            'external_url' => 'https://example.com',
        ])
        ->assertForbidden();

    // Teacher can post an announcement for s1
    $this->actingAs($teacherUser)
        ->post('/cms/announcements', [
            'subject_id' => $s1->id,
            'title' => 'Exam Moved',
            'body' => 'Moved to Wednesday.',
            'priority' => 'important',
            'pinned' => true,
        ])
        ->assertRedirect();

    $announcement = CmsSubjectAnnouncement::firstOrFail();

    // Enrolled student sees material & announcement and can download file
    $this->actingAs($studentUser)
        ->get('/dashboard/my-courses')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('dashboard/student/my-courses')
            ->has("materialsBySubject.{$s1->id}", 1)
            ->has("announcementsBySubject.{$s1->id}", 1));

    $this->actingAs($studentUser)
        ->get('/dashboard/my-term')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('dashboard/student/my-term')
            ->has('subjectAnnouncements', 1)
            ->where("materialCounts.{$s1->id}", 1));

    $this->actingAs($studentUser)
        ->get("/dashboard/materials/{$material->id}/download")
        ->assertOk();

    // Hidden material returns 403 to student
    $this->actingAs($teacherUser)->patch("/cms/materials/{$material->id}/toggle")->assertRedirect();
    $this->actingAs($studentUser)
        ->get("/dashboard/materials/{$material->id}/download")
        ->assertForbidden();

    // Student degree progress reflects 1 completed (3 cr), 1 in progress (3 cr), 6 remaining to complete
    $this->actingAs($studentUser)
        ->get('/dashboard/my-progress')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('dashboard/student/my-progress')
            ->where('summary.total_units', 9)
            ->where('summary.completed_units', 3)
            ->where('summary.in_progress_units', 3)
            ->where('summary.remaining_units', 6)
            ->where('summary.completion_percent', 33)
            ->where('summary.gpa', 88));

    // Cleanup works cleanly
    $this->actingAs($teacherUser)->delete("/cms/announcements/{$announcement->id}")->assertRedirect();
    $this->actingAs($teacherUser)->delete("/cms/materials/{$material->id}")->assertRedirect();
    Storage::disk('local')->assertMissing($material->file_path);
});
