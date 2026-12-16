<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsBrochure extends Model
{
    use HasAuditable;

    protected $fillable = [
        'department_id',
        'academic_year',
        'edition',
        'file_path',
        'approved_by_teacher_id',
        'approved_at',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'approved_at' => 'date',
            'published_at' => 'datetime',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }

    public function approvedByTeacher(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'approved_by_teacher_id');
    }
}
