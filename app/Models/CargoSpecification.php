<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class CargoSpecification extends Model
{
    use HasFactory;

    protected $fillable = [
        'manifest_id',
        'spec_label',
        'nomat_code',
    ];

    public function manifest(): BelongsTo
    {
        return $this->belongsTo(CargoManifest::class, 'manifest_id');
    }

    public function deliveries(): BelongsToMany
    {
        return $this->belongsToMany(Delivery::class, 'delivery_specifications', 'specification_id', 'delivery_id')
            ->withPivot('qty_split')
            ->withTimestamps();
    }
}
