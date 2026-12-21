<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

class Delivery extends Model
{
    use HasFactory;

    protected $fillable = [
        'delivery_order_id',
        'trip_sequence',
        'work_date',
        'shift_number',
        'transporter_id',
        'sj_number',
        'qr_token',
        'truck_plate',
        'driver_name',
        'driver_phone',
        'qty_delivered',
        'secondary_qty',
        'gross_weight_kg',
        'tare_weight_kg',
        'gate_in_at',
        'gate_out_at',
        'arrived_at',
        'pod_receiver_name',
        'pod_photo_path',
        'status',
        'security_out_by',
    ];

    protected function casts(): array
    {
        return [
            'work_date' => 'date',
            'qty_delivered' => 'float',
            'secondary_qty' => 'float',
            'gross_weight_kg' => 'decimal:2',
            'tare_weight_kg' => 'decimal:2',
            'net_weight_kg' => 'decimal:2',
            'gate_in_at' => 'datetime',
            'gate_out_at' => 'datetime',
            'arrived_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Delivery $delivery): void {
            if (empty($delivery->qr_token)) {
                $delivery->qr_token = (string) Str::uuid();
            }

            if (empty($delivery->trip_sequence)) {
                $maxSeq = static::query()
                    ->where('delivery_order_id', $delivery->delivery_order_id)
                    ->max('trip_sequence');
                $delivery->trip_sequence = ((int) $maxSeq) + 1;
            }

            if (empty($delivery->sj_number)) {
                $prefix = 'SJ-' . now('Asia/Jakarta')->format('ymd') . '-';
                $seq = max(1, (int) $delivery->trip_sequence);

                do {
                    $candidate = $prefix . str_pad((string) $seq, 3, '0', STR_PAD_LEFT);
                    $seq++;
                } while (static::query()->where('sj_number', $candidate)->exists());

                $delivery->sj_number = $candidate;
            }
        });
    }

    public function deliveryOrder(): BelongsTo
    {
        return $this->belongsTo(DeliveryOrder::class);
    }

    public function transporter(): BelongsTo
    {
        return $this->belongsTo(Partner::class, 'transporter_id');
    }

    public function securityUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'security_out_by');
    }

    public function specifications(): BelongsToMany
    {
        return $this->belongsToMany(CargoSpecification::class, 'delivery_specifications', 'delivery_id', 'specification_id')
            ->withPivot('qty_split')
            ->withTimestamps();
    }

    public function cargoUnits(): BelongsToMany
    {
        return $this->belongsToMany(CargoUnit::class, 'delivery_unit_details', 'delivery_id', 'cargo_unit_id')
            ->withTimestamps();
    }
}
