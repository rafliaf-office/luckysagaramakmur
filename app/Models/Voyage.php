<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Voyage extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'vessel_id',
        'agent_id',
        'terminal_id',
        'voyage_number',
        'operation_type',
        'berth_location',
        'berth_direction',
        'eta',
        'ata',
        'etd',
        'atd',
        'commence_work_at',
        'complete_work_at',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'eta' => 'datetime',
            'ata' => 'datetime',
            'etd' => 'datetime',
            'atd' => 'datetime',
            'commence_work_at' => 'datetime',
            'complete_work_at' => 'datetime',
        ];
    }

    public function vessel(): BelongsTo
    {
        return $this->belongsTo(Vessel::class);
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(Partner::class, 'agent_id');
    }

    public function terminal(): BelongsTo
    {
        return $this->belongsTo(Terminal::class, 'terminal_id', 'terminal_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(VoyageDocument::class);
    }

    public function statementOfFacts(): HasMany
    {
        return $this->hasMany(StatementOfFact::class)->orderByDesc('event_time');
    }

    public function manifests(): HasMany
    {
        return $this->hasMany(CargoManifest::class);
    }

    public function equipmentUsages(): HasMany
    {
        return $this->hasMany(EquipmentUsage::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * Generate missing mandatory document checklist rows for this voyage.
     */
    public function syncMandatoryDocuments(): void
    {
        $mandatoryIds = DocumentType::query()
            ->where('is_mandatory', true)
            ->pluck('id');

        foreach ($mandatoryIds as $docTypeId) {
            VoyageDocument::firstOrCreate(
                [
                    'voyage_id' => $this->id,
                    'document_type_id' => $docTypeId,
                ],
                [
                    'verification_status' => 'missing',
                ]
            );
        }
    }

    /**
     * Compute mandatory document completion summary.
     *
     * @return array{verified: int, total: int, percent: int, missing_or_expired: int}
     */
    public function documentCompleteness(): array
    {
        $docs = $this->relationLoaded('documents')
            ? $this->documents
            : $this->documents()->with('documentType')->get();

        $mandatory = $docs->filter(static fn (VoyageDocument $doc): bool => (bool) ($doc->documentType?->is_mandatory ?? false));
        $total = $mandatory->count();
        $verified = $mandatory->where('verification_status', 'verified')->count();
        $alerts = $mandatory->filter(
            static fn (VoyageDocument $doc): bool => in_array($doc->effectiveStatus(), ['missing', 'rejected', 'expired'], true)
        )->count();

        return [
            'verified' => $verified,
            'total' => $total,
            'percent' => $total > 0 ? (int) round(($verified / $total) * 100) : 100,
            'missing_or_expired' => $alerts,
        ];
    }
}
