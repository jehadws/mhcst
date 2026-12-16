<?php

namespace App\Http\Requests\Cms;

use App\Models\CmsLevel;
use App\Models\CmsProgram;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreLevelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'department_id' => ['required', 'exists:cms_departments,id'],
            'program_id' => ['nullable', Rule::exists('cms_programs', 'id')->whereNull('deleted_at')],
            'year' => ['required', 'integer', 'min:1', 'max:10'],
            'section' => ['required', 'string', 'max:10'],
            'capacity' => ['required', 'integer', 'min:1', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $departmentId = (int) $this->input('department_id');
            $programId = $this->filled('program_id') ? (int) $this->input('program_id') : null;
            $year = (int) $this->input('year');
            $section = (string) $this->input('section');

            if ($programId !== null
                && ! CmsProgram::query()->whereKey($programId)->where('department_id', $departmentId)->exists()) {
                $validator->errors()->add('program_id', 'The selected program does not belong to this department.');

                return;
            }

            // Several programs share one department, so with a program the
            // year/section pair only has to be unique inside that program.
            $duplicate = CmsLevel::query()
                ->when(
                    $programId !== null,
                    fn ($query) => $query->where('program_id', $programId),
                    fn ($query) => $query->where('department_id', $departmentId),
                )
                ->where('year', $year)
                ->where('section', $section)
                ->when($this->route('level'), function ($query, $level) {
                    $levelId = is_object($level) ? $level->id : $level;

                    return $query->where('id', '!=', $levelId);
                })
                ->exists();

            if ($duplicate) {
                $validator->errors()->add('section', 'A level with this department, year, and section already exists.');
            }
        });
    }
}
