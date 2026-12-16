<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class CmsTeacher extends Model
{
    use HasAuditable, SoftDeletes;

    protected $fillable = [
        'user_id',
        'name',
        'email',
        'phone',
        'department_id',
        'academic_rank',
        'specialization',
        'qualification',
        'join_date',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'join_date' => 'date',
            'deleted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }

    public function headOfDepartment(): HasOne
    {
        return $this->hasOne(CmsDepartment::class, 'head_id');
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(CmsSchedule::class, 'teacher_id');
    }

    public function officeHours(): HasMany
    {
        return $this->hasMany(CmsOfficeHour::class, 'teacher_id');
    }

    public function advisedStudents(): HasMany
    {
        return $this->hasMany(CmsStudent::class, 'advisor_id');
    }
}
