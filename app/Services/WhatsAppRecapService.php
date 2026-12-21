<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\CargoManifest;
use App\Models\Delivery;
use Carbon\Carbon;

class WhatsAppRecapService
{
    private const INDONESIAN_MONTHS = [
        1 => 'JANUARI',
        2 => 'FEBRUARI',
        3 => 'MARET',
        4 => 'APRIL',
        5 => 'MEI',
        6 => 'JUNI',
        7 => 'JULI',
        8 => 'AGUSTUS',
        9 => 'SEPTEMBER',
        10 => 'OKTOBER',
        11 => 'NOVEMBER',
        12 => 'DESEMBER',
    ];

    private const SHIFT_WORDS = [
        '1' => 'SATU',
        '2' => 'DUA',
        '3' => 'TIGA',
    ];

    /**
     * Generate formatted WhatsApp recap text for a cargo manifest, optionally filtered by date and/or shift.
     */
    public function generate(CargoManifest $manifest, ?string $filterDate = null, ?string $filterShift = null): string
    {
        $manifest->loadMissing([
            'voyage.vessel',
            'cargoProfile',
            'consignee',
            'deliveries.transporter',
            'deliveries.specifications',
        ]);

        $profile = $manifest->cargoProfile;
        $vesselName = mb_strtoupper((string) ($manifest->voyage?->vessel?->vessel_name ?? '-'));
        $rawVoyageNum = trim((string) ($manifest->voyage?->voyage_number ?? '-'));
        $voyageNum = preg_match('/^VOYAGE\b/i', $rawVoyageNum)
            ? mb_strtoupper($rawVoyageNum)
            : 'VOYAGE ' . mb_strtoupper($rawVoyageNum);
        $consigneeName = mb_strtoupper((string) ($manifest->consignee?->name ?? '-'));
        $category = mb_strtoupper((string) ($manifest->cargo_category ?: $manifest->commodity_name));
        $primaryUnit = mb_strtoupper((string) ($manifest->unit_type ?: $profile?->default_primary_unit ?: 'UNIT'));
        $useSecondary = (bool) ($profile?->use_secondary_unit ?? false);
        $secondaryUnit = mb_strtoupper((string) ($manifest->secondary_unit_type ?: $profile?->default_secondary_unit ?: ''));
        $refLabel = mb_strtoupper((string) ($profile?->ref_label ?: 'B/L'));
        $refValue = trim((string) ($manifest->reference_numbers ?? '')) !== ''
            ? trim((string) $manifest->reference_numbers)
            : '-';

        $unloadingDate = $manifest->voyage?->commence_work_at?->timezone('Asia/Jakarta')->format('d/m/Y')
            ?? $manifest->voyage?->ata?->timezone('Asia/Jakarta')->format('d/m/Y')
            ?? now('Asia/Jakarta')->format('d/m/Y');

        $allDeliveries = $manifest->deliveries
            ->sortBy([
                ['work_date', 'asc'],
                ['shift_number', 'asc'],
                ['trip_sequence', 'asc'],
            ]);

        $filtered = $allDeliveries->filter(function (Delivery $delivery) use ($filterDate, $filterShift): bool {
            if ($filterDate !== null && $filterDate !== '' && $delivery->work_date?->format('Y-m-d') !== $filterDate) {
                return false;
            }
            if ($filterShift !== null && $filterShift !== '' && (string) $delivery->shift_number !== $filterShift) {
                return false;
            }

            return true;
        });

        $lines = [
            "*UPDATE DELIVERY PER DAY ({$category} {$consigneeName})*",
            "*{$refLabel} : {$refValue}*",
            "*( {$vesselName} )*",
            "*( {$voyageNum} )*",
            "*( UNLOADING DATE : {$unloadingDate} )*",
            '',
        ];

        $groupedByDate = $filtered->groupBy(fn (Delivery $d): string => $d->work_date?->format('Y-m-d') ?? 'unknown');

        if ($groupedByDate->isEmpty()) {
            $lines[] = '_Belum ada data ritase pengiriman pada filter ini._';
            $lines[] = '';
        }

        foreach ($groupedByDate as $dateStr => $dateDeliveries) {
            $dateObj = Carbon::parse($dateStr);
            $monthName = self::INDONESIAN_MONTHS[(int) $dateObj->format('n')] ?? mb_strtoupper($dateObj->format('F'));
            $lines[] = 'DATE : ' . $dateObj->format('d') . " {$monthName} " . $dateObj->format('Y');

            $groupedByShift = $dateDeliveries->groupBy(fn (Delivery $d): string => (string) $d->shift_number);

            foreach ($groupedByShift as $shiftNum => $shiftDeliveries) {
                $shiftWord = self::SHIFT_WORDS[$shiftNum] ?? $shiftNum;
                $lines[] = "SHIFT {$shiftNum} ( {$shiftWord} )";

                $no = 1;
                $shiftTotalPrimary = 0.0;
                $shiftTotalSecondary = 0.0;

                foreach ($shiftDeliveries as $delivery) {
                    $plate = mb_strtoupper((string) $delivery->truck_plate);
                    $vendor = $this->shortVendorName((string) ($delivery->transporter?->name ?? 'VENDOR'));
                    $qty1 = $this->formatNumber((float) $delivery->qty_delivered);
                    $shiftTotalPrimary += (float) $delivery->qty_delivered;

                    $unitPart = "{$qty1} {$primaryUnit}";
                    if ($useSecondary && $secondaryUnit !== '' && $delivery->secondary_qty !== null) {
                        $qty2 = $this->formatNumber((float) $delivery->secondary_qty);
                        $shiftTotalSecondary += (float) $delivery->secondary_qty;
                        $unitPart .= " / {$qty2} {$secondaryUnit}";
                    } elseif ($profile?->isBulk()) {
                        $netMt = $this->formatNumber(((float) $delivery->net_weight_kg) / 1000, 2);
                        $unitPart .= " / NETTO {$netMt} MT";
                    }

                    $specText = $this->formatSpecs($delivery->specifications->pluck('spec_label')->all());
                    $specSuffix = $specText !== '' ? " {$specText}" : '';

                    $lines[] = "{$no}. {$plate} - {$vendor} ( {$unitPart} ){$specSuffix}";
                    $no++;
                }

                $dateDash = $dateObj->format('d - m - Y');
                $totalShiftStr = $this->formatNumber($shiftTotalPrimary) . " {$primaryUnit}";
                if ($useSecondary && $secondaryUnit !== '' && $shiftTotalSecondary > 0) {
                    $totalShiftStr .= ' / ' . $this->formatNumber($shiftTotalSecondary) . " {$secondaryUnit}";
                }
                $lines[] = "*TOTAL {$dateDash}, SHIFT {$shiftNum} ( {$shiftWord} ) : {$totalShiftStr}*";
                $lines[] = '';
            }
        }

        $totalDelivered = (float) $allDeliveries->sum('qty_delivered');
        $balance = max(0.0, (float) $manifest->manifest_qty - $totalDelivered);
        $commodityUpper = mb_strtoupper((string) $manifest->commodity_name);

        $lines[] = '*TOTAL DELIVERY*';
        $lines[] = "*{$commodityUpper} : " . $this->formatNumber($totalDelivered) . " {$primaryUnit}*";
        $lines[] = "*BALANCE {$commodityUpper} : " . $this->formatNumber($balance) . " {$primaryUnit}*";
        $lines[] = "*TOTAL {$commodityUpper} " . $this->formatNumber((float) $manifest->manifest_qty) . " {$primaryUnit}*";

        return implode("\n", $lines);
    }

    private function formatSpecs(array $specs): string
    {
        if (count($specs) === 0) {
            return '';
        }

        if (count($specs) === 1) {
            return $specs[0];
        }

        // Combine nicely e.g. "FC 13.5 & 14.4 GSM" if sharing suffix, or join with " & "
        return implode(' & ', $specs);
    }

    private function shortVendorName(string $name): string
    {
        $upper = mb_strtoupper(trim($name));
        if (str_contains($upper, 'PPJK')) {
            return 'PPJK';
        }

        return strtok($upper, ' ') ?: $upper;
    }

    private function formatNumber(float $value, int $maxDecimals = 2): string
    {
        if (abs($value - round($value)) < 0.0001) {
            return number_format($value, 0, ',', '.');
        }

        return rtrim(rtrim(number_format($value, $maxDecimals, ',', '.'), '0'), ',');
    }
}
