<?php

namespace App\Http\Requests\Cms;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $subjectId = $this->route('subject')?->id;

        return [
            // NULL = college-wide (shared) subject; programs pick it up through their study plan.
            'department_id' => ['nullable', Rule::exists('cms_departments', 'id')->whereNull('deleted_at')],
            'code' => ['required', 'string', 'max:50', 'unique:cms_subjects,code,'.$subjectId],
            'name' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'credits' => ['required', 'integer', 'min:1', 'max:10'],
            'theory_hours' => ['nullable', 'integer', 'min:0', 'max:20'],
            'practical_hours' => ['nullable', 'integer', 'min:0', 'max:20'],
            'has_lab' => ['required', 'boolean'],
            'semester' => ['required', 'in:first,second,summer'],
            'instruction_language' => ['nullable', 'in:ar,en,both'],
            'is_active' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
            'prerequisite_ids' => ['nullable', 'array'],
            'prerequisite_ids.*' => ['integer', 'distinct', Rule::exists('cms_subjects', 'id')->whereNull('deleted_at')],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty() || ! $this->has('practical_hours')) {
                return;
            }

            $practicalHours = (int) ($this->input('practical_hours') ?? 0);
            $hasLab = $this->boolean('has_lab');

            if ($hasLab && $practicalHours === 0) {
                $validator->errors()->add(
                    'practical_hours',
                    'A subject with a lab must have at least 1 practical hour. — المادة التي تحتوي على معمل يجب أن يكون لها ساعة عملية واحدة على الأقل.'
                );
            } elseif (! $hasLab && $practicalHours > 0) {
                $validator->errors()->add(
                    'practical_hours',
                    'A theoretical-only subject cannot have practical hours. — المادة النظرية فقط لا يمكن أن تحتوي على ساعات عملية.'
                );
            }

            $subjectId = $this->route('subject')?->id;
            $prereqIds = array_map('intval', $this->input('prerequisite_ids', []));

            if ($subjectId && $prereqIds !== []) {
                if (in_array($subjectId, $prereqIds, true)) {
                    $validator->errors()->add(
                        'prerequisite_ids',
                        'A subject cannot be a prerequisite of itself. — لا يمكن أن تكون المادة متطلباً سابقاً لنفسها.'
                    );

                    return;
                }

                // Prevent circular prerequisite chains (e.g. A -> B -> A).
                $visited = [];
                $stack = $prereqIds;
                while ($stack !== []) {
                    $current = array_pop($stack);
                    if ($current === $subjectId) {
                        $validator->errors()->add(
                            'prerequisite_ids',
                            'Circular prerequisite dependency detected. — يوجد تعارض دائري في المتطلبات السابقة للمادة.'
                        );

                        return;
                    }
                    if (isset($visited[$current])) {
                        continue;
                    }
                    $visited[$current] = true;
                    $parents = DB::table('cms_subject_prerequisites')
                        ->where('subject_id', $current)
                        ->pluck('prerequisite_subject_id')
                        ->all();
                    foreach ($parents as $parentId) {
                        $stack[] = (int) $parentId;
                    }
                }
            }
        });
    }
}
