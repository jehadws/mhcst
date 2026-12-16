<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsResource extends Model
{
    use HasAuditable;

    protected $fillable = [
        'subject_id',
        'department_id',
        'type',
        'title',
        'author',
        'isbn',
        'url',
        'is_digital',
        'is_required',
        'copies_available',
    ];

    protected function casts(): array
    {
        return [
            'is_digital' => 'boolean',
            'is_required' => 'boolean',
            'copies_available' => 'integer',
        ];
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(CmsSubject::class, 'subject_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }
}
