<?php

use App\Enums\UserRole;
use App\Models\CmsActivity;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsLevel;
use App\Models\CmsPartner;
use App\Models\CmsProgram;
use App\Models\CmsResource;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsSubjectAnnouncement;
use App\Models\CmsSubjectMaterial;
use App\Models\CmsTeacher;
use App\Models\CmsTerm;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Spatie\Permission\Models\Role;

function seedRole(UserRole $role): Role
{
    return Role::firstOrCreate(['name' => $role->value, 'guard_name' => 'web']);
}

test('phase 1 public pages expose events, library, partners, contacts, study plans, and deadlines', function () {
    $this->withoutVite();

    $dept = CmsDepartment::forceCreate([
        'name' => 'الحاسوب',
        'name_en' => 'Computer Science',
        'slug' => 'cs',
        'email' => 'cs@mhcst.edu.ly',
        'phone' => '+218910000001',
        'is_active' => true,
        'sort_order' => 1,
    ]);

    $program = CmsProgram::forceCreate([
        'department_id' => $dept->id,
        'slug' => 'it-bsc',
        'name' => 'تقنية المعلومات',
        'degree_title' => 'بكالوريوس تقنية المعلومات',
        'total_units' => 12,
        'is_active' => true,
    ]);

    $subject = CmsSubject::forceCreate([
        'department_id' => $dept->id,
        'code' => 'CS101',
        'name' => 'مقدمة برمجة',
        'credits' => 3,
        'semester' => 'first',
        'is_active' => true,
    ]);

    $program->subjects()->attach($subject->id, ['type' => 'required', 'study_year' => 1]);

    CmsTeacher::forceCreate([
        'department_id' => $dept->id,
        'name' => 'Dr. Ali',
        'status' => 'active',
    ]);

    CmsActivity::forceCreate([
        'department_id' => $dept->id,
        'title' => 'Public Workshop',
        'type' => 'workshop',
        'starts_at' => now()->addDays(3),
        'is_public' => true,
    ]);
    CmsActivity::forceCreate([
        'department_id' => $dept->id,
        'title' => 'Private Meeting',
        'type' => 'other',
        'starts_at' => now()->addDays(3),
        'is_public' => false,
    ]);

    CmsResource::forceCreate([
        'department_id' => $dept->id,
        'subject_id' => $subject->id,
        'type' => 'ebook',
        'title' => 'Intro to Algorithms',
        'author' => 'CLRS',
        'url' => 'https://example.com/book',
        'is_digital' => true,
    ]);

    CmsPartner::forceCreate([
        'name' => 'Tech Corp',
        'type' => 'employer',
        'is_active' => true,
    ]);

    SiteSetting::updateOrCreate(['key' => 'cms.academic_year'], ['value' => '2026/2027', 'type' => 'text']);
    SiteSetting::updateOrCreate(['key' => 'hide_instructor_names'], ['value' => '0', 'type' => 'boolean']);

    $this->get('/')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('welcome')
        ->has('activities', 1)
        ->where('stats.programs_count', 1));

    $this->get('/events')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/events')
        ->has('activities', 1)
        ->where('activities.0.title', 'Public Workshop')
        ->where('calendar.academic_year', '2026/2027'));

    $this->get('/library')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/library')
        ->has('resources', 1)
        ->where('resources.0.title', 'Intro to Algorithms'));

    $this->get('/departments/cs')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/departments/show')
        ->has('department.programs.0.subjects', 1)
        ->has('faculty', 1));

    // Respect hide_instructor_names privacy setting on department page
    SiteSetting::updateOrCreate(['key' => 'hide_instructor_names'], ['value' => '1', 'type' => 'boolean']);
    $this->get('/departments/cs')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/departments/show')
        ->has('faculty', 0));

    $this->get('/about')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/about')
        ->has('partners', 1));

    $this->get('/contact')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/contact')
        ->has('departments', 1)
        ->where('departments.0.email', 'cs@mhcst.edu.ly'));

    $this->get('/student/register')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
        ->component('site/student/register')
        ->where('deadlines.academic_year', '2026/2027'));

    $this->get('/sitemap.xml')
        ->assertOk()
        ->assertSee('/events', false)
        ->assertSee('/library', false);
});

test('phase 2 teacher scoping, material upload/download, announcements, and student degree progress', function () {
    $this->withoutVite();
    Storage::fake('local');

    $teacherRole = seedRole(UserRole::Teacher);
    $studentRole = seedRole(UserRole::Student);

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

    // Student degree progress reflects 1 completed (3 cr), 1 in progress (3 cr), 1 remaining (3 cr)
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
