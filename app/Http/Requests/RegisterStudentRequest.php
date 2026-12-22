<?php

namespace App\Http\Requests;

use App\Models\CmsProgram;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules;

class RegisterStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'phone' => ['required', 'string', 'max:50'],
            'gender' => ['required', 'string', 'in:male,female'],
            'birth_date' => ['required', 'date', 'before:today'],
            'city' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'applicant_type' => ['nullable', 'string', 'in:new,transfer'],
            'is_international' => ['nullable', 'boolean'],
            'nationality' => ['nullable', 'string', 'max:60'],
            'national_id' => ['nullable', 'string', 'max:30'],
            'passport_no' => ['nullable', 'string', 'max:30'],
            'previous_qualification' => ['nullable', 'string', 'in:secondary_science,technical_diploma,other'],
            'previous_institution' => ['nullable', 'string', 'max:255'],
            'qualification_year' => ['nullable', 'integer', 'min:1980', 'max:'.((int) now()->year + 1)],
            'department_id' => ['required', 'integer', 'exists:cms_departments,id'],
            'program_id' => [
                'required',
                'integer',
                'exists:cms_programs,id',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $program = CmsProgram::find($value);

                    if ($program === null) {
                        $fail('The selected program is not available.');

                        return;
                    }

                    if ((int) $program->department_id !== (int) $this->input('department_id')) {
                        $fail('The selected program does not belong to the chosen department.');
                    } elseif (! $program->is_active || ! $program->accepts_applications) {
                        $fail('The selected program is not open for applications.');
                    }
                },
            ],
            // Honeypot — must be empty
            'company' => ['present', 'max:0'],
        ];
    }
}
