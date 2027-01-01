<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A degree track (شعبة) inside a department, e.g. Information Technology
 * under Computer Technologies. Owns the study plan via cms_program_subject.
 */
class CmsProgram extends Model
{
    use HasAuditable, SoftDeletes;

    protected $fillable = [
        'department_id',
        'slug',
        'name',
        'name_en',
        'degree_title',
        'degree_title_en',
        'description',
        'image',
        'duration_years',
        'semesters_count',
        'total_units',
        'field_training_units',
        'graduation_project_units',
        'project_min_units',
        'min_credits_per_term',
        'max_credits_per_term',
        'instruction_languages',
        'careers',
        'accreditation_status',
        'accredited_at',
        'accreditation_ref',
        'accepts_applications',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'careers' => 'array',
            'accredited_at' => 'date',
            'accepts_applications' => 'boolean',
            'is_active' => 'boolean',
            'deleted_at' => 'datetime',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }

    public function levels(): HasMany
    {
        return $this->hasMany(CmsLevel::class, 'program_id');
    }

    public function students(): HasMany
    {
        return $this->hasMany(CmsStudent::class, 'program_id');
    }

    /**
     * The study plan: subjects with their type (required/elective),
     * category and suggested study year on the pivot.
     */
    public function subjects(): BelongsToMany
    {
        return $this->belongsToMany(CmsSubject::class, 'cms_program_subject', 'program_id', 'subject_id')
            ->withPivot(['type', 'category', 'study_year', 'semester_number'])
            ->withTimestamps();
    }

    /** True once the college has loaded a study plan for this program. */
    public function hasStudyPlan(): bool
    {
        return $this->subjects()->exists();
    }
}
