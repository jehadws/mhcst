<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsStudentStatusChange extends Model
{
    use HasAuditable;

    protected $fillable = [
        'student_id',
        'term_id',
        'from_status',
        'to_status',
        'reason',
        'effective_date',
        'supporting_document',
        'decided_by',
    ];

    protected function casts(): array
    {
        return [
            'effective_date' => 'date',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(CmsStudent::class, 'student_id');
    }

    public function term(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class, 'term_id');
    }

    public function decidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }
}
