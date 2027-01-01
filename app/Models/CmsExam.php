<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsExam extends Model
{
    use HasAuditable;

    protected $fillable = [
        'term_id',
        'program_id',
        'level_id',
        'subject_id',
        'teacher_id',
        'facility_id',
        'academic_year',
        'semester',
        'exam_date',
        'start_time',
        'end_time',
        'room',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'exam_date' => 'date',
        ];
    }

    public function term(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class, 'term_id');
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(CmsProgram::class, 'program_id');
    }

    public function level(): BelongsTo
    {
        return $this->belongsTo(CmsLevel::class, 'level_id');
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(CmsSubject::class, 'subject_id');
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'teacher_id');
    }

    public function facility(): BelongsTo
    {
        return $this->belongsTo(CmsFacility::class, 'facility_id');
    }
}
