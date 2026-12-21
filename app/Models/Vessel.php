<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vessel extends Model
{
    use HasFactory;

    protected $fillable = [
        'imo_number',
        'vessel_name',
        'call_sign',
        'flag',
        'vessel_type_id',
        'vessel_type',
        'gross_tonnage',
        'dwt',
    ];

    protected function casts(): array
    {
        return [
            'gross_tonnage' => 'decimal:2',
            'dwt' => 'decimal:2',
        ];
    }

    public function vesselType(): BelongsTo
    {
        return $this->belongsTo(VesselType::class, 'vessel_type_id');
    }

    public function voyages(): HasMany
    {
        return $this->hasMany(Voyage::class);
    }

    public function manifests(): HasMany
    {
        return $this->hasMany(CargoManifest::class);
    }
}
