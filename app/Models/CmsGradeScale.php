<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CmsGradeScale extends Model
{
    protected $fillable = [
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
            'min_score' => 'decimal:2',
            'max_score' => 'decimal:2',
            'gpa_points' => 'decimal:2',
            'is_passing' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
