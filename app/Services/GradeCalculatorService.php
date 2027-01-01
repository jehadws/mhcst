<?php

namespace App\Services;

use App\Models\CmsAssessmentComponent;
use App\Models\CmsGrade;
use App\Models\CmsGradeScale;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

class GradeCalculatorService
{
    public const WEIGHTS = [
        'midterm' => 0.30,
        'final' => 0.50,
        'assignments' => 0.10,
        'projects' => 0.05,
        'participation' => 0.05,
    ];

    /**
     * Resolve the department ID governing a grade's calculation rules.
     */
    public function departmentIdForGrade(CmsGrade $grade): ?int
    {
        if (! $grade->enrollment_id) {
            return null;
        }

        $enrollment = $grade->relationLoaded('enrollment')
            ? $grade->enrollment
            : $grade->enrollment()->with(['subject:id,department_id', 'student.level:id,department_id'])->first();

        if (! $enrollment) {
            return null;
        }

        $deptId = $enrollment->subject?->department_id
            ?? $enrollment->student?->level?->department_id;

        return $deptId !== null ? (int) $deptId : null;
    }

    /**
     * Return assessment weights for a department (department override first,
     * then global default where department_id IS NULL, else fallback constant).
     *
     * @return array<string, float>
     */
    public function weightsForDepartment(?int $departmentId = null): array
    {
        $components = $this->assessmentComponentsForDepartment($departmentId);

        if ($components->isEmpty()) {
            return static::WEIGHTS;
        }

        $byCode = $components->keyBy(fn (CmsAssessmentComponent $c) => strtolower($c->code));

        $midterm = (float) ($byCode->get('midterm')?->weight_percent ?? 0) / 100;
        $final = (float) ($byCode->get('final')?->weight_percent ?? 0) / 100;

        if ($byCode->has('assignments') || $byCode->has('projects') || $byCode->has('participation')) {
            $assignments = (float) ($byCode->get('assignments')?->weight_percent ?? 0) / 100;
            $projects = (float) ($byCode->get('projects')?->weight_percent ?? 0) / 100;
            $participation = (float) ($byCode->get('participation')?->weight_percent ?? 0) / 100;
        } else {
            // Split the combined `coursework` weight across the 3 coursework columns
            // in the standard 2 : 1 : 1 ratio (matching 10 / 5 / 5 of 20%).
            $coursework = (float) ($byCode->get('coursework')?->weight_percent ?? 0) / 100;
            $assignments = $coursework * 0.50;
            $projects = $coursework * 0.25;
            $participation = $coursework * 0.25;
        }

        return [
            'midterm' => $midterm,
            'final' => $final,
            'assignments' => $assignments,
            'projects' => $projects,
            'participation' => $participation,
        ];
    }

    /**
     * Fetch the active assessment component rows for a department, falling back
     * to global defaults (department_id IS NULL).
     *
     * @return Collection<int, CmsAssessmentComponent>
     */
    public function assessmentComponentsForDepartment(?int $departmentId = null): Collection
    {
        if (! Schema::hasTable('cms_assessment_components')) {
            return collect();
        }

        if ($departmentId !== null && Schema::hasColumn('cms_assessment_components', 'department_id')) {
            $deptRows = CmsAssessmentComponent::query()
                ->where('department_id', $departmentId)
                ->orderBy('sort_order')
                ->get();

            if ($deptRows->isNotEmpty()) {
                return $deptRows;
            }
        }

        return CmsAssessmentComponent::query()
            ->when(
                Schema::hasColumn('cms_assessment_components', 'department_id'),
                fn ($q) => $q->whereNull('department_id')
            )
            ->orderBy('sort_order')
            ->get();
    }

    /**
     * Fetch the active grade scale rows for a department, falling back to
     * global defaults (department_id IS NULL).
     *
     * @return Collection<int, CmsGradeScale>
     */
    public function gradeScaleForDepartment(?int $departmentId = null): Collection
    {
        if (! Schema::hasTable('cms_grade_scales')) {
            return collect();
        }

        if ($departmentId !== null && Schema::hasColumn('cms_grade_scales', 'department_id')) {
            $deptRows = CmsGradeScale::query()
                ->where('department_id', $departmentId)
                ->orderBy('sort_order')
                ->get();

            if ($deptRows->isNotEmpty()) {
                return $deptRows;
            }
        }

        return CmsGradeScale::query()
            ->when(
                Schema::hasColumn('cms_grade_scales', 'department_id'),
                fn ($q) => $q->whereNull('department_id')
            )
            ->orderBy('sort_order')
            ->get();
    }

    public function calculateTotal(CmsGrade $grade, ?int $departmentId = null): float
    {
        $weights = $this->weightsForDepartment($departmentId ?? $this->departmentIdForGrade($grade));

        $midterm = (float) ($grade->midterm ?? 0);
        $final = (float) ($grade->final ?? 0);
        $assignments = (float) ($grade->assignments ?? 0);
        $projects = (float) ($grade->projects ?? 0);
        $participation = (float) ($grade->participation ?? 0);

        $total = ($midterm * $weights['midterm'])
            + ($final * $weights['final'])
            + ($assignments * $weights['assignments'])
            + ($projects * $weights['projects'])
            + ($participation * $weights['participation']);

        return round($total, 2);
    }

    public function gradeLetter(float $total, ?int $departmentId = null): string
    {
        $scales = $this->gradeScaleForDepartment($departmentId);

        if ($scales->isNotEmpty()) {
            $match = $scales
                ->sortByDesc(fn (CmsGradeScale $s) => (float) $s->min_score)
                ->first(fn (CmsGradeScale $s) => $total >= (float) $s->min_score);

            if ($match !== null) {
                return $match->letter;
            }
        }

        if ($total >= 90) {
            return 'A';
        }
        if ($total >= 85) {
            return 'B+';
        }
        if ($total >= 80) {
            return 'B';
        }
        if ($total >= 75) {
            return 'C+';
        }
        if ($total >= 70) {
            return 'C';
        }
        if ($total >= 65) {
            return 'D';
        }

        return 'F';
    }
}
