<?php

use App\Models\CmsActivity;
use App\Models\CmsDepartment;
use App\Models\CmsPartner;
use App\Models\CmsProgram;
use App\Models\CmsResource;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\SiteSetting;
use Inertia\Testing\AssertableInertia;

test('public pages expose events, library, partners, contacts, study plans, and deadlines', function () {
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
