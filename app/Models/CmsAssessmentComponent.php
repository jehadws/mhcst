<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsAssessmentComponent extends Model
{
    protected $fillable = [
        'department_id',
        'code',
        'name',
        'weight_percent',
        'max_score',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'department_id' => 'integer',
            'weight_percent' => 'integer',
            'max_score' => 'decimal:2',
            'sort_order' => 'integer',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }
}
