<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CargoUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'manifest_id',
        'unit_identifier',
        'container_size',
        'seal_number',
        'gross_weight_kg',
        'hatch_number',
        'condition_status',
        'damage_notes',
        'photo_before_path',
        'photo_after_path',
        'current_status',
        'discharged_at',
        'tally_by',
    ];

    protected function casts(): array
    {
        return [
            'gross_weight_kg' => 'decimal:2',
            'discharged_at' => 'datetime',
        ];
    }

    public function manifest(): BelongsTo
    {
        return $this->belongsTo(CargoManifest::class, 'manifest_id');
    }

    public function tallyUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tally_by');
    }
}
