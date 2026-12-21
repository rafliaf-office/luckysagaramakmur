<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CargoProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'handling_mode',
        'default_primary_unit',
        'default_weight_mt',
        'default_gross_weight_mt',
        'default_net_weight_mt',
        'use_secondary_unit',
        'default_secondary_unit',
        'require_weighbridge',
        'spec_label',
        'ref_label',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'default_weight_mt' => 'float',
            'default_gross_weight_mt' => 'float',
            'default_net_weight_mt' => 'float',
            'use_secondary_unit' => 'boolean',
            'require_weighbridge' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function manifests(): HasMany
    {
        return $this->hasMany(CargoManifest::class);
    }

    public function isBulk(): bool
    {
        return $this->handling_mode === 'bulk';
    }
}
