<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsConductCase extends Model
{
    use HasAuditable;

    protected $fillable = [
        'student_id',
        'type',
        'description',
        'incident_date',
        'status',
        'decision',
        'decided_by',
        'decided_at',
    ];

    protected function casts(): array
    {
        return [
            'incident_date' => 'date',
            'decided_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(CmsStudent::class, 'student_id');
    }

    public function decidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }
}
