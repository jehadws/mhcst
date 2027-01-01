<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsAssessmentComponent;
use App\Models\CmsGradeScale;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CmsGradingRuleController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'department_id' => ['nullable', 'integer', Rule::exists('cms_departments', 'id')->whereNull('deleted_at')],
            'components' => ['required', 'array', 'min:1'],
            'components.*.code' => ['required', 'string', 'max:40', 'alpha_dash'],
            'components.*.name' => ['required', 'string', 'max:120'],
            'components.*.weight_percent' => ['required', 'integer', 'min:0', 'max:100'],
            'components.*.max_score' => ['nullable', 'numeric', 'min:1', 'max:1000'],
            'scales' => ['required', 'array', 'min:1'],
            'scales.*.letter' => ['required', 'string', 'max:10'],
            'scales.*.min_score' => ['required', 'numeric', 'min:0', 'max:100'],
            'scales.*.max_score' => ['required', 'numeric', 'min:0', 'max:100'],
            'scales.*.gpa_points' => ['required', 'numeric', 'min:0', 'max:4'],
            'scales.*.is_passing' => ['required', 'boolean'],
        ]);

        $weightSum = collect($data['components'])->sum(fn (array $row) => (int) $row['weight_percent']);
        if ($weightSum !== 100) {
            throw ValidationException::withMessages([
                'components' => "يجب أن يكون مجموع أوزان التقييم 100% (المجموع الحالي: {$weightSum}%). — Assessment weights must total 100% (currently {$weightSum}%).",
            ]);
        }

        $codes = collect($data['components'])->pluck('code')->map(fn (string $c) => strtolower($c));
        if ($codes->count() !== $codes->unique()->count()) {
            throw ValidationException::withMessages([
                'components' => 'رموز عناصر التقييم يجب أن تكون فريدة. — Assessment component codes must be unique.',
            ]);
        }

        $letters = collect($data['scales'])->pluck('letter')->map(fn (string $l) => strtoupper(trim($l)));
        if ($letters->count() !== $letters->unique()->count()) {
            throw ValidationException::withMessages([
                'scales' => 'رموز التقديرات يجب أن تكون فريدة. — Grade scale letters must be unique.',
            ]);
        }

        $sortedScales = collect($data['scales'])
            ->map(function (array $row): array {
                $min = (float) $row['min_score'];
                $max = (float) $row['max_score'];
                if ($min > $max) {
                    throw ValidationException::withMessages([
                        'scales' => "الحد الأدنى أكبر من الحد الأعلى للتقدير {$row['letter']}. — Min score cannot exceed max score for grade {$row['letter']}.",
                    ]);
                }

                return [
                    'letter' => strtoupper(trim($row['letter'])),
                    'min_score' => $min,
                    'max_score' => $max,
                    'gpa_points' => (float) $row['gpa_points'],
                    'is_passing' => (bool) $row['is_passing'],
                ];
            })
            ->sortByDesc('min_score')
            ->values();

        for ($i = 0; $i < $sortedScales->count() - 1; $i++) {
            $higher = $sortedScales[$i];
            $lower = $sortedScales[$i + 1];
            if ($lower['max_score'] >= $higher['min_score']) {
                throw ValidationException::withMessages([
                    'scales' => "يوجد تداخل بين نطاق التقدير {$lower['letter']} و{$higher['letter']}. — Grade scale ranges overlap between {$lower['letter']} and {$higher['letter']}.",
                ]);
            }
        }

        $departmentId = $data['department_id'] ?? null;

        DB::transaction(function () use ($departmentId, $data, $sortedScales) {
            CmsAssessmentComponent::query()
                ->where('department_id', $departmentId)
                ->delete();

            foreach (array_values($data['components']) as $index => $component) {
                CmsAssessmentComponent::create([
                    'department_id' => $departmentId,
                    'code' => strtolower($component['code']),
                    'name' => $component['name'],
                    'weight_percent' => (int) $component['weight_percent'],
                    'max_score' => (float) ($component['max_score'] ?? 100),
                    'sort_order' => $index + 1,
                ]);
            }

            CmsGradeScale::query()
                ->where('department_id', $departmentId)
                ->delete();

            foreach ($sortedScales as $index => $scale) {
                CmsGradeScale::create([
                    'department_id' => $departmentId,
                    'letter' => $scale['letter'],
                    'min_score' => $scale['min_score'],
                    'max_score' => $scale['max_score'],
                    'gpa_points' => $scale['gpa_points'],
                    'is_passing' => $scale['is_passing'],
                    'sort_order' => $index + 1,
                ]);
            }
        });

        return redirect()->back()->with('success', 'تم حفظ قواعد التقييم وسلم التقديرات بنجاح. — Grading rules saved.');
    }

    public function destroy(int $department): RedirectResponse
    {
        DB::transaction(function () use ($department) {
            CmsAssessmentComponent::query()->where('department_id', $department)->delete();
            CmsGradeScale::query()->where('department_id', $department)->delete();
        });

        return redirect()->back()->with('success', 'تمت إعادة القسم إلى الإعداد العام للكلية. — Department reset to college default grading rules.');
    }
}
