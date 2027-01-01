<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsGradeScale extends Model
{
    protected $fillable = [
        'department_id',
        'letter',
        'min_score',
        'max_score',
        'gpa_points',
        'is_passing',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'department_id' => 'integer',
            'min_score' => 'decimal:2',
            'max_score' => 'decimal:2',
            'gpa_points' => 'decimal:2',
            'is_passing' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }
}
