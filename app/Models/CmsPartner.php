<?php

namespace App\Models;

use App\Traits\HasAuditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CmsPartner extends Model
{
    use HasAuditable;

    protected $fillable = [
        'name',
        'name_en',
        'type',
        'description',
        'contact_name',
        'contact_phone',
        'contact_email',
        'agreement_signed_at',
        'agreement_expires_at',
        'agreement_file',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'agreement_signed_at' => 'date',
            'agreement_expires_at' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function departments(): BelongsToMany
    {
        return $this->belongsToMany(CmsDepartment::class, 'cms_department_partner', 'partner_id', 'department_id')
            ->withPivot('scope')
            ->withTimestamps();
    }

    public function fieldTrainings(): HasMany
    {
        return $this->hasMany(CmsFieldTraining::class, 'partner_id');
    }

    public function graduateOutcomes(): HasMany
    {
        return $this->hasMany(CmsGraduateOutcome::class, 'partner_id');
    }
}
