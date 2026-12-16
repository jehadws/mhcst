<?php

namespace App\Http\Controllers;

use App\Models\CmsAssessmentComponent;
use App\Models\CmsEnrollment;
use App\Models\CmsGradeAppeal;
use App\Models\CmsGradeScale;
use App\Models\CmsStudent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class MyGradesController extends Controller
{
    /**
     * The student's active and completed enrollments with their grade parts,
     * plus the overall GPA (same averaging rule as the dashboard overview).
     */
    public function __invoke(Request $request): Response
    {
        $student = CmsStudent::query()
            ->where('user_id', $request->user()->id)
            ->first();

        $grades = $student === null
            ? []
            : CmsEnrollment::query()
                ->with(['grade', 'subject:id,code,name,credits'])
                ->where('student_id', $student->id)
                ->whereIn('status', ['active', 'completed'])
                ->orderByDesc('academic_year')
                ->orderBy('semester')
                ->get()
                ->map(fn (CmsEnrollment $enrollment): array => [
                    'id' => $enrollment->id,
                    'status' => $enrollment->status,
                    'academic_year' => $enrollment->academic_year,
                    'semester' => $enrollment->semester,
                    'subject' => $enrollment->subject === null ? null : [
                        'id' => $enrollment->subject->id,
                        'code' => $enrollment->subject->code,
                        'name' => $enrollment->subject->name,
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

        $gradedTotals = collect($grades)
            ->filter(fn (array $row): bool => $row['grade'] !== null && $row['grade']['total'] !== null)
            ->pluck('grade.total');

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

        return Inertia::render('dashboard/student/my-grades', [
            'student' => $this->studentPayload($student),
            'grades' => $grades,
            'gpa' => $gradedTotals->isEmpty() ? null : round($gradedTotals->avg(), 2),
            'appeals' => $appeals,
            'assessmentComponents' => Schema::hasTable('cms_assessment_components')
                ? CmsAssessmentComponent::orderBy('sort_order')->get(['code', 'name', 'weight_percent'])
                : [],
            'gradeScale' => Schema::hasTable('cms_grade_scales')
                ? CmsGradeScale::orderBy('sort_order')->get(['letter', 'min_score', 'max_score', 'gpa_points', 'is_passing'])
                : [],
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

    /**
     * Shared student profile shape for the "my studies" pages.
     */
    private function studentPayload(?CmsStudent $student): ?array
    {
        if ($student === null) {
            return null;
        }

        return [
            'id' => $student->id,
            'name' => $student->name,
            'student_no' => $student->student_no,
            'status' => $student->status,
            'department' => $student->level?->department?->name,
            'level' => $student->level === null ? null : [
                'year' => (int) $student->level->year,
                'section' => $student->level->section,
            ],
        ];
    }
}
