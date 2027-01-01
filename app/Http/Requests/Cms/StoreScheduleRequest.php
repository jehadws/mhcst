<?php

namespace App\Http\Requests\Cms;

use App\Models\CmsFacility;
use App\Models\CmsLevel;
use App\Models\CmsSubject;
use App\Models\CmsTeacher;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'subject_id' => ['required', Rule::exists('cms_subjects', 'id')->whereNull('deleted_at')],
            'teacher_id' => ['nullable', Rule::exists('cms_teachers', 'id')->whereNull('deleted_at')],
            'level_id' => ['required', Rule::exists('cms_levels', 'id')->whereNull('deleted_at')],
            'shared_level_ids' => ['nullable', 'array'],
            'shared_level_ids.*' => ['integer', 'distinct', Rule::exists('cms_levels', 'id')->whereNull('deleted_at')],
            'facility_id' => ['nullable', Rule::exists('cms_facilities', 'id')->whereNull('deleted_at')],
            'day' => ['required', 'in:saturday,sunday,monday,tuesday,wednesday,thursday,friday'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'room' => ['nullable', 'string', 'max:50'],
            'type' => ['required', 'in:lecture,lab,seminar'],
            'academic_year' => ['required', 'string', 'max:20'],
            'semester' => ['required', 'in:first,second,summer'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $subject = CmsSubject::find($this->integer('subject_id'));
            $level = CmsLevel::find($this->integer('level_id'));

            if ($subject && ! $subject->is_active) {
                $validator->errors()->add('subject_id', 'Inactive subjects cannot be scheduled. — لا يمكن جدولة مادة غير نشطة.');
            }

            if ($subject && $level && $subject->department_id !== null && (int) $subject->department_id !== (int) $level->department_id) {
                $validator->errors()->add(
                    'subject_id',
                    'This subject belongs to a different department than the selected group. — هذه المادة تتبع قسماً مختلفاً عن قسم المجموعة الدراسية.'
                );
            }

            $sharedLevelIds = array_filter(
                array_map('intval', $this->input('shared_level_ids', [])),
                fn (int $id) => $id !== $this->integer('level_id')
            );
            if ($subject && $subject->department_id !== null && $sharedLevelIds !== []) {
                $mismatched = CmsLevel::whereIn('id', $sharedLevelIds)
                    ->where('department_id', '!=', $subject->department_id)
                    ->exists();
                if ($mismatched) {
                    $validator->errors()->add(
                        'shared_level_ids',
                        'Department-specific subjects can only be shared with cohorts in the same department. — المواد التخصصية يمكن مشاركتها مع دفعات نفس القسم فقط.'
                    );
                }
            }

            if ($this->filled('teacher_id')) {
                $teacher = CmsTeacher::find($this->integer('teacher_id'));
                if ($teacher && $teacher->status !== 'active') {
                    $validator->errors()->add('teacher_id', 'Only active faculty members can be assigned to schedules. — لا يمكن تعيين أستاذ غير نشط في الجدول.');
                }
            }

            if ($this->filled('facility_id')) {
                $facility = CmsFacility::find($this->integer('facility_id'));
                if ($facility) {
                    if (! $facility->is_active) {
                        $validator->errors()->add('facility_id', 'The selected facility is inactive. — المرفق المختار غير نشط.');
                    } elseif ($this->input('type') === 'lab' && $facility->type === 'classroom') {
                        $validator->errors()->add(
                            'facility_id',
                            'Lab sessions cannot be scheduled in a regular classroom. — لا يمكن جدولة محاضرة عملية في قاعة نظرية عادية.'
                        );
                    }
                }
            }
        });
    }
}
