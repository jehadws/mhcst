<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CmsGraduationProject extends Model
{
    use HasAuditable;

    protected $fillable = [
        'program_id',
        'term_id',
        'title',
        'description',
        'supervisor_id',
        'status',
        'approved_by',
        'defended_at',
    ];

    protected function casts(): array
    {
        return [
            'defended_at' => 'date',
        ];
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(CmsProgram::class, 'program_id');
    }

    public function term(): BelongsTo
    {
        return $this->belongsTo(CmsTerm::class, 'term_id');
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'supervisor_id');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function members(): HasMany
    {
        return $this->hasMany(CmsGraduationProjectMember::class, 'project_id');
    }
}
