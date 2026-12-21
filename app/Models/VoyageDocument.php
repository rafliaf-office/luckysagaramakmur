<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VoyageDocument extends Model
{
    use HasFactory;

    protected $fillable = [
        'voyage_id',
        'document_type_id',
        'document_number',
        'issued_date',
        'expiry_date',
        'file_path',
        'verification_status',
        'verified_by',
        'verified_at',
        'remarks',
    ];

    protected function casts(): array
    {
        return [
            'issued_date' => 'date',
            'expiry_date' => 'date',
            'verified_at' => 'datetime',
        ];
    }

    public function voyage(): BelongsTo
    {
        return $this->belongsTo(Voyage::class);
    }

    public function documentType(): BelongsTo
    {
        return $this->belongsTo(DocumentType::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function effectiveStatus(): string
    {
        if (
            $this->expiry_date !== null
            && $this->expiry_date->isPast()
            && $this->verification_status !== 'missing'
        ) {
            return 'expired';
        }

        return $this->verification_status;
    }
}
