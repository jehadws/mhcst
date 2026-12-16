<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsFieldTraining extends Model
{
    use HasAuditable;

    protected $fillable = [
        'enrollment_id',
        'partner_id',
        'academic_supervisor_id',
        'site_supervisor',
        'starts_on',
        'ends_on',
        'hours_completed',
        'status',
        'evaluation_score',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'starts_on' => 'date',
            'ends_on' => 'date',
            'hours_completed' => 'integer',
            'evaluation_score' => 'decimal:2',
        ];
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(CmsEnrollment::class, 'enrollment_id');
    }

    public function partner(): BelongsTo
    {
        return $this->belongsTo(CmsPartner::class, 'partner_id');
    }

    public function academicSupervisor(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'academic_supervisor_id');
    }
}
