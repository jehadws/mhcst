<?php

namespace App\Http\Requests\Cms;

use App\Models\CmsEnrollment;
use App\Models\CmsStudent;
use App\Models\CmsSubject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreEnrollmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'student_id' => ['required', Rule::exists('cms_students', 'id')->whereNull('deleted_at')],
            'subject_id' => ['required', Rule::exists('cms_subjects', 'id')->whereNull('deleted_at')],
            'academic_year' => ['required', 'string', 'max:20'],
            'semester' => ['required', 'in:first,second,summer'],
            'status' => ['required', 'in:pending,active,dropped,withdrawn,completed'],
            'withdrawn_reason' => ['nullable', 'string', 'max:500'],
            'allow_exception' => ['nullable', 'boolean'],
            'exception_reason' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $studentId = (int) $this->input('student_id');
            $subjectId = (int) $this->input('subject_id');
            $academicYear = (string) $this->input('academic_year');
            $semester = (string) $this->input('semester');
            $isUpdate = $this->route('enrollment') !== null;

            $duplicate = CmsEnrollment::withTrashed()
                ->where('student_id', $studentId)
                ->where('subject_id', $subjectId)
                ->where('academic_year', $academicYear)
                ->where('semester', $semester)
                ->whereNull('deleted_at')
                ->when($this->route('enrollment'), function ($query, $enrollment) {
                    return $query->where('id', '!=', $enrollment->id);
                })
                ->exists();

            if ($duplicate) {
                $validator->errors()->add('student_id', 'This student is already enrolled in this subject for the selected term. — هذا الطالب مسجل بالفعل في هذه المادة لنفس الفصل الدراسي.');
            }

            $student = CmsStudent::with(['level', 'program'])->find($studentId);
            $subject = CmsSubject::find($subjectId);

            // On update, only activating needs an active student — a suspended
            // student's enrollment can still be withdrawn or completed.
            if ($student && $student->status !== 'active' && (! $isUpdate || $this->input('status') === 'active')) {
                $validator->errors()->add('student_id', 'Only active students can be enrolled. — لا يمكن تسجيل الطلاب غير النشطين.');
            }

            if ($subject && ! $subject->is_active && (! $isUpdate || $this->input('status') === 'active')) {
                $validator->errors()->add('subject_id', 'Inactive subjects cannot be enrolled. — لا يمكن تسجيل الطلاب في مادة غير نشطة.');
            }

            if ($student?->level && $subject && (! $isUpdate || $this->input('status') === 'active')) {
                // Specialized subjects (non-null department_id) must match the student's department.
                if ($subject->department_id !== null && (int) $subject->department_id !== (int) $student->level->department_id) {
                    $validator->errors()->add(
                        'subject_id',
                        'This subject belongs to a different department. — هذه المادة تتبع قسماً آخر مختلفاً عن قسم الطالب.'
                    );
                }

                // When the student's program owns a study plan, restrict enrollments to it
                // and guard against silent study-year mismatches unless an explicit retake/exception is flagged.
                if ($student->program && $student->program->subjects()->exists()) {
                    $planEntry = DB::table('cms_program_subject')
                        ->where('program_id', $student->program->id)
                        ->where('subject_id', $subject->id)
                        ->first();

                    if ($planEntry === null) {
                        $validator->errors()->add(
                            'subject_id',
                            'This subject is not part of the student\'s program study plan. — هذه المادة غير مدرجة ضمن الخطة الدراسية لبرنامج الطالب.'
                        );
                    } elseif ($planEntry->study_year !== null && (int) $planEntry->study_year !== (int) $student->level->year) {
                        $allowException = $this->boolean('allow_exception');
                        $reason = trim((string) $this->input('exception_reason', ''));

                        if (! $allowException || $reason === '') {
                            $validator->errors()->add(
                                'subject_id',
                                "Year mismatch: this subject is for Year {$planEntry->study_year}, while the student is in Year {$student->level->year}. Enable academic exception/retake and provide a reason to proceed. — تعارض في السنة الدراسية: المادة مقررة للسنة {$planEntry->study_year} بينما الطالب في السنة {$student->level->year}. فعّل خيار الاستثناء/الإعادة مع ذكر السبب للمتابعة."
                            );
                        }
                    }
                }
            }

            if ($student?->level && $this->input('status') === 'active') {
                $enrolledInSection = CmsEnrollment::withTrashed()
                    ->where('subject_id', $subjectId)
                    ->where('academic_year', $academicYear)
                    ->where('semester', $semester)
                    ->where('status', 'active')
                    ->whereNull('deleted_at')
                    ->whereHas('student', fn ($query) => $query->where('level_id', $student->level_id))
                    ->when($this->route('enrollment'), function ($query, $enrollment) {
                        return $query->where('id', '!=', $enrollment->id);
                    })
                    ->count();

                if ($enrolledInSection >= $student->level->capacity) {
                    $validator->errors()->add('subject_id', 'This section has reached maximum capacity for this subject. — هذه الشعبة مكتملة العدد لهذه المادة.');
                }
            }
        });
    }
}
