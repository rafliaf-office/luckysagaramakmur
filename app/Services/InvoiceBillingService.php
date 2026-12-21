<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EquipmentUsage;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\ServiceTariff;
use App\Models\Voyage;
use Illuminate\Support\Facades\DB;

class InvoiceBillingService
{
    /**
     * Generate a Proforma Invoice automatically from a Voyage's realized cargo & unbilled equipment usages.
     */
    public function createProformaFromVoyage(Voyage $voyage, int $partnerId, int $userId, ?string $notes = null): Invoice
    {
        return DB::transaction(function () use ($voyage, $partnerId, $userId, $notes): Invoice {
            $voyage->loadMissing(['vessel', 'manifests.cargoProfile', 'equipmentUsages.tariff']);

            $proformaNumber = sprintf(
                'PRF-%s-%04d',
                now('Asia/Jakarta')->format('Ym'),
                (int) (Invoice::query()->max('id') ?? 0) + 1
            );

            $invoice = Invoice::create([
                'voyage_id' => $voyage->id,
                'bill_to_partner_id' => $partnerId,
                'proforma_number' => $proformaNumber,
                'issue_date' => now('Asia/Jakarta')->toDateString(),
                'due_date' => now('Asia/Jakarta')->addDays(14)->toDateString(),
                'discount_amount' => 0,
                'ppn_rate' => 11.00,
                'status' => 'draft_proforma',
                'notes' => $notes,
                'created_by' => $userId,
            ]);

            $pkgTariff = ServiceTariff::where('service_code', 'STV-PKG')->where('is_active', true)->first();
            $blkTariff = ServiceTariff::where('service_code', 'STV-BLK')->where('is_active', true)->first();

            foreach ($voyage->manifests as $manifest) {
                $isBulk = $manifest->cargoProfile?->isBulk() ?? false;
                if ($isBulk) {
                    $stats = $manifest->shrinkageStats();
                    $qty = $stats['realized_mt'] > 0 ? $stats['realized_mt'] : (float) $manifest->manifest_weight_mt;
                    $tariff = $blkTariff;
                    $unit = 'mt';
                    $refType = 'manifest_bulk';
                } else {
                    $delivered = $manifest->deliveredPrimaryQty();
                    $qty = $delivered > 0 ? $delivered : (float) $manifest->manifest_qty;
                    $tariff = $pkgTariff;
                    $unit = strtolower((string) $manifest->unit_type ?: 'unit');
                    $refType = 'manifest_unit';
                }

                if ($qty > 0 && $tariff !== null) {
                    InvoiceItem::create([
                        'invoice_id' => $invoice->id,
                        'tariff_id' => $tariff->id,
                        'reference_type' => $refType,
                        'reference_id' => $manifest->id,
                        'description' => "Stevedoring {$manifest->commodity_name} (B/L {$manifest->bl_number})",
                        'qty' => $qty,
                        'billing_unit' => $unit,
                        'unit_price' => $tariff->unit_price,
                        'is_taxable_ppn' => $tariff->is_taxable_ppn,
                    ]);
                }
            }

            $unbilledEquipments = EquipmentUsage::query()
                ->where('voyage_id', $voyage->id)
                ->where('is_billed', false)
                ->with('tariff')
                ->get();

            foreach ($unbilledEquipments as $eq) {
                $tariff = $eq->tariff;
                if ($tariff === null) {
                    continue;
                }

                InvoiceItem::create([
                    'invoice_id' => $invoice->id,
                    'tariff_id' => $tariff->id,
                    'reference_type' => 'equipment',
                    'reference_id' => $eq->id,
                    'description' => "Sewa Alat: {$eq->equipment_name}",
                    'qty' => $eq->duration_qty,
                    'billing_unit' => $tariff->billing_unit,
                    'unit_price' => $tariff->unit_price,
                    'is_taxable_ppn' => $tariff->is_taxable_ppn,
                ]);

                $eq->update(['is_billed' => true]);
            }

            $invoice->recalculateTotals();

            return $invoice->fresh(['items', 'payments', 'voyage.vessel', 'billToPartner']);
        });
    }
}
