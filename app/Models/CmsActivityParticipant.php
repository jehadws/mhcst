<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsActivityParticipant extends Model
{
    protected $fillable = [
        'activity_id',
        'student_id',
        'result',
    ];

    public function activity(): BelongsTo
    {
        return $this->belongsTo(CmsActivity::class, 'activity_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(CmsStudent::class, 'student_id');
    }
}
