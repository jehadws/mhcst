<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsGraduateOutcome extends Model
{
    use HasAuditable;

    protected $fillable = [
        'student_id',
        'partner_id',
        'employer_name',
        'job_title',
        'started_on',
        'source',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'started_on' => 'date',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(CmsStudent::class, 'student_id');
    }

    public function partner(): BelongsTo
    {
        return $this->belongsTo(CmsPartner::class, 'partner_id');
    }
}
