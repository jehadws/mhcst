<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsDepartment;
use App\Models\CmsEnrollment;
use App\Models\CmsFieldTraining;
use App\Models\CmsGraduateOutcome;
use App\Models\CmsPartner;
use App\Models\CmsStudent;
use App\Models\CmsTeacher;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CmsPartnerController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(): Response
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        return Inertia::render('cms/partners/index', [
            'partners' => CmsPartner::with('departments:id,name')->withCount(['fieldTrainings', 'graduateOutcomes'])->orderBy('id')->get(),
            'departments' => CmsDepartment::orderBy('sort_order')->get(['id', 'name']),
            'fieldTrainings' => CmsFieldTraining::with(['enrollment.student:id,student_no,name', 'enrollment.subject:id,code,name', 'partner:id,name', 'academicSupervisor:id,name'])->latest()->get(),
            'graduateOutcomes' => CmsGraduateOutcome::with(['student:id,student_no,name', 'partner:id,name'])->latest()->get(),
            'enrollments' => CmsEnrollment::with(['student:id,student_no,name', 'subject:id,code,name'])->whereIn('status', ['active', 'completed'])->latest()->limit(200)->get(['id', 'student_id', 'subject_id', 'academic_year', 'semester']),
            'students' => CmsStudent::orderBy('name')->get(['id', 'student_no', 'name', 'status']),
            'teachers' => CmsTeacher::where('status', 'active')->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:training_provider,employer,industry,government,academic'],
            'description' => ['nullable', 'string'],
            'contact_name' => ['nullable', 'string', 'max:255'],
            'contact_phone' => ['nullable', 'string', 'max:30'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'agreement_signed_at' => ['nullable', 'date'],
            'agreement_expires_at' => ['nullable', 'date'],
            'is_active' => ['boolean'],
        ]);

        CmsPartner::create($data);

        return redirect()->back()->with('success', 'تمت إضافة الشريك بنجاح. — Partner created.');
    }

    public function destroy(CmsPartner $partner): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $partner->delete();

        return redirect()->back()->with('success', 'تم حذف الشريك. — Partner deleted.');
    }

    public function linkDepartment(Request $request, CmsPartner $partner): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $validated = $request->validate([
            'department_id' => ['required', 'integer', 'exists:cms_departments,id'],
            'scope' => ['nullable', 'string', 'max:500'],
        ]);

        $partner->departments()->syncWithoutDetaching([
            $validated['department_id'] => ['scope' => $validated['scope'] ?? null],
        ]);

        return redirect()->back()->with('success', 'تم ربط الشريك بالقسم بنجاح. — Partner linked to department.');
    }

    public function storeFieldTraining(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'enrollment_id' => ['required', 'integer', 'exists:cms_enrollments,id', 'unique:cms_field_trainings,enrollment_id'],
            'partner_id' => ['nullable', 'integer', 'exists:cms_partners,id'],
            'academic_supervisor_id' => ['nullable', 'integer', 'exists:cms_teachers,id'],
            'site_supervisor' => ['nullable', 'string', 'max:255'],
            'starts_on' => ['nullable', 'date'],
            'ends_on' => ['nullable', 'date', 'after_or_equal:starts_on'],
            'hours_completed' => ['nullable', 'integer', 'min:0', 'max:2000'],
            'status' => ['required', 'in:planned,active,completed,cancelled'],
            'evaluation_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        CmsFieldTraining::create($data);

        return redirect()->back()->with('success', 'تم تسجيل التدريب الميداني بنجاح. — Field training recorded.');
    }

    public function updateFieldTraining(Request $request, CmsFieldTraining $fieldTraining): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'status' => ['required', 'in:planned,active,completed,cancelled'],
            'hours_completed' => ['nullable', 'integer', 'min:0', 'max:2000'],
            'evaluation_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $fieldTraining->update($data);

        return redirect()->back()->with('success', 'تم تحديث التدريب الميداني. — Field training updated.');
    }

    public function storeGraduateOutcome(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'partner_id' => ['nullable', 'integer', 'exists:cms_partners,id'],
            'employer_name' => ['nullable', 'string', 'max:255'],
            'job_title' => ['nullable', 'string', 'max:255'],
            'started_on' => ['nullable', 'date'],
            'source' => ['required', 'in:department_partnership,self_reported,other'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        CmsGraduateOutcome::create($data);

        return redirect()->back()->with('success', 'تم تسجيل التوظيف بنجاح. — Graduate outcome recorded.');
    }

    public function destroyGraduateOutcome(CmsGraduateOutcome $graduateOutcome): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $graduateOutcome->delete();

        return redirect()->back()->with('success', 'تم حذف سجل التوظيف. — Graduate outcome deleted.');
    }
}
