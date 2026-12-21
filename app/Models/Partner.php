<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Partner extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'partner_type',
        'npwp',
        'address',
        'pic_name',
        'pic_phone',
    ];

    public function agentVoyages(): HasMany
    {
        return $this->hasMany(Voyage::class, 'agent_id');
    }

    public function consigneeManifests(): HasMany
    {
        return $this->hasMany(CargoManifest::class, 'consignee_id');
    }

    public function deliveryOrders(): HasMany
    {
        return $this->hasMany(DeliveryOrder::class, 'transporter_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class, 'bill_to_partner_id');
    }
}
