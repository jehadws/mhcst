<?php

namespace App\Http\Controllers;

use App\Models\CmsAssessmentComponent;
use App\Models\CmsEnrollment;
use App\Models\CmsGradeAppeal;
use App\Models\CmsGradeScale;
use App\Models\CmsStudent;
use App\Services\GradeCalculatorService;
use App\Services\StudentPortalDataService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class MyGradesController extends Controller
{
    public function __construct(
        private StudentPortalDataService $studentPortal,
        private GradeCalculatorService $gradeCalculator,
    ) {}

    /**
     * The student's active and completed enrollments with their grade parts,
     * plus the overall average (shared with Dashboard, Progress, and Transcript).
     */
    public function __invoke(Request $request): Response
    {
        $student = CmsStudent::query()
            ->where('user_id', $request->user()->id)
            ->first();

        $enrollmentModels = $student === null
            ? collect()
            : CmsEnrollment::query()
                ->with(['grade', 'subject:id,code,name,name_en,credits'])
                ->where('student_id', $student->id)
                ->whereIn('status', ['active', 'completed'])
                ->orderByDesc('academic_year')
                ->orderBy('semester')
                ->get();

        $grades = $enrollmentModels
            ->map(fn (CmsEnrollment $enrollment): array => [
                'id' => $enrollment->id,
                'status' => $enrollment->status,
                'academic_year' => $enrollment->academic_year,
                'semester' => $enrollment->semester,
                'subject' => $enrollment->subject === null ? null : [
                    'id' => $enrollment->subject->id,
                    'code' => $enrollment->subject->code,
                    'name' => $enrollment->subject->name,
                    'name_en' => $enrollment->subject->name_en,
                    'credits' => (int) $enrollment->subject->credits,
                ],
                'grade' => $enrollment->grade === null ? null : [
                    'midterm' => $enrollment->grade->midterm,
                    'final' => $enrollment->grade->final,
                    'assignments' => $enrollment->grade->assignments,
                    'projects' => $enrollment->grade->projects,
                    'participation' => $enrollment->grade->participation,
                    'total' => $enrollment->grade->total,
                    'grade_letter' => $enrollment->grade->grade_letter,
                    'entered_at' => $enrollment->grade->entered_at?->toDateString(),
                ],
            ])
            ->all();

        $gpa = $this->studentPortal->averageFromEnrollments($enrollmentModels);

        $appeals = $student !== null && Schema::hasTable('cms_grade_appeals')
            ? CmsGradeAppeal::query()
                ->with('enrollment.subject:id,code,name')
                ->where('student_id', $student->id)
                ->latest()
                ->get()
                ->map(fn (CmsGradeAppeal $appeal) => [
                    'id' => $appeal->id,
                    'enrollment_id' => $appeal->enrollment_id,
                    'subject' => $appeal->enrollment?->subject?->name,
                    'subject_code' => $appeal->enrollment?->subject?->code,
                    'kind' => $appeal->kind,
                    'submitted_via' => $appeal->submitted_via,
                    'reason' => $appeal->reason,
                    'status' => $appeal->status,
                    'resolution' => $appeal->resolution,
                    'created_at' => $appeal->created_at?->toDateString(),
                ])
                ->all()
            : [];

        $departmentId = $student?->level?->department_id;

        return Inertia::render('dashboard/student/my-grades', [
            'student' => $this->studentPortal->studentPayload($student),
            'grades' => $grades,
            'gpa' => $gpa,
            'appeals' => $appeals,
            'assessmentComponents' => $this->gradeCalculator
                ->assessmentComponentsForDepartment($departmentId)
                ->map(fn (CmsAssessmentComponent $c) => $c->only(['code', 'name', 'weight_percent']))
                ->values(),
            'gradeScale' => $this->gradeCalculator
                ->gradeScaleForDepartment($departmentId)
                ->map(fn (CmsGradeScale $s) => $s->only(['letter', 'min_score', 'max_score', 'gpa_points', 'is_passing']))
                ->values(),
        ]);
    }

    public function storeAppeal(Request $request): RedirectResponse
    {
        $student = CmsStudent::query()
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $validated = $request->validate([
            'enrollment_id' => ['required', 'integer', 'exists:cms_enrollments,id'],
            'kind' => ['required', 'in:grade_review,grievance'],
            'submitted_via' => ['required', 'in:registrar,department'],
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        $enrollment = CmsEnrollment::query()
            ->where('id', $validated['enrollment_id'])
            ->where('student_id', $student->id)
            ->firstOrFail();

        CmsGradeAppeal::create([
            'student_id' => $student->id,
            'enrollment_id' => $enrollment->id,
            'kind' => $validated['kind'],
            'submitted_via' => $validated['submitted_via'],
            'reason' => $validated['reason'],
            'status' => 'submitted',
        ]);

        return redirect()->back()->with('success', 'تم إرسال طلب المراجعة / التظلم بنجاح. — Grade appeal submitted.');
    }
}
