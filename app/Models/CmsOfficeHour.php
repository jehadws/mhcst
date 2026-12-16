<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsOfficeHour extends Model
{
    protected $fillable = [
        'teacher_id',
        'term_id',
        'day',
        'start_time',
        'end_time',
        'location',
    ];

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'teacher_id');
    }

    public function term(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class, 'term_id');
    }
}
