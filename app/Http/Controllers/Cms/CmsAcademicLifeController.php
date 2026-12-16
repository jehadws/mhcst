<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsActivity;
use App\Models\CmsActivityParticipant;
use App\Models\CmsBrochure;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsGraduationProject;
use App\Models\CmsGraduationProjectMember;
use App\Models\CmsOfficeHour;
use App\Models\CmsProgram;
use App\Models\CmsResource;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use App\Models\CmsTerm;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CmsAcademicLifeController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(): Response
    {
        $user = auth()->user();
        $isTeacherOnly = $this->cmsAuth->isTeacher($user);
        $teacherProfile = $this->cmsAuth->teacherProfile($user);

        $officeHoursQuery = CmsOfficeHour::with(['teacher:id,name,academic_rank', 'term:id,academic_year,semester'])
            ->orderBy('teacher_id')
            ->orderBy('day');

        if ($isTeacherOnly && $teacherProfile) {
            $officeHoursQuery->where('teacher_id', $teacherProfile->id);
        }

        return Inertia::render('cms/academic-life/index', [
            'isTeacherOnly' => $isTeacherOnly,
            'teacherProfileId' => $teacherProfile?->id,
            'officeHours' => $officeHoursQuery->get(),
            'activities' => CmsActivity::with(['department:id,name', 'participants.student:id,student_no,name'])->latest('starts_at')->get(),
            'graduationProjects' => CmsGraduationProject::with(['program:id,name,project_min_units', 'term:id,academic_year,semester', 'supervisor:id,name', 'members.student:id,student_no,name'])->latest()->get(),
            'resources' => CmsResource::with(['department:id,name', 'subject:id,code,name'])->latest()->get(),
            'brochures' => CmsBrochure::with(['department:id,name', 'approvedByTeacher:id,name,academic_rank'])->latest()->get(),
            'teachers' => CmsTeacher::where('status', 'active')->orderBy('name')->get(['id', 'name', 'academic_rank']),
            'departments' => CmsDepartment::orderBy('sort_order')->get(['id', 'name']),
            'programs' => CmsProgram::orderBy('sort_order')->get(['id', 'name', 'project_min_units']),
            'subjects' => CmsSubject::orderBy('code')->get(['id', 'code', 'name']),
            'students' => CmsStudent::orderBy('name')->get(['id', 'student_no', 'name', 'program_id']),
            'terms' => CmsTerm::orderByDesc('academic_year')->get(['id', 'academic_year', 'semester', 'is_active']),
        ]);
    }

    public function storeOfficeHour(Request $request): RedirectResponse
    {
        $user = auth()->user();
        $isTeacherOnly = $this->cmsAuth->isTeacher($user);
        $teacherProfile = $this->cmsAuth->teacherProfile($user);

        if ($isTeacherOnly && ! $teacherProfile) {
            abort(403);
        }

        $data = $request->validate([
            'teacher_id' => [$isTeacherOnly ? 'nullable' : 'required', 'integer', 'exists:cms_teachers,id'],
            'term_id' => ['nullable', 'integer', 'exists:cms_terms,id'],
            'day' => ['required', 'in:saturday,sunday,monday,tuesday,wednesday,thursday,friday'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'location' => ['nullable', 'string', 'max:100'],
        ]);

        if ($isTeacherOnly) {
            $data['teacher_id'] = $teacherProfile->id;
        }

        CmsOfficeHour::create($data);

        return redirect()->back()->with('success', 'تمت إضافة الساعات المكتبية. — Office hours added.');
    }

    public function destroyOfficeHour(CmsOfficeHour $officeHour): RedirectResponse
    {
        $user = auth()->user();
        if ($this->cmsAuth->isTeacher($user)) {
            $teacher = $this->cmsAuth->teacherProfile($user);
            abort_unless($teacher && (int) $officeHour->teacher_id === (int) $teacher->id, 403);
        } else {
            $this->cmsAuth->ensureCanManage($user);
        }

        $officeHour->delete();

        return redirect()->back()->with('success', 'تم حذف الساعات المكتبية. — Office hours removed.');
    }

    public function storeActivity(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'department_id' => ['nullable', 'integer', 'exists:cms_departments,id'],
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:competition,workshop,seminar,trip,other'],
            'description' => ['nullable', 'string'],
            'location' => ['nullable', 'string', 'max:255'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_public' => ['boolean'],
        ]);

        CmsActivity::create($data + ['created_by' => auth()->id()]);

        return redirect()->back()->with('success', 'تمت إضافة النشاط العلمي بنجاح. — Activity created.');
    }

    public function addActivityParticipant(Request $request, CmsActivity $activity): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'result' => ['nullable', 'string', 'max:255'],
        ]);

        CmsActivityParticipant::updateOrCreate(
            ['activity_id' => $activity->id, 'student_id' => $data['student_id']],
            ['result' => $data['result'] ?? null]
        );

        return redirect()->back()->with('success', 'تم تسجيل مشاركة الطالب. — Participant added.');
    }

    public function storeProject(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'program_id' => ['required', 'integer', 'exists:cms_programs,id'],
            'term_id' => ['nullable', 'integer', 'exists:cms_terms,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'supervisor_id' => ['nullable', 'integer', 'exists:cms_teachers,id'],
            'status' => ['required', 'in:proposed,approved,in_progress,submitted,completed,rejected'],
            'defended_at' => ['nullable', 'date'],
        ]);

        if ($data['status'] === 'approved') {
            $data['approved_by'] = auth()->id();
        }

        CmsGraduationProject::create($data);

        return redirect()->back()->with('success', 'تم إنشاء مشروع التخرج بنجاح. — Graduation project created.');
    }

    public function addProjectMember(Request $request, CmsGraduationProject $project): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'role' => ['nullable', 'string', 'max:60'],
            'override_unit_check' => ['nullable', 'boolean'],
        ]);

        $project->loadMissing('program');
        $minUnits = (int) ($project->program?->project_min_units ?? 0);

        if ($minUnits > 0 && ! $request->boolean('override_unit_check')) {
            $passedUnits = (int) CmsEnrollment::query()
                ->where('student_id', $data['student_id'])
                ->where('status', 'completed')
                ->join('cms_subjects', 'cms_subjects.id', '=', 'cms_enrollments.subject_id')
                ->sum('cms_subjects.credits');

            if ($passedUnits < $minUnits) {
                throw ValidationException::withMessages([
                    'student_id' => "يشترط لمشروع التخرج اجتياز {$minUnits} وحدة دراسية على الأقل (المجتاز حالياً: {$passedUnits}). — Student must pass at least {$minUnits} units before graduation project (currently {$passedUnits}).",
                ]);
            }
        }

        CmsGraduationProjectMember::updateOrCreate(
            ['project_id' => $project->id, 'student_id' => $data['student_id']],
            ['role' => $data['role'] ?? null]
        );

        return redirect()->back()->with('success', 'تمت إضافة الطالب لمشروع التخرج. — Member added to project.');
    }

    public function storeResource(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'department_id' => ['nullable', 'integer', 'exists:cms_departments,id'],
            'subject_id' => ['nullable', 'integer', 'exists:cms_subjects,id'],
            'type' => ['required', 'in:textbook,reference,journal,database,ebook'],
            'title' => ['required', 'string', 'max:255'],
            'author' => ['nullable', 'string', 'max:255'],
            'isbn' => ['nullable', 'string', 'max:20'],
            'url' => ['nullable', 'url', 'max:255'],
            'is_digital' => ['boolean'],
            'is_required' => ['boolean'],
            'copies_available' => ['nullable', 'integer', 'min:0', 'max:10000'],
        ]);

        CmsResource::create($data);

        return redirect()->back()->with('success', 'تمت إضافة المرجع للمكتبة بنجاح. — Library resource added.');
    }

    public function destroyResource(CmsResource $resource): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $resource->delete();

        return redirect()->back()->with('success', 'تم حذف المرجع. — Resource deleted.');
    }

    public function storeBrochure(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'department_id' => ['required', 'integer', 'exists:cms_departments,id'],
            'academic_year' => ['required', 'string', 'max:20'],
            'edition' => ['required', 'string', 'max:30'],
            'approved_by_teacher_id' => ['nullable', 'integer', 'exists:cms_teachers,id'],
            'approved_at' => ['nullable', 'date'],
        ]);

        CmsBrochure::updateOrCreate(
            [
                'department_id' => $data['department_id'],
                'academic_year' => $data['academic_year'],
                'edition' => $data['edition'],
            ],
            [
                'approved_by_teacher_id' => $data['approved_by_teacher_id'] ?? null,
                'approved_at' => $data['approved_at'] ?? null,
                'published_at' => now(),
            ]
        );

        return redirect()->back()->with('success', 'تم اعتماد وإصدار النشرة التعريفية. — Brochure published.');
    }
}
