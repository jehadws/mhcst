<?php

namespace App\Http\Requests\Cms;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTeacherRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $teacherId = $this->route('teacher')?->id;
        $creatingWithAccount = $teacherId === null && $this->boolean('create_user_account');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => $creatingWithAccount
                ? ['required', 'email', 'max:255', Rule::unique('cms_teachers', 'email'), Rule::unique('users', 'email')]
                : ['nullable', 'email', 'max:255', 'unique:cms_teachers,email,'.$teacherId],
            'phone' => ['nullable', 'string', 'max:20'],
            'department_id' => ['nullable', Rule::exists('cms_departments', 'id')->whereNull('deleted_at')],
            'academic_rank' => ['nullable', 'string', 'max:50'],
            'specialization' => ['nullable', 'string', 'max:255'],
            'qualification' => ['nullable', 'string', 'max:255'],
            'join_date' => ['nullable', 'date'],
            'status' => ['required', 'in:active,suspended,resigned'],
            'create_user_account' => ['nullable', 'boolean'],
            'password' => $creatingWithAccount
                ? ['required', 'string', 'min:8']
                : ['nullable', 'string', 'min:8'],
        ];
    }
}
