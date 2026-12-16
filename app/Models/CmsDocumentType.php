<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CmsDocumentType extends Model
{
    protected $fillable = [
        'code',
        'name',
        'applies_to',
        'is_required',
        'must_be_original',
        'copies_required',
        'requires_expiry',
        'notes',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_required' => 'boolean',
            'must_be_original' => 'boolean',
            'copies_required' => 'integer',
            'requires_expiry' => 'boolean',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function applicationDocuments(): HasMany
    {
        return $this->hasMany(CmsApplicationDocument::class, 'document_type_id');
    }
}
