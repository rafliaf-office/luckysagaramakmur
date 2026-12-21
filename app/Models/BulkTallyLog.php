<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BulkTallyLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'manifest_id',
        'work_date',
        'shift_number',
        'hatch_number',
        'equipment_used',
        'weight_mt',
        'measurement_method',
        'tally_by',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'work_date' => 'date',
            'weight_mt' => 'decimal:3',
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
