<?php

namespace App\Http\Requests\Cms;

use App\Models\CmsEnrollment;
use App\Models\CmsLevel;
use App\Models\CmsProgram;
use App\Models\CmsTeacher;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Illuminate\Validation\Validator;

class StoreStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->filled('program_id') && $this->filled('level_id')) {
            $levelProgramId = CmsLevel::whereKey($this->integer('level_id'))->value('program_id');
            if ($levelProgramId !== null) {
                $this->merge(['program_id' => $levelProgramId]);
            }
        }
    }

    public function rules(): array
    {
        $studentId = $this->route('student')?->id;
        $creatingWithAccount = $studentId === null && $this->boolean('create_user_account');

        return [
            'student_no' => ['required', 'string', 'max:50', 'unique:cms_students,student_no,'.$studentId],
            'name' => ['required', 'string', 'max:255'],
            // When a login account is created, the email is required and must be
            // free on both cms_students and users; otherwise it stays optional.
            'email' => $creatingWithAccount
                ? ['required', 'email', 'max:255', Rule::unique('cms_students', 'email'), Rule::unique('users', 'email')]
                : ['nullable', 'email', 'max:255', 'unique:cms_students,email,'.$studentId],
            'phone' => ['nullable', 'string', 'max:20'],
            'level_id' => ['required', Rule::exists('cms_levels', 'id')->whereNull('deleted_at')],
            'program_id' => ['nullable', Rule::exists('cms_programs', 'id')->whereNull('deleted_at')],
            'advisor_id' => ['nullable', Rule::exists('cms_teachers', 'id')->whereNull('deleted_at')->where('status', 'active')],
            'admission_type' => ['nullable', 'in:new,transfer'],
            'is_international' => ['nullable', 'boolean'],
            'nationality' => ['nullable', 'string', 'max:60'],
            'national_id' => ['nullable', 'string', 'max:30', Rule::unique('cms_students', 'national_id')->ignore($studentId)],
            'passport_no' => ['nullable', 'string', 'max:30'],
            'previous_qualification' => ['nullable', 'in:secondary_science,technical_diploma,other'],
            'previous_institution' => ['nullable', 'string', 'max:255'],
            'qualification_year' => ['nullable', 'integer', 'min:1980', 'max:'.((int) now()->year + 1)],
            'enrollment_date' => ['required', 'date'],
            'status' => ['required', 'in:pending,active,suspended,graduated,withdrawn'],
            'gender' => ['nullable', 'in:male,female'],
            'birth_date' => ['nullable', 'date', 'before:enrollment_date'],
            'address' => ['nullable', 'string'],
            'create_user_account' => ['nullable', 'boolean'],
            // Accounts are only created with a real, confirmed password — an
            // empty password must fail validation instead of silently skipping
            // account creation.
            'password' => $creatingWithAccount
                ? ['required', 'confirmed', Rules\Password::defaults()]
                : ['nullable', 'string'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $level = CmsLevel::with('department')->find($this->integer('level_id'));
            if ($level && $level->department === null) {
                $validator->errors()->add(
                    'level_id',
                    'The selected group belongs to a deleted department. — المجموعة المختارة تتبع قسماً محذوفاً.'
                );

                return;
            }

            $programId = $this->filled('program_id') ? $this->integer('program_id') : null;
            if ($programId !== null && $level !== null) {
                if ($level->program_id !== null && (int) $level->program_id !== $programId) {
                    $validator->errors()->add(
                        'program_id',
                        'The selected program does not match this group\'s program. — البرنامج المختار لا يطابق برنامج المجموعة الدراسية.'
                    );
                } else {
                    $program = CmsProgram::find($programId);
                    if ($program && (int) $program->department_id !== (int) $level->department_id) {
                        $validator->errors()->add(
                            'program_id',
                            'The selected program does not belong to this group\'s department. — البرنامج المختار لا يتبع قسم المجموعة الدراسية.'
                        );
                    }
                }
            }

            if ($this->filled('advisor_id') && $level !== null) {
                $advisor = CmsTeacher::find($this->integer('advisor_id'));
                if ($advisor && $advisor->department_id !== null && (int) $advisor->department_id !== (int) $level->department_id) {
                    $validator->errors()->add(
                        'advisor_id',
                        'The academic advisor must belong to the student\'s department. — يجب أن يكون المرشد الأكاديمي من نفس قسم الطالب.'
                    );
                }
            }

            if ($this->input('status') === 'graduated') {
                $student = $this->route('student');
                $targetProgram = $programId !== null ? CmsProgram::find($programId) : null;
                if ($targetProgram && $targetProgram->total_units > 0) {
                    $completedUnits = $student
                        ? (int) CmsEnrollment::query()
                            ->where('cms_enrollments.student_id', $student->id)
                            ->where('cms_enrollments.status', 'completed')
                            ->join('cms_subjects', 'cms_subjects.id', '=', 'cms_enrollments.subject_id')
                            ->sum('cms_subjects.credits')
                        : 0;

                    if ($completedUnits < (int) $targetProgram->total_units) {
                        $validator->errors()->add(
                            'status',
                            "Cannot mark student as graduated: completed {$completedUnits} of {$targetProgram->total_units} required units. — لا يمكن تخريج الطالب قبل إكمال {$targetProgram->total_units} وحدة (المنجز حالياً: {$completedUnits})."
                        );
                    }
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'email.unique' => 'This email is already registered to another student or user account — please use a different email. هذا البريد الإلكتروني مسجل مسبقاً لطالب أو حساب مستخدم آخر — الرجاء استخدام بريد مختلف.',
            'birth_date.before' => 'Birth date must be before the enrollment date. — تاريخ الميلاد يجب أن يكون قبل تاريخ التسجيل.',
            'advisor_id.exists' => 'The selected advisor must be an active faculty member. — يجب أن يكون المرشد الأكاديمي أستاذاً نشطاً.',
            'password.required' => 'A password is required to create a login account. — كلمة المرور مطلوبة لإنشاء حساب دخول للطالب.',
            'password.confirmed' => 'The password confirmation does not match. — تأكيد كلمة المرور غير مطابق.',
        ];
    }
}
