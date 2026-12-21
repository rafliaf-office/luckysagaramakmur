<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VesselType extends Model
{
    protected $table = 'vessels_type';

    protected $fillable = [
        'code',
        'name',
    ];

    public function vessels(): HasMany
    {
        return $this->hasMany(Vessel::class, 'vessel_type_id');
    }
}
