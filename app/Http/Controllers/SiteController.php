<?php

namespace App\Http\Controllers;

use App\Models\Banner;
use App\Models\BlogPost;
use App\Models\CmsActivity;
use App\Models\CmsAssessmentComponent;
use App\Models\CmsDepartment;
use App\Models\CmsDocumentType;
use App\Models\CmsFacility;
use App\Models\CmsPartner;
use App\Models\CmsProgram;
use App\Models\CmsResource;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use App\Models\CmsTeacher;
use App\Models\Faq;
use App\Models\Lead;
use App\Models\SiteSetting;
use App\Models\Testimonial;
use App\Services\CmsAcademicSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class SiteController extends Controller
{
    public function home(): Response
    {
        $banners = Banner::where('is_active', true)->orderBy('sort_order')->get();
        $departments = CmsDepartment::with([
            'programs' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order'),
        ])->withCount(['students', 'subjects'])->where('is_active', true)->orderBy('sort_order')->get();
        $faqs = Faq::where('is_published', true)->orderBy('sort_order')->get();
        $testimonials = Testimonial::where('is_published', true)->get();
        $posts = BlogPost::with('author')
            ->where('status', 'published')
            ->latest('published_at')
            ->limit(4)
            ->get();

        $stats = [
            'students_count' => CmsStudent::count(),
            'teachers_count' => CmsTeacher::count(),
            'departments_count' => CmsDepartment::count(),
            'programs_count' => Schema::hasTable('cms_programs') ? CmsProgram::where('is_active', true)->count() : 0,
        ];

        $partners = Schema::hasTable('cms_partners')
            ? CmsPartner::where('is_active', true)->get(['id', 'name', 'name_en', 'type', 'description'])
            : [];

        $facilities = Schema::hasTable('cms_facilities')
            ? CmsFacility::where('is_active', true)->get(['id', 'department_id', 'type', 'name', 'code', 'capacity', 'description'])
            : [];

        $activities = Schema::hasTable('cms_activities')
            ? CmsActivity::query()
                ->with('department:id,name,name_en')
                ->where('is_public', true)
                ->where('starts_at', '>=', now()->startOfDay())
                ->orderBy('starts_at')
                ->limit(4)
                ->get(['id', 'department_id', 'title', 'type', 'description', 'location', 'starts_at', 'ends_at'])
            : [];

        return Inertia::render('welcome', [
            'banners' => $banners,
            'departments' => $departments,
            'faqs' => $faqs,
            'testimonials' => $testimonials,
            'posts' => $posts,
            'stats' => $stats,
            'partners' => $partners,
            'facilities' => $facilities,
            'activities' => $activities,
        ]);
    }

    public function departments(): Response
    {
        $hideInstructorNames = (bool) SiteSetting::get('hide_instructor_names', false);

        // When names are hidden, load only the head relation's id so teacher
        // names never reach the client; the UI shows a localized placeholder.
        $with = [
            'levels',
            $hideInstructorNames ? 'head:id' : 'head:id,name,academic_rank',
            'programs' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order'),
        ];

        if (Schema::hasTable('cms_facilities')) {
            $with['facilities'] = fn ($q) => $q->where('is_active', true);
        }
        if (Schema::hasTable('cms_partners')) {
            $with['partners'] = fn ($q) => $q->where('is_active', true);
        }

        $departments = CmsDepartment::with($with)
            ->withCount(['students', 'subjects'])
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $documentChecklist = Schema::hasTable('cms_document_types')
            ? CmsDocumentType::where('is_active', true)->orderBy('sort_order')->get()
            : [];

        $assessmentComponents = Schema::hasTable('cms_assessment_components')
            ? CmsAssessmentComponent::query()
                ->when(Schema::hasColumn('cms_assessment_components', 'department_id'), fn ($q) => $q->whereNull('department_id'))
                ->orderBy('sort_order')
                ->get()
            : [];

        return Inertia::render('site/departments', [
            'departments' => $departments,
            'documentChecklist' => $documentChecklist,
            'assessmentComponents' => $assessmentComponents,
        ]);
    }

    public function departmentShow(string $department): Response
    {
        $hideInstructorNames = (bool) SiteSetting::get('hide_instructor_names', false);

        $with = [
            'levels',
            $hideInstructorNames ? 'head:id' : 'head:id,name,academic_rank',
            'programs' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order')->with([
                'subjects' => fn ($sq) => $sq->where('cms_subjects.is_active', true)->orderBy('cms_program_subject.study_year')->orderBy('cms_subjects.semester')->orderBy('cms_subjects.code'),
            ]),
        ];

        if (Schema::hasTable('cms_facilities')) {
            $with['facilities'] = fn ($q) => $q->where('is_active', true);
        }
        if (Schema::hasTable('cms_partners')) {
            $with['partners'] = fn ($q) => $q->where('is_active', true);
        }

        $record = CmsDepartment::with($with)
            ->withCount(['students', 'subjects'])
            ->where('is_active', true)
            ->where(function ($query) use ($department) {
                $query->where('slug', $department);
                if (ctype_digit($department)) {
                    $query->orWhere('id', (int) $department);
                }
            })
            ->firstOrFail();

        $faculty = [];
        if (! $hideInstructorNames) {
            $faculty = CmsTeacher::query()
                ->where('status', 'active')
                ->where(function ($q) use ($record) {
                    $q->where('department_id', $record->id)
                        ->orWhereHas('schedules.subject', fn ($sq) => $sq->where('department_id', $record->id));
                })
                ->orderBy('name')
                ->get(['id', 'name', 'academic_rank', 'specialization', 'qualification', 'email']);
        }

        $otherDepartments = CmsDepartment::query()
            ->where('is_active', true)
            ->where('id', '!=', $record->id)
            ->withCount(['subjects'])
            ->with(['programs' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order')->select('id', 'department_id', 'name', 'name_en')])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'name_en', 'slug', 'description', 'vision', 'image']);

        return Inertia::render('site/departments/show', [
            'department' => $record,
            'faculty' => $faculty,
            'otherDepartments' => $otherDepartments,
        ]);
    }

    public function teachers(): Response
    {
        $showTeachersPage = (bool) SiteSetting::get('show_teachers_page', false);
        $hideInstructorNames = (bool) SiteSetting::get('hide_instructor_names', false);

        // The faculty directory is opt-in and only exists while instructor
        // names are public.
        abort_unless($showTeachersPage && ! $hideInstructorNames, 404);

        // List active teachers who currently teach; their departments are
        // derived from the subjects they teach through the timetable.
        $teachers = CmsTeacher::query()
            ->where('status', 'active')
            ->whereHas('schedules.subject')
            ->with('schedules.subject.department:id,name')
            ->get()
            ->map(function (CmsTeacher $teacher) {
                $departments = $teacher->schedules
                    ->map(fn (CmsSchedule $schedule) => $schedule->subject?->department)
                    ->filter()
                    ->unique('id')
                    ->values()
                    ->map(fn (CmsDepartment $department) => [
                        'id' => $department->id,
                        'name' => $department->name,
                    ]);

                return [
                    'id' => $teacher->id,
                    'name' => $teacher->name,
                    'specialization' => $teacher->specialization,
                    'qualification' => $teacher->qualification,
                    'departments' => $departments,
                ];
            })
            ->filter(fn (array $teacher) => $teacher['departments']->isNotEmpty())
            ->values();

        return Inertia::render('site/teachers', [
            'teachers' => $teachers,
        ]);
    }

    public function about(): Response
    {
        $testimonials = Testimonial::where('is_published', true)->get();
        $aboutContent = SiteSetting::get('about_page');
        $activities = Schema::hasTable('cms_activities')
            ? CmsActivity::where('is_public', true)->orderBy('starts_at')->limit(6)->get(['id', 'title', 'type', 'description', 'location', 'starts_at'])
            : [];
        $partners = Schema::hasTable('cms_partners')
            ? CmsPartner::where('is_active', true)->orderBy('name')->get(['id', 'name', 'name_en', 'type', 'description'])
            : [];

        return Inertia::render('site/about', [
            'testimonials' => $testimonials,
            'aboutContent' => $aboutContent,
            'activities' => $activities,
            'partners' => $partners,
        ]);
    }

    public function events(CmsAcademicSettingsService $academicSettings): Response
    {
        $activities = Schema::hasTable('cms_activities')
            ? CmsActivity::query()
                ->with('department:id,name,name_en,slug')
                ->where('is_public', true)
                ->orderBy('starts_at')
                ->get(['id', 'department_id', 'title', 'type', 'description', 'location', 'starts_at', 'ends_at'])
            : [];

        $settings = $academicSettings->settings();

        return Inertia::render('site/events', [
            'activities' => $activities,
            'calendar' => [
                'academic_year' => $settings['academic_year'],
                'current_semester' => $settings['current_semester'],
                'admission_is_open' => $settings['admission_is_open'],
                'admission_opens_at' => $settings['admission_opens_at'],
                'admission_closes_at' => $settings['admission_closes_at'],
                'registration_starts_at' => $settings['registration_starts_at'],
                'registration_ends_at' => $settings['registration_ends_at'],
                'add_drop_deadline' => $settings['add_drop_deadline'],
                'classes_start_at' => $settings['classes_start_at'] ?? null,
                'classes_end_at' => $settings['classes_end_at'] ?? null,
                'midterm_starts_at' => $settings['midterm_starts_at'] ?? null,
                'final_exams_start_at' => $settings['final_exams_start_at'] ?? null,
                'grades_due_at' => $settings['grades_due_at'] ?? null,
            ],
        ]);
    }

    public function library(): Response
    {
        $resources = Schema::hasTable('cms_resources')
            ? CmsResource::query()
                ->with(['department:id,name,name_en', 'subject:id,code,name,name_en'])
                ->orderBy('title')
                ->get(['id', 'department_id', 'subject_id', 'type', 'title', 'author', 'isbn', 'url', 'is_digital', 'is_required', 'copies_available'])
            : [];

        $departments = CmsDepartment::where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name', 'name_en']);

        return Inertia::render('site/library', [
            'resources' => $resources,
            'departments' => $departments,
        ]);
    }

    public function faq(): Response
    {
        $faqs = Faq::where('is_published', true)->get();

        return Inertia::render('site/faq', [
            'faqs' => $faqs,
        ]);
    }

    public function contact(): Response
    {
        $departments = CmsDepartment::where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name', 'name_en', 'slug', 'email', 'phone', 'address']);
        $faqs = Faq::where('is_published', true)->get();

        return Inertia::render('site/contact', [
            'departments' => $departments,
            'faqs' => $faqs,
        ]);
    }

    public function contactStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'nullable|string|max:50',
            'subject' => 'nullable|string|max:255',
            'message' => 'required|string|max:2000',
        ]);

        Lead::create([
            ...$validated,
            'type' => 'contact',
            'status' => 'new',
        ]);

        $adminEmail = SiteSetting::where('key', 'contact_email')->value('value') ?: 'info@mhcst.edu.ly';

        try {
            Mail::raw(
                "New contact message from {$validated['name']} ({$validated['email']}):\n\n".
                'Phone: '.($validated['phone'] ?? 'N/A')."\n".
                'Subject: '.($validated['subject'] ?? 'N/A')."\n\n".
                "Message:\n{$validated['message']}",
                function ($message) use ($adminEmail, $validated) {
                    $message->to($adminEmail)
                        ->subject('Contact Message: '.($validated['subject'] ?? 'Website Inquiry'))
                        ->replyTo(filter_var($validated['email'], FILTER_VALIDATE_EMAIL) ?: $adminEmail, $validated['name']);
                }
            );
        } catch (\Throwable $e) {
            // Silence mail error if SMTP not configured in development
        }

        return back()->with('success', 'تم ارسال رسالتك بنجاح! سنقوم بالتواصل معك في أقرب وقت.');
    }
}
