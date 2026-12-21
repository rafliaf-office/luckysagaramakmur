<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentUsage extends Model
{
    use HasFactory;

    protected $fillable = [
        'voyage_id',
        'manifest_id',
        'tariff_id',
        'equipment_name',
        'start_time',
        'end_time',
        'duration_qty',
        'operator_name',
        'is_billed',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'start_time' => 'datetime',
            'end_time' => 'datetime',
            'duration_qty' => 'decimal:2',
            'is_billed' => 'boolean',
        ];
    }

    public function voyage(): BelongsTo
    {
        return $this->belongsTo(Voyage::class);
    }

    public function manifest(): BelongsTo
    {
        return $this->belongsTo(CargoManifest::class, 'manifest_id');
    }

    public function tariff(): BelongsTo
    {
        return $this->belongsTo(ServiceTariff::class, 'tariff_id');
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
