<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class CargoManifest extends Model
{
    use HasFactory;

    protected $fillable = [
        'voyage_id',
        'vessel_id',
        'cargo_profile_id',
        'consignee_id',
        'bl_number',
        'reference_numbers',
        'cargo_category',
        'commodity_name',
        'manifest_qty',
        'unit_type',
        'manifest_secondary_qty',
        'secondary_unit_type',
        'manifest_weight_mt',
        'manifest_gross_weight_mt',
        'manifest_net_weight_mt',
        'origin_port',
        'destination_port',
    ];

    protected function casts(): array
    {
        return [
            'manifest_qty' => 'decimal:2',
            'manifest_secondary_qty' => 'decimal:2',
            'manifest_weight_mt' => 'decimal:3',
            'manifest_gross_weight_mt' => 'float',
            'manifest_net_weight_mt' => 'float',
        ];
    }

    public function voyage(): BelongsTo
    {
        return $this->belongsTo(Voyage::class);
    }

    public function vessel(): BelongsTo
    {
        return $this->belongsTo(Vessel::class);
    }

    public function cargoProfile(): BelongsTo
    {
        return $this->belongsTo(CargoProfile::class);
    }

    public function consignee(): BelongsTo
    {
        return $this->belongsTo(Partner::class, 'consignee_id');
    }

    public function specifications(): HasMany
    {
        return $this->hasMany(CargoSpecification::class, 'manifest_id');
    }

    public function units(): HasMany
    {
        return $this->hasMany(CargoUnit::class, 'manifest_id');
    }

    public function bulkTallyLogs(): HasMany
    {
        return $this->hasMany(BulkTallyLog::class, 'manifest_id')->orderByDesc('work_date')->orderByDesc('id');
    }

    public function deliveryOrders(): HasMany
    {
        return $this->hasMany(DeliveryOrder::class, 'manifest_id');
    }

    public function deliveries(): HasManyThrough
    {
        return $this->hasManyThrough(Delivery::class, DeliveryOrder::class, 'manifest_id', 'delivery_order_id');
    }

    public function deliveredPrimaryQty(): float
    {
        return (float) $this->deliveries()->sum('qty_delivered');
    }

    public function deliveredSecondaryQty(): float
    {
        return (float) $this->deliveries()->sum('secondary_qty');
    }

    public function balancePrimaryQty(): float
    {
        return (float) $this->manifest_qty - $this->deliveredPrimaryQty();
    }

    public function bulkTallyTotalMt(): float
    {
        return (float) $this->bulkTallyLogs()->sum('weight_mt');
    }

    public function deliveredNetWeightMt(): float
    {
        return (float) $this->deliveries()->sum('net_weight_kg') / 1000;
    }

    public function shrinkageStats(): array
    {
        $targetMt = (float) $this->manifest_weight_mt;
        $tallyMt = $this->bulkTallyTotalMt();
        $truckMt = $this->deliveredNetWeightMt();
        $realizedMt = $tallyMt > 0 ? $tallyMt : $truckMt;
        $diffMt = $targetMt - $realizedMt;
        $shrinkagePct = $targetMt > 0 ? ($diffMt / $targetMt) * 100 : 0.0;

        return [
            'target_mt' => $targetMt,
            'tally_mt' => $tallyMt,
            'truck_mt' => $truckMt,
            'realized_mt' => $realizedMt,
            'diff_mt' => $diffMt,
            'shrinkage_pct' => $shrinkagePct,
            'is_alert' => $realizedMt > 0 && $shrinkagePct > 0.5,
        ];
    }
}
