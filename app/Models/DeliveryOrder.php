<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DeliveryOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'manifest_id',
        'do_number',
        'transporter_id',
        'allocated_qty',
        'allocated_weight_mt',
        'valid_until',
        'destination_address',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'allocated_qty' => 'decimal:2',
            'allocated_weight_mt' => 'decimal:3',
            'valid_until' => 'date',
        ];
    }

    public function manifest(): BelongsTo
    {
        return $this->belongsTo(CargoManifest::class, 'manifest_id');
    }

    public function transporter(): BelongsTo
    {
        return $this->belongsTo(Partner::class, 'transporter_id');
    }

    public function deliveries(): HasMany
    {
        return $this->hasMany(Delivery::class)->orderByDesc('work_date')->orderByDesc('trip_sequence');
    }

    public function refreshProgressStatus(): void
    {
        $delivered = (float) $this->deliveries()->sum('qty_delivered');
        $allocated = (float) $this->allocated_qty;

        if ($allocated > 0 && $delivered >= $allocated) {
            $this->status = 'completed';
        } elseif ($delivered > 0) {
            $this->status = 'partial';
        }

        $this->save();
    }
}
