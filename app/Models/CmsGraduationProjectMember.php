<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsGraduationProjectMember extends Model
{
    protected $fillable = [
        'project_id',
        'student_id',
        'enrollment_id',
        'role',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(CmsGraduationProject::class, 'project_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(CmsStudent::class, 'student_id');
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(CmsEnrollment::class, 'enrollment_id');
    }
}
