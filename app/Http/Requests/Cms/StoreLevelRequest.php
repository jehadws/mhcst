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

    protected function prepareForValidation(): void
    {
        if ($this->filled('semester_number')) {
            $sem = $this->integer('semester_number');
            if ($sem >= 1 && $sem <= 12 && ! $this->filled('year')) {
                $this->merge(['year' => (int) ceil($sem / 2)]);
            }
        } elseif ($this->filled('year')) {
            $year = $this->integer('year');
            if ($year >= 1 && $year <= 4) {
                $this->merge(['semester_number' => ($year - 1) * 2 + 1]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'department_id' => ['required', Rule::exists('cms_departments', 'id')->whereNull('deleted_at')],
            'program_id' => ['nullable', Rule::exists('cms_programs', 'id')->whereNull('deleted_at')],
            'year' => ['required', 'integer', 'min:1', 'max:10'],
            'semester_number' => ['nullable', 'integer', 'min:1', 'max:12'],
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
            $semesterNumber = $this->filled('semester_number') ? (int) $this->input('semester_number') : null;
            $section = (string) $this->input('section');

            if ($programId !== null) {
                $program = CmsProgram::query()->whereKey($programId)->where('department_id', $departmentId)->first();
                if ($program === null) {
                    $validator->errors()->add('program_id', 'The selected program does not belong to this department. — البرنامج المختار لا يتبع هذا القسم.');

                    return;
                }

                if ($program->duration_years > 0 && $year > (int) $program->duration_years) {
                    $validator->errors()->add(
                        'year',
                        "Academic year cannot exceed the program duration ({$program->duration_years} years). — السنة الدراسية لا يمكن أن تتجاوز مدة البرنامج ({$program->duration_years} سنوات)."
                    );
                }

                if ($semesterNumber !== null && $program->semesters_count > 0 && $semesterNumber > (int) $program->semesters_count) {
                    $validator->errors()->add(
                        'semester_number',
                        "Semester cannot exceed the program total ({$program->semesters_count} semesters). — الفصل الدراسي لا يمكن أن يتجاوز عدد فصول البرنامج ({$program->semesters_count})."
                    );
                }
            }

            $routeLevel = $this->route('level');
            if ($routeLevel !== null) {
                $levelModel = is_object($routeLevel) ? $routeLevel : CmsLevel::find($routeLevel);
                if ($levelModel !== null) {
                    $currentCount = $levelModel->students()->count();
                    $requestedCapacity = (int) $this->input('capacity');
                    if ($requestedCapacity < $currentCount) {
                        $validator->errors()->add(
                            'capacity',
                            "Capacity ({$requestedCapacity}) cannot be less than the number of enrolled students ({$currentCount}). — لا يمكن تقليل السعة إلى ({$requestedCapacity}) لأن عدد الطلاب الحالي ({$currentCount})."
                        );
                    }
                }
            }

            // Several programs share one department, and each program can have
            // Semester 1 Group A AND Semester 2 Group A in the same year.
            $duplicate = CmsLevel::query()
                ->when(
                    $programId !== null,
                    fn ($query) => $query->where('program_id', $programId),
                    fn ($query) => $query->where('department_id', $departmentId),
                )
                ->when(
                    $semesterNumber !== null,
                    fn ($query) => $query->where('semester_number', $semesterNumber),
                    fn ($query) => $query->where('year', $year),
                )
                ->where('section', $section)
                ->when($this->route('level'), function ($query, $level) {
                    $levelId = is_object($level) ? $level->id : $level;

                    return $query->where('id', '!=', $levelId);
                })
                ->exists();

            if ($duplicate) {
                $validator->errors()->add('section', 'A level with this department, semester, and section already exists.');
            }
        });
    }
}
