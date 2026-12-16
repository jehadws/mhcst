<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cms\UpdateGradeRequest;
use App\Models\CmsEnrollment;
use App\Models\CmsGrade;
use App\Models\CmsSubject;
use App\Services\CmsAuthorizationService;
use App\Services\CmsGradeImportService;
use App\Services\CmsGradePasteService;
use App\Services\CmsSpreadsheetService;
use App\Services\GradeLockService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CmsGradeController extends Controller
{
    public function __construct(private CmsAuthorizationService $cmsAuth) {}

    public function index(Request $request, GradeLockService $gradeLock): Response
    {
        $user = auth()->user();
        $subjects = $this->cmsAuth->isTeacher($user)
            ? $this->cmsAuth->teacherSubjects($user)
            : CmsSubject::orderBy('code')->get(['id', 'code', 'name']);

        $selectedSubjectId = (int) $request->input('subject_id', $subjects->first()?->id);

        if ($selectedSubjectId && $this->cmsAuth->isTeacher($user)) {
            $this->cmsAuth->ensureTeacherCanAccessSubject($user, $selectedSubjectId);
        }

        $enrollments = [];
        if ($selectedSubjectId) {
            $enrollments = CmsEnrollment::with(['student', 'grade'])
                ->where('subject_id', $selectedSubjectId)
                ->where('status', 'active')
                ->get();
        }

        return Inertia::render('cms/grades/index', [
            'subjects' => $subjects,
            'selectedSubjectId' => $selectedSubjectId,
            'enrollments' => $enrollments,
            'gradesLocked' => $gradeLock->isLocked(),
            'canEditGrades' => $gradeLock->canEditGrades($user),
            'gradeDeadline' => $gradeLock->settings()['grade_entry_deadline'],
        ]);
    }

    public function update(UpdateGradeRequest $request, GradeLockService $gradeLock)
    {
        if (! $gradeLock->canEditGrades(auth()->user())) {
            return redirect()->back()->withErrors(['grades' => $gradeLock->lockMessage() ?? __('cms.grades.locked')]);
        }

        // Policy guard (CmsGradePolicy::write): managers everywhere, teachers
        // only for enrollments in their own subjects. A missing enrollment
        // denies, matching the legacy 403 (not 404) answer.
        $enrollment = CmsEnrollment::find((int) $request->input('enrollment_id'));
        $this->authorize('write', [CmsGrade::class, $enrollment]);

        $data = $request->validated();
        $enrollmentId = $data['enrollment_id'];

        $grade = CmsGrade::firstOrNew(['enrollment_id' => $enrollmentId]);

        foreach (['midterm', 'final', 'assignments', 'projects', 'participation'] as $key) {
            if (array_key_exists($key, $data) && $data[$key] !== null && $data[$key] !== '') {
                $grade->{$key} = $data[$key];
            }
        }

        if ($request->filled('_expected_updated_at')) {
            request()->attributes->set(
                'expected_grade_updated_at',
                $request->input('_expected_updated_at')
            );
        }

        $grade->entered_by = auth()->id();
        $grade->entered_at = now();
        $grade->save();

        return redirect()->back()->with('success', 'Grade updated successfully.');
    }

    public function bulkUpdate(Request $request, GradeLockService $gradeLock)
    {
        if (! $gradeLock->canEditGrades(auth()->user())) {
            return redirect()->back()->withErrors(['grades' => $gradeLock->lockMessage() ?? __('cms.grades.locked')]);
        }

        $request->validate([
            'grades' => ['required', 'array'],
            'grades.*.enrollment_id' => ['required', 'exists:cms_enrollments,id'],
            'grades.*.midterm' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'grades.*.final' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'grades.*.assignments' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'grades.*.projects' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'grades.*.participation' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        $user = auth()->user();

        foreach ($request->input('grades') as $item) {
            if (! $this->cmsAuth->teacherCanAccessEnrollment($user, (int) $item['enrollment_id'])) {
                continue;
            }

            $grade = CmsGrade::firstOrNew(['enrollment_id' => $item['enrollment_id']]);

            foreach (['midterm', 'final', 'assignments', 'projects', 'participation'] as $key) {
                if (array_key_exists($key, $item) && $item[$key] !== null && $item[$key] !== '') {
                    $grade->{$key} = $item[$key];
                }
            }

            // Reset per row: without this, one row's expected timestamp would
            // leak into the next row's optimistic-lock check.
            request()->attributes->set('expected_grade_updated_at', $item['_updated_at'] ?? null);

            $grade->entered_by = auth()->id();
            $grade->entered_at = now();
            $grade->save();
        }

        return redirect()->back()->with('success', 'Grades updated in bulk successfully.');
    }

    /**
     * Parses pasted TSV (Excel/Sheets clipboard) grade data into rows matched
     * against the subject's active enrollments. Read-only: the client applies
     * the result to the grade sheet and saves through the normal bulk update.
     */
    public function parsePaste(Request $request)
    {
        $request->validate([
            'subject_id' => ['required', 'integer', 'exists:cms_subjects,id'],
            'paste' => ['required', 'string', 'max:20000'],
        ]);

        $user = auth()->user();
        $this->cmsAuth->ensureTeacherCanAccessSubject($user, (int) $request->input('subject_id'));

        $enrollments = CmsEnrollment::with(['student', 'grade'])
            ->where('subject_id', $request->integer('subject_id'))
            ->where('status', 'active')
            ->get();

        return response()->json(
            app(CmsGradePasteService::class)->parse($request->input('paste'), $enrollments)
        );
    }

    public function export(Request $request)
    {
        $format = $request->input('format', 'xlsx');
        $title = $request->input('title', 'كشف درجات المواد');

        $query = CmsEnrollment::with(['student', 'subject', 'grade'])->where('status', 'active');
        $this->cmsAuth->scopeEnrollmentsForUser($query, auth()->user());

        if ($request->filled('subject_id')) {
            $query->where('subject_id', $request->subject_id);
        }

        $enrollments = $query->get();

        if ($format === 'pdf') {
            return view('cms.exports.grades', [
                'enrollments' => $enrollments,
                'title' => $title,
                'exportedAt' => now(),
            ]);
        }

        return CmsSpreadsheetService::downloadXlsx(
            'grades-export-'.now()->format('Ymd-His').'.xlsx',
            $title,
            ['رقم القيد', 'اسم الطالب', 'رمز المادة', 'اسم المادة', 'النصفي (30%)', 'النهائي (50%)', 'الواجبات (10%)', 'المشاريع والمعمل (5%)', 'المشاركة (5%)', 'المجموع', 'التقدير'],
            $enrollments->map(fn (CmsEnrollment $enrollment) => [
                $enrollment->student?->student_no ?? '',
                $enrollment->student?->name ?? '',
                $enrollment->subject?->code ?? '',
                $enrollment->subject?->name ?? '',
                $enrollment->grade?->midterm ?? '',
                $enrollment->grade?->final ?? '',
                $enrollment->grade?->assignments ?? '',
                $enrollment->grade?->projects ?? '',
                $enrollment->grade?->participation ?? '',
                $enrollment->grade?->total ?? '',
                $enrollment->grade?->grade_letter ?? '',
            ])->all()
        );
    }

    public function import(Request $request, GradeLockService $gradeLock)
    {
        $this->authorize('manage', CmsGrade::class);

        if (! $gradeLock->canEditGrades(auth()->user())) {
            return redirect()->back()
                ->withErrors(['grades' => $gradeLock->lockMessage() ?? __('cms.grades.locked')]);
        }

        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
        ]);

        $service = app(CmsGradeImportService::class);
        $result = $service->import(
            $request->file('file'),
            auth()->user()
        );

        return redirect()->back()
            ->with('success', "تم تحديث درجات {$result['updated']} قيد من الملف.")
            ->with('import_errors', $result['errors']);
    }

    public function importTemplate()
    {
        return CmsSpreadsheetService::downloadXlsx(
            'grades-import-template.xlsx',
            'قالب استيراد الدرجات',
            CmsGradeImportService::HEADERS,
            [[
                '2026-0001',
                'CS101',
                now()->year.'-'.(now()->year + 1),
                'first',
                90,
                85,
                100,
                95,
                100,
            ]]
        );
    }
}
