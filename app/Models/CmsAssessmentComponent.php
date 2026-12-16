<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CmsAssessmentComponent extends Model
{
    protected $fillable = [
        'code',
        'name',
        'weight_percent',
        'max_score',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'weight_percent' => 'integer',
            'max_score' => 'decimal:2',
            'sort_order' => 'integer',
        ];
    }
}
