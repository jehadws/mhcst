<?php

namespace App\Services;

use App\Models\CmsGradeScale;
use App\Models\CmsSchedule;
use App\Models\CmsStudent;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

/**
 * Single source of truth for student-portal profile payloads, active-term
 * schedule scoping, and credit-weighted GPA calculations across Dashboard,
 * My Courses, My Progress, My Schedule, My Grades, My Term, and Transcript.
 */
class StudentPortalDataService
{
    public function __construct(
        private CmsAcademicSettingsService $academicSettings,
        private GradeCalculatorService $gradeCalculator,
    ) {}

    /**
     * Normalized student header payload shared by all "my studies" pages.
     *
     * @return array<string, mixed>|null
     */
    public function studentPayload(?CmsStudent $student): ?array
    {
        if ($student === null) {
            return null;
        }

        $student->loadMissing(['level.department', 'program:id,name,name_en']);

        return [
            'id' => $student->id,
            'name' => $student->name,
            'student_no' => $student->student_no,
            'status' => $student->status,
            'department' => $student->level?->department?->name,
            'department_en' => $student->level?->department?->name_en,
            'program' => $student->program === null ? null : [
                'id' => $student->program->id,
                'name' => $student->program->name,
                'name_en' => $student->program->name_en,
            ],
            'level' => $student->level === null ? null : [
                'year' => (int) $student->level->year,
                'semester_number' => $student->level->semester_number !== null ? (int) $student->level->semester_number : null,
                'section' => $student->level->section,
            ],
        ];
    }

    /**
     * Credit-weighted average percentage (0–100) across active and completed
     * graded enrollments. Falls back to unit weight 1 when credits are unset.
     */
    public function averageFromEnrollments(Collection $enrollments): ?float
    {
        $graded = $enrollments
            ->filter(fn ($enrollment) => in_array($enrollment->status, ['active', 'completed'], true) && $enrollment->grade?->total !== null);

        if ($graded->isEmpty()) {
            return null;
        }

        $weightedSum = 0.0;
        $totalCredits = 0;

        foreach ($graded as $enrollment) {
            $credits = max(1, (int) ($enrollment->subject?->credits ?? 1));
            $weightedSum += (float) $enrollment->grade->total * $credits;
            $totalCredits += $credits;
        }

        return $totalCredits > 0 ? round($weightedSum / $totalCredits, 2) : null;
    }

    /**
     * Credit-weighted 4.0 GPA points computed from the governing department's
     * cms_grade_scales table (falling back to global default).
     */
    public function gpaPointsFromEnrollments(Collection $enrollments, ?int $departmentId = null): ?float
    {
        $graded = $enrollments
            ->filter(fn ($enrollment) => in_array($enrollment->status, ['active', 'completed'], true) && $enrollment->grade?->total !== null);

        if ($graded->isEmpty()) {
            return null;
        }

        $scales = $this->gradeCalculator->gradeScaleForDepartment($departmentId)
            ->sortByDesc(fn (CmsGradeScale $s) => (float) $s->min_score);

        if ($scales->isEmpty()) {
            return null;
        }

        $weightedPoints = 0.0;
        $totalCredits = 0;

        foreach ($graded as $enrollment) {
            $score = (float) $enrollment->grade->total;
            $match = $scales->first(fn (CmsGradeScale $s) => $score >= (float) $s->min_score);
            if ($match === null) {
                continue;
            }
            $credits = max(1, (int) ($enrollment->subject?->credits ?? 1));
            $weightedPoints += (float) $match->gpa_points * $credits;
            $totalCredits += $credits;
        }

        return $totalCredits > 0 ? round($weightedPoints / $totalCredits, 2) : null;
    }

    /**
     * Student's weekly schedule scoped to the active academic term when one
     * is configured, ordered Saturday → Thursday and then by start time.
     */
    public function activeTermSchedules(?CmsStudent $student, ?string $day = null): Collection
    {
        if ($student === null || $student->level_id === null) {
            return collect();
        }

        $term = $this->academicSettings->currentTerm();
        $hasSharedPivot = Schema::hasTable('cms_schedule_level');

        return CmsSchedule::query()
            ->with(['subject:id,code,name,name_en', 'teacher:id,name', 'facility:id,name,code'])
            ->where(function ($query) use ($student, $hasSharedPivot) {
                $query->where('level_id', $student->level_id);
                if ($hasSharedPivot) {
                    $query->orWhereHas('levels', fn ($lq) => $lq->where('cms_levels.id', $student->level_id));
                }
            })
            ->when(
                ! empty($term['academic_year']) && ! empty($term['semester']),
                fn ($query) => $query
                    ->where('academic_year', $term['academic_year'])
                    ->where('semester', $term['semester'])
            )
            ->when($day !== null, fn ($query) => $query->where('day', $day))
            ->orderByRaw("CASE day WHEN 'saturday' THEN 1 WHEN 'sunday' THEN 2 WHEN 'monday' THEN 3 WHEN 'tuesday' THEN 4 WHEN 'wednesday' THEN 5 WHEN 'thursday' THEN 6 ELSE 7 END")
            ->orderBy('start_time')
            ->get();
    }
}
