<?php

namespace App\Models;

use App\Traits\HasAuditable;
use App\Traits\HasImage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

class CmsDepartment extends Model
{
    use HasAuditable, HasImage, SoftDeletes;

    protected string $imageField = 'image';

    protected $fillable = [
        'name',
        'name_en',
        'slug',
        'head_id',
        'description',
        'image',
        'vision',
        'mission',
        'objectives',
        'address',
        'email',
        'phone',
        'sort_order',
        'is_active',
    ];

    public function head(): BelongsTo
    {
        return $this->belongsTo(CmsTeacher::class, 'head_id');
    }

    public function programs(): HasMany
    {
        return $this->hasMany(CmsProgram::class, 'department_id');
    }

    public function levels(): HasMany
    {
        return $this->hasMany(CmsLevel::class, 'department_id');
    }

    public function subjects(): HasMany
    {
        return $this->hasMany(CmsSubject::class, 'department_id');
    }

    public function students(): HasManyThrough
    {
        return $this->hasManyThrough(CmsStudent::class, CmsLevel::class, 'department_id', 'level_id');
    }

    public function facilities(): HasMany
    {
        return $this->hasMany(CmsFacility::class, 'department_id');
    }

    public function teachers(): HasMany
    {
        return $this->hasMany(CmsTeacher::class, 'department_id');
    }

    public function partners(): BelongsToMany
    {
        return $this->belongsToMany(CmsPartner::class, 'cms_department_partner', 'department_id', 'partner_id')
            ->withPivot('scope')
            ->withTimestamps();
    }

    public function activities(): HasMany
    {
        return $this->hasMany(CmsActivity::class, 'department_id');
    }

    public function resources(): HasMany
    {
        return $this->hasMany(CmsResource::class, 'department_id');
    }

    public function brochures(): HasMany
    {
        return $this->hasMany(CmsBrochure::class, 'department_id');
    }

    protected function casts(): array
    {
        return [
            'objectives' => 'array',
            'is_active' => 'boolean',
            'deleted_at' => 'datetime',
        ];
    }
}
