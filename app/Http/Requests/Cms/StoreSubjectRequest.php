<?php

namespace App\Http\Requests\Cms;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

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
        ];
    }
}
