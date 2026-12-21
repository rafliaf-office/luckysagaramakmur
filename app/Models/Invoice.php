<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'voyage_id',
        'bill_to_partner_id',
        'proforma_number',
        'invoice_number',
        'tax_invoice_number',
        'issue_date',
        'due_date',
        'subtotal_amount',
        'discount_amount',
        'ppn_rate',
        'ppn_amount',
        'pph23_amount',
        'grand_total',
        'paid_amount',
        'status',
        'basp_file_path',
        'notes',
        'created_by',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
            'due_date' => 'date',
            'subtotal_amount' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'ppn_rate' => 'decimal:2',
            'ppn_amount' => 'decimal:2',
            'pph23_amount' => 'decimal:2',
            'grand_total' => 'decimal:2',
            'net_receivable' => 'decimal:2',
            'paid_amount' => 'decimal:2',
            'approved_at' => 'datetime',
        ];
    }

    public function voyage(): BelongsTo
    {
        return $this->belongsTo(Voyage::class);
    }

    public function billToPartner(): BelongsTo
    {
        return $this->belongsTo(Partner::class, 'bill_to_partner_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(InvoicePayment::class)->orderByDesc('payment_date');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function recalculateTotals(): void
    {
        $items = $this->items()->with('tariff')->get();
        $subtotal = 0.0;
        $taxableSubtotal = 0.0;
        $pph23Amount = 0.0;

        foreach ($items as $item) {
            $line = round(((float) $item->qty) * ((float) $item->unit_price), 2);
            $subtotal += $line;
            if ($item->is_taxable_ppn) {
                $taxableSubtotal += $line;
            }
            $pphRate = (float) ($item->tariff?->pph23_rate ?? 2.0);
            $pph23Amount += round($line * ($pphRate / 100), 2);
        }

        $discount = (float) $this->discount_amount;
        $taxBase = max(0.0, $taxableSubtotal - $discount);
        $ppnRate = (float) ($this->ppn_rate ?: 11.0);
        $ppnAmount = round($taxBase * ($ppnRate / 100), 2);
        $grandTotal = round(max(0.0, $subtotal - $discount) + $ppnAmount, 2);

        $this->forceFill([
            'subtotal_amount' => $subtotal,
            'ppn_amount' => $ppnAmount,
            'pph23_amount' => $pph23Amount,
            'grand_total' => $grandTotal,
        ])->save();
    }
}
