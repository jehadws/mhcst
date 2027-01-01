<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsDocumentRequest extends Model
{
    use HasAuditable;

    protected $fillable = [
        'student_id',
        'type',
        'notes',
        'status',
        'admin_notes',
        'handled_by',
        'ready_at',
    ];

    protected function casts(): array
    {
        return [
            'ready_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(CmsStudent::class, 'student_id');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }
}
