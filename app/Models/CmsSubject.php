<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CmsSubject extends Model
{
    use HasAuditable, SoftDeletes;

    protected $fillable = [
        'department_id',
        'code',
        'name',
        'name_en',
        'credits',
        'theory_hours',
        'practical_hours',
        'has_lab',
        'semester',
        'instruction_language',
        'is_active',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'credits' => 'integer',
            'has_lab' => 'boolean',
            'is_active' => 'boolean',
            'deleted_at' => 'datetime',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(CmsDepartment::class, 'department_id');
    }

    /**
     * Programs whose study plan includes this subject. department_id is
     * only the owning department (NULL = college-wide / shared subject).
     */
    public function programs(): BelongsToMany
    {
        return $this->belongsToMany(CmsProgram::class, 'cms_program_subject', 'subject_id', 'program_id')
            ->withPivot(['type', 'category', 'study_year', 'semester_number'])
            ->withTimestamps();
    }

    public function prerequisites(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'cms_subject_prerequisites',
            'subject_id',
            'prerequisite_subject_id'
        )->withTimestamps();
    }

    public function prerequisiteFor(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'cms_subject_prerequisites',
            'prerequisite_subject_id',
            'subject_id'
        )->withTimestamps();
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(CmsEnrollment::class, 'subject_id');
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(CmsSchedule::class, 'subject_id');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(CmsSubjectMaterial::class, 'subject_id');
    }

    public function announcements(): HasMany
    {
        return $this->hasMany(CmsSubjectAnnouncement::class, 'subject_id');
    }
}
