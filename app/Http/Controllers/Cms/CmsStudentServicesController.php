<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsConductCase;
use App\Models\CmsEnrollment;
use App\Models\CmsGradeAppeal;
use App\Models\CmsStudent;
use App\Models\CmsStudentStatusChange;
use App\Models\CmsStudentSupportRecord;
use App\Models\CmsSubject;
use App\Models\CmsTerm;
use App\Models\CmsTransferCredit;
use App\Services\CmsAuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CmsStudentServicesController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(): Response
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        return Inertia::render('cms/student-services/index', [
            'gradeAppeals' => CmsGradeAppeal::with(['student:id,student_no,name', 'enrollment.subject:id,code,name', 'resolvedBy:id,name'])->latest()->get(),
            'conductCases' => CmsConductCase::with(['student:id,student_no,name', 'decidedBy:id,name'])->latest()->get(),
            'supportRecords' => CmsStudentSupportRecord::with(['student:id,student_no,name', 'handledBy:id,name'])->latest()->get(),
            'statusChanges' => CmsStudentStatusChange::with(['student:id,student_no,name', 'term:id,academic_year,semester', 'decidedBy:id,name'])->latest()->get(),
            'transferCredits' => CmsTransferCredit::with(['student:id,student_no,name', 'subject:id,code,name,credits', 'reviewedBy:id,name'])->latest()->get(),
            'students' => CmsStudent::orderBy('name')->get(['id', 'student_no', 'name', 'status']),
            'enrollments' => CmsEnrollment::with(['student:id,student_no,name', 'subject:id,code,name'])->whereIn('status', ['active', 'completed'])->latest()->limit(200)->get(['id', 'student_id', 'subject_id', 'academic_year', 'semester']),
            'subjects' => CmsSubject::orderBy('code')->get(['id', 'code', 'name', 'credits']),
            'terms' => CmsTerm::orderByDesc('academic_year')->get(['id', 'academic_year', 'semester', 'is_active']),
        ]);
    }

    public function resolveAppeal(Request $request, CmsGradeAppeal $appeal): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'status' => ['required', 'in:submitted,under_review,accepted,rejected'],
            'resolution' => ['nullable', 'string', 'max:2000'],
        ]);

        $resolved = in_array($data['status'], ['accepted', 'rejected'], true);

        $appeal->update([
            'status' => $data['status'],
            'resolution' => $data['resolution'] ?? $appeal->resolution,
            'resolved_by' => $resolved ? auth()->id() : $appeal->resolved_by,
            'resolved_at' => $resolved ? now() : $appeal->resolved_at,
        ]);

        return redirect()->back()->with('success', 'تم تحديث طلب التظلم بنجاح. — Appeal updated.');
    }

    public function storeConductCase(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'type' => ['required', 'in:academic_integrity,behavior,attendance,other'],
            'description' => ['required', 'string', 'max:2000'],
            'incident_date' => ['nullable', 'date'],
        ]);

        CmsConductCase::create($data + ['status' => 'open']);

        return redirect()->back()->with('success', 'تم تسجيل الحالة السلوكية. — Conduct case opened.');
    }

    public function decideConductCase(Request $request, CmsConductCase $conductCase): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'status' => ['required', 'in:open,decided,dismissed'],
            'decision' => ['nullable', 'string', 'max:2000'],
        ]);

        $decided = in_array($data['status'], ['decided', 'dismissed'], true);

        $conductCase->update([
            'status' => $data['status'],
            'decision' => $data['decision'] ?? null,
            'decided_by' => $decided ? auth()->id() : null,
            'decided_at' => $decided ? now() : null,
        ]);

        return redirect()->back()->with('success', 'تم تحديث قرار الحالة السلوكية. — Conduct case updated.');
    }

    public function storeSupportRecord(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'type' => ['required', 'in:excellence_program,remedial_program,accommodation,health_service,counseling'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'opened_at' => ['required', 'date'],
            'closed_at' => ['nullable', 'date', 'after_or_equal:opened_at'],
        ]);

        CmsStudentSupportRecord::create($data + ['handled_by' => auth()->id()]);

        return redirect()->back()->with('success', 'تمت إضافة سجل الرعاية الطلابية. — Support record created.');
    }

    public function storeStatusChange(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'term_id' => ['nullable', 'integer', 'exists:cms_terms,id'],
            'to_status' => ['required', 'in:active,suspended,graduated,withdrawn'],
            'reason' => ['nullable', 'string', 'max:2000'],
            'effective_date' => ['required', 'date'],
        ]);

        DB::transaction(function () use ($data) {
            $student = CmsStudent::query()->lockForUpdate()->findOrFail($data['student_id']);
            $fromStatus = $student->status;

            CmsStudentStatusChange::create([
                'student_id' => $student->id,
                'term_id' => $data['term_id'] ?? null,
                'from_status' => $fromStatus,
                'to_status' => $data['to_status'],
                'reason' => $data['reason'] ?? null,
                'effective_date' => $data['effective_date'],
                'decided_by' => auth()->id(),
            ]);

            $updates = ['status' => $data['to_status']];
            if ($data['to_status'] === 'graduated') {
                $updates['graduated_at'] = $data['effective_date'];
                $updates['graduation_term_id'] = $data['term_id'] ?? $student->graduation_term_id;
            }
            $student->update($updates);
        });

        return redirect()->back()->with('success', 'تم تسجيل تغيير حالة الطالب وتحديث ملفه. — Student status change recorded.');
    }

    public function storeTransferCredit(Request $request): RedirectResponse
    {
        $this->cmsAuth->ensureCanManage(auth()->user());

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:cms_students,id'],
            'subject_id' => ['required', 'integer', 'exists:cms_subjects,id'],
            'source_institution' => ['required', 'string', 'max:255'],
            'source_course_name' => ['required', 'string', 'max:255'],
            'source_credits' => ['nullable', 'integer', 'min:1', 'max:12'],
            'source_grade' => ['nullable', 'string', 'max:20'],
            'credits_awarded' => ['required', 'integer', 'min:0', 'max:12'],
            'status' => ['required', 'in:pending,approved,rejected'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        CmsTransferCredit::updateOrCreate(
            ['student_id' => $data['student_id'], 'subject_id' => $data['subject_id']],
            [
                ...$data,
                'reviewed_by' => $data['status'] !== 'pending' ? auth()->id() : null,
                'reviewed_at' => $data['status'] !== 'pending' ? now() : null,
            ]
        );

        return redirect()->back()->with('success', 'تم تسجيل معادلة المقرر بنجاح. — Transfer credit saved.');
    }
}
