<?php

namespace App\Http\Controllers;

use App\Models\CmsEnrollment;
use App\Models\CmsStudent;
use App\Models\CmsSubjectMaterial;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MyProgressController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $student = CmsStudent::with([
            'level.department',
            'program.subjects' => fn ($q) => $q
                ->where('cms_subjects.is_active', true)
                ->orderBy('cms_program_subject.study_year')
                ->orderBy('cms_subjects.semester')
                ->orderBy('cms_subjects.code'),
        ])
            ->where('user_id', $request->user()->id)
            ->first();

        $studentPayload = $student === null ? null : [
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

        $program = $student?->program;

        if ($student === null || $program === null) {
            return Inertia::render('dashboard/student/my-progress', [
                'student' => $studentPayload,
                'program' => null,
                'summary' => null,
                'plan' => [],
            ]);
        }

        $enrollments = CmsEnrollment::query()
            ->with(['grade:id,enrollment_id,total,grade_letter'])
            ->where('student_id', $student->id)
            ->whereIn('status', ['pending', 'active', 'completed'])
            ->orderByDesc('academic_year')
            ->get()
            ->groupBy('subject_id');

        $totalUnits = 0;
        $completedUnits = 0;
        $inProgressUnits = 0;
        $gradeTotals = collect();

        $plan = $program->subjects->map(function ($subject) use ($enrollments, &$totalUnits, &$completedUnits, &$inProgressUnits, &$gradeTotals): array {
            $credits = (int) $subject->credits;
            $totalUnits += $credits;

            $subjectEnrollments = $enrollments->get($subject->id, collect());
            $completed = $subjectEnrollments->firstWhere('status', 'completed');
            $active = $subjectEnrollments->firstWhere('status', 'active');
            $pending = $subjectEnrollments->firstWhere('status', 'pending');

            $progressStatus = 'remaining';
            $grade = null;

            if ($completed !== null) {
                $progressStatus = 'completed';
                $completedUnits += $credits;
                $grade = $completed->grade ? [
                    'total' => $completed->grade->total,
                    'grade_letter' => $completed->grade->grade_letter,
                ] : null;
                if ($completed->grade?->total !== null) {
                    $gradeTotals->push((float) $completed->grade->total);
                }
            } elseif ($active !== null) {
                $progressStatus = 'in_progress';
                $inProgressUnits += $credits;
                $grade = $active->grade ? [
                    'total' => $active->grade->total,
                    'grade_letter' => $active->grade->grade_letter,
                ] : null;
            } elseif ($pending !== null) {
                $progressStatus = 'pending';
            }

            return [
                'id' => $subject->id,
                'code' => $subject->code,
                'name' => $subject->name,
                'name_en' => $subject->name_en,
                'credits' => $credits,
                'has_lab' => (bool) $subject->has_lab,
                'semester' => $subject->semester,
                'study_year' => $subject->pivot?->study_year ? (int) $subject->pivot->study_year : null,
                'type' => $subject->pivot?->type ?? 'required',
                'category' => $subject->pivot?->category,
                'progress_status' => $progressStatus,
                'grade' => $grade,
            ];
        })->values()->all();

        $targetUnits = $program->total_units ? (int) $program->total_units : $totalUnits;
        $remainingUnits = max(0, $targetUnits - $completedUnits);
        $completionPercent = $targetUnits > 0 ? min(100, (int) round(($completedUnits / $targetUnits) * 100)) : 0;

        return Inertia::render('dashboard/student/my-progress', [
            'student' => $studentPayload,
            'program' => [
                'name' => $program->name,
                'name_en' => $program->name_en,
                'degree_title' => $program->degree_title,
                'degree_title_en' => $program->degree_title_en,
                'duration_years' => (int) $program->duration_years,
                'total_units' => $targetUnits,
            ],
            'summary' => [
                'total_units' => $targetUnits,
                'completed_units' => $completedUnits,
                'in_progress_units' => $inProgressUnits,
                'remaining_units' => $remainingUnits,
                'completion_percent' => $completionPercent,
                'courses_total' => count($plan),
                'courses_completed' => collect($plan)->where('progress_status', 'completed')->count(),
                'gpa' => $gradeTotals->isEmpty() ? null : round($gradeTotals->avg(), 2),
            ],
            'plan' => $plan,
        ]);
    }

    public function downloadMaterial(Request $request, CmsSubjectMaterial $material): StreamedResponse
    {
        $student = CmsStudent::where('user_id', $request->user()->id)->firstOrFail();

        $isEnrolled = CmsEnrollment::query()
            ->where('student_id', $student->id)
            ->where('subject_id', $material->subject_id)
            ->whereIn('status', ['active', 'completed'])
            ->exists();

        abort_unless($isEnrolled && $material->is_published, 403);
        abort_unless($material->type === 'file' && $material->file_path, 404);
        abort_unless(Storage::disk('local')->exists($material->file_path), 404);

        return Storage::disk('local')->download(
            $material->file_path,
            $material->file_name ?: basename($material->file_path)
        );
    }
}
