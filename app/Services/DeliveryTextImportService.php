<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\CargoManifest;
use App\Models\CargoSpecification;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Models\Partner;
use App\Models\TruckVendor;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DeliveryTextImportService
{
    private const MONTHS_MAP = [
        'JANUARI' => 1, 'JANUARY' => 1, 'JAN' => 1,
        'FEBRUARI' => 2, 'FEBRUARY' => 2, 'FEB' => 2,
        'MARET' => 3, 'MARCH' => 3, 'MAR' => 3,
        'APRIL' => 4, 'APR' => 4,
        'MEI' => 5, 'MAY' => 5,
        'JUNI' => 6, 'JUNE' => 6, 'JUN' => 6,
        'JULI' => 7, 'JULY' => 7, 'JUL' => 7,
        'AGUSTUS' => 8, 'AUGUST' => 8, 'AGU' => 8, 'AUG' => 8,
        'SEPTEMBER' => 9, 'SEP' => 9, 'SEPT' => 9,
        'OKTOBER' => 10, 'OCTOBER' => 10, 'OKT' => 10, 'OCT' => 10,
        'NOVEMBER' => 11, 'NOV' => 11,
        'DESEMBER' => 12, 'DECEMBER' => 12, 'DES' => 12, 'DEC' => 12,
    ];

    /**
     * Parse WhatsApp/plain-text delivery recap into structured trip rows.
     *
     * @return array<int, array<string, mixed>>
     */
    public function parse(string $rawText): array
    {
        $lines = preg_split('/\r\n|\r|\n/', $rawText) ?: [];
        $currentDate = now('Asia/Jakarta')->format('Y-m-d');
        $currentShift = '1';
        $rows = [];

        foreach ($lines as $rawLine) {
            $line = trim(str_replace('*', '', $rawLine));
            if ($line === '') {
                continue;
            }

            // Detect unloading date fallback: ( UNLOADING DATE : 20/11/2026 )
            if (preg_match('/UNLOADING\s+DATE\s*:\s*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/i', $line, $m)) {
                $currentDate = sprintf('%04d-%02d-%02d', (int) $m[3], (int) $m[2], (int) $m[1]);
                continue;
            }

            // Detect DATE : 20 NOVEMBER 2026 or DATE : 20/11/2026
            if (preg_match('/^DATE\s*:\s*(.+)$/i', $line, $m)) {
                $parsed = $this->parseDateString(trim($m[1]));
                if ($parsed !== null) {
                    $currentDate = $parsed;
                }
                continue;
            }

            // Detect SHIFT 1 ( SATU ) / SHIFT 2 ( DUA ) / SHIFT WORK : SHIFT 1
            if (preg_match('/(?:^SHIFT\s+([123])\b|SHIFT\s+WORK\s*:\s*SHIFT\s*([123]))/i', $line, $m)) {
                $currentShift = ! empty($m[1]) ? $m[1] : $m[2];
                continue;
            }

            // Skip totals/summary lines
            if (preg_match('/^(TOTAL|BALANCE)\b/i', $line)) {
                continue;
            }

            // Match trip line (packaged with parentheses):
            // 1. L 8220 UD - PPJK ( 6 SB / 12 ROLL ) FC 13.5 GSM
            // 20. L 9269 UC - PPJK ( 5 SB / 5 ROLL ) FC 13.5 / 14.4 GSM
            if (preg_match(
                '/^(\d+)\.\s*([A-Z0-9\s]+?)\s*-\s*([A-Z0-9\s.&]+?)\s*\(\s*(\d+(?:[.,]\d+)?)\s*[A-Z0-9_\s]+?(?:\/\s*(\d+(?:[.,]\d+)?)\s*[A-Z0-9_\s]+?)?\s*\)\s*(.*)$/i',
                $line,
                $m
            )) {
                $tripSeq = (int) $m[1];
                $truckPlate = mb_strtoupper(preg_replace('/\s+/', ' ', trim($m[2])) ?? trim($m[2]));
                $transporterCode = mb_strtoupper(trim($m[3]));
                $qtyPrimary = (float) str_replace(',', '.', $m[4]);
                $qtySecondary = isset($m[5]) && $m[5] !== '' ? (float) str_replace(',', '.', $m[5]) : null;
                $specRaw = trim($m[6]);

                $rows[] = [
                    'trip_sequence' => $tripSeq,
                    'work_date' => $currentDate,
                    'shift_number' => $currentShift,
                    'truck_plate' => $truckPlate,
                    'transporter_code' => $transporterCode,
                    'driver_name' => null,
                    'qty_delivered' => $qtyPrimary,
                    'secondary_qty' => $qtySecondary,
                    'specs' => $this->parseSpecs($specRaw),
                ];
                continue;
            }

            // Match Wood Pulp / dash-delimited trip line with driver & qty:
            // 1. L 8162 UCE - SBS - MULYONO - 24 UNIT
            // 9. B 9055 TEK - BSA - DAVID BURHANNUDIN EFFENDI - 21 UNIT
            if (preg_match(
                '/^(\d+)\.\s*([A-Z0-9\s]+?)\s*-\s*([A-Z0-9.& ]+?)\s*-\s*(.+?)\s*-\s*(\d+(?:[.,]\d+)?)\s*(?:[A-Z]+)?(?:\s*\/\s*(\d+(?:[.,]\d+)?)\s*[A-Z]+)?\s*(.*)$/i',
                $line,
                $m
            )) {
                $tripSeq = (int) $m[1];
                $truckPlate = mb_strtoupper(preg_replace('/\s+/', ' ', trim($m[2])) ?? trim($m[2]));
                $transporterCode = mb_strtoupper(trim($m[3]));
                $driverName = mb_strtoupper(preg_replace('/\s+/', ' ', trim($m[4])) ?? trim($m[4]));
                $qtyPrimary = (float) str_replace(',', '.', $m[5]);
                $qtySecondary = isset($m[6]) && $m[6] !== '' ? (float) str_replace(',', '.', $m[6]) : null;
                $specRaw = trim($m[7]);

                $rows[] = [
                    'trip_sequence' => $tripSeq,
                    'work_date' => $currentDate,
                    'shift_number' => $currentShift,
                    'truck_plate' => $truckPlate,
                    'transporter_code' => $transporterCode,
                    'driver_name' => $driverName !== '' ? $driverName : null,
                    'qty_delivered' => $qtyPrimary,
                    'secondary_qty' => $qtySecondary,
                    'specs' => $this->parseSpecs($specRaw),
                ];
                continue;
            }

            // Match 3-part dash-delimited trip line without driver:
            // 1. L 8162 UCE - SBS - 24 UNIT
            if (preg_match(
                '/^(\d+)\.\s*([A-Z0-9\s]+?)\s*-\s*([A-Z0-9.& ]+?)\s*-\s*(\d+(?:[.,]\d+)?)\s*(?:[A-Z]+)?(?:\s*\/\s*(\d+(?:[.,]\d+)?)\s*[A-Z]+)?\s*(.*)$/i',
                $line,
                $m
            )) {
                $tripSeq = (int) $m[1];
                $truckPlate = mb_strtoupper(preg_replace('/\s+/', ' ', trim($m[2])) ?? trim($m[2]));
                $transporterCode = mb_strtoupper(trim($m[3]));
                $qtyPrimary = (float) str_replace(',', '.', $m[4]);
                $qtySecondary = isset($m[5]) && $m[5] !== '' ? (float) str_replace(',', '.', $m[5]) : null;
                $specRaw = trim($m[6]);

                $rows[] = [
                    'trip_sequence' => $tripSeq,
                    'work_date' => $currentDate,
                    'shift_number' => $currentShift,
                    'truck_plate' => $truckPlate,
                    'transporter_code' => $transporterCode,
                    'driver_name' => null,
                    'qty_delivered' => $qtyPrimary,
                    'secondary_qty' => $qtySecondary,
                    'specs' => $this->parseSpecs($specRaw),
                ];
            }
        }

        return $rows;
    }

    /**
     * Extract comma-separated NOMAT codes from header lines such as:
     * *NOMAT : 64005148, 64006079, 64004516*
     */
    public function extractNomat(string $rawText): ?string
    {
        $lines = preg_split('/\r\n|\r|\n/', $rawText) ?: [];
        $codes = [];

        foreach ($lines as $rawLine) {
            $line = trim(str_replace('*', '', $rawLine));
            if ($line === '') {
                continue;
            }

            if (preg_match('/^\(?\s*NO\.?\s*(?:MAT|PO|SHIPMENT|LOT)\s*:\s*([^)\r\n]+?)\s*\)?$/i', $line, $m)) {
                $parts = preg_split('/[,;]+/', $m[1]) ?: [];
                foreach ($parts as $part) {
                    $cleaned = trim($part);
                    if ($cleaned !== '' && ! in_array($cleaned, $codes, true)) {
                        $codes[] = $cleaned;
                    }
                }
            }
        }

        return $codes !== [] ? implode(', ', $codes) : null;
    }

    /**
     * Import parsed delivery rows into deliveries & delivery_specifications.
     *
     * @return array{imported_count: int, skipped_count: int, total_qty: float, total_secondary_qty: float, nomat_updated: bool, reference_numbers: ?string}
     */
    public function import(
        CargoManifest $manifest,
        string $rawText,
        ?int $deliveryOrderId = null,
        ?int $defaultTransporterId = null,
        bool $replaceExisting = false,
        string $importMode = 'strict'
    ): array {
        $rows = $this->parse($rawText);
        if ($rows === []) {
            throw new \InvalidArgumentException(
                'Tidak ditemukan baris ritase yang valid. Pastikan format seperti: "1. L 8220 UD - PPJK ( 6 SB / 12 ROLL ) FC 13.5 GSM".'
            );
        }

        $extractedNomat = $this->extractNomat($rawText);
        $manifest->load('cargoProfile');
        $useSecondary = (bool) ($manifest->cargoProfile?->use_secondary_unit ?? false);

        $effectiveMode = $replaceExisting || $importMode === 'replace_all'
            ? 'replace_all'
            : ($importMode === 'append_new' ? 'append_new' : 'strict');
        $isReplaceAll = $effectiveMode === 'replace_all';

        return DB::transaction(function () use (
            $manifest,
            $rows,
            $extractedNomat,
            $deliveryOrderId,
            $defaultTransporterId,
            $isReplaceAll,
            $effectiveMode,
            $useSecondary
        ): array {
            $deliveryOrder = $deliveryOrderId
                ? DeliveryOrder::where('id', $deliveryOrderId)->where('manifest_id', $manifest->id)->firstOrFail()
                : $manifest->deliveryOrders()->first();

            $fallbackTransporter = $defaultTransporterId
                ? Partner::find($defaultTransporterId)
                : ($deliveryOrder?->transporter ?? Partner::where('partner_type', 'transporter')->first() ?? Partner::first());

            if (! $deliveryOrder) {
                $deliveryOrder = $manifest->deliveryOrders()->create([
                    'do_number' => sprintf('DO-IMP-%d-%s', $manifest->id, now('Asia/Jakarta')->format('His')),
                    'transporter_id' => $fallbackTransporter?->id,
                    'allocated_qty' => $manifest->manifest_qty,
                    'allocated_weight_mt' => $manifest->manifest_weight_mt,
                    'status' => 'open',
                ]);
            }

            if ($isReplaceAll) {
                $doIds = DeliveryOrder::where('manifest_id', $manifest->id)->pluck('id');
                if ($doIds->isNotEmpty()) {
                    Delivery::whereIn('delivery_order_id', $doIds)->delete();
                }
            }

            $nomatUpdated = false;
            if ($extractedNomat !== null) {
                if ($isReplaceAll || trim((string) $manifest->reference_numbers) === '') {
                    $newRef = $extractedNomat;
                } else {
                    $existingParts = array_values(array_filter(array_map('trim', preg_split('/[,;]+/', (string) $manifest->reference_numbers) ?: [])));
                    $incomingParts = array_values(array_filter(array_map('trim', preg_split('/[,;]+/', $extractedNomat) ?: [])));
                    $merged = $existingParts;
                    foreach ($incomingParts as $code) {
                        if (! in_array($code, $merged, true)) {
                            $merged[] = $code;
                        }
                    }
                    $newRef = implode(', ', $merged);
                }

                if ($newRef !== (string) $manifest->reference_numbers) {
                    $manifest->update(['reference_numbers' => $newRef]);
                    $nomatUpdated = true;
                }
            }

            $manifestDos = $manifest->deliveryOrders()->orderBy('id')->get();
            $doByTransporter = [];
            foreach ($manifestDos as $existingDo) {
                if ($existingDo->transporter_id && ! isset($doByTransporter[(int) $existingDo->transporter_id])) {
                    $doByTransporter[(int) $existingDo->transporter_id] = $existingDo;
                }
            }

            $partnerCache = [];
            $specCache = [];
            $resolvedRows = [];

            foreach ($rows as $row) {
                $codeKey = $row['transporter_code'];
                if (! array_key_exists($codeKey, $partnerCache)) {
                    $matchedPartner = null;

                    // 1. Check Master Data Vendor Truk (truck_vendors) first
                    $truckVendor = TruckVendor::query()
                        ->whereRaw('UPPER(code) = ?', [$codeKey])
                        ->orWhere('name', 'like', "%{$codeKey}%")
                        ->first();
                    if ($truckVendor && $truckVendor->partner_id) {
                        $matchedPartner = Partner::find($truckVendor->partner_id);
                    }

                    // 2. Fallback to partners with partner_type = transporter
                    if (! $matchedPartner) {
                        $matchedPartner = Partner::query()
                            ->where('partner_type', 'transporter')
                            ->where(function ($q) use ($codeKey): void {
                                $q->whereRaw('UPPER(code) = ?', [$codeKey])
                                    ->orWhere('name', 'like', "%{$codeKey}%");
                            })
                            ->first();
                    }

                    // 3. Auto-register new truck vendor & transporter partner if code is explicit and not yet listed
                    if (! $matchedPartner && $codeKey !== '') {
                        $matchedPartner = Partner::firstOrCreate(
                            ['code' => $codeKey, 'partner_type' => 'transporter'],
                            ['name' => $codeKey]
                        );
                        TruckVendor::firstOrCreate(
                            ['code' => $codeKey],
                            ['partner_id' => $matchedPartner->id, 'name' => $codeKey]
                        );
                    }

                    $partnerCache[$codeKey] = $matchedPartner ?? $fallbackTransporter;
                }

                $transporterId = $partnerCache[$codeKey]?->id ?? $deliveryOrder->transporter_id;
                $resolvedRows[] = [
                    ...$row,
                    'transporter_id' => $transporterId ? (int) $transporterId : null,
                ];
            }

            $skippedCount = 0;
            $rowsToInsert = $resolvedRows;
            if (! $isReplaceAll) {
                [$rowsToInsert, $skippedCount] = $this->filterOrValidateDuplicates(
                    $manifest,
                    $resolvedRows,
                    $useSecondary,
                    $effectiveMode
                );
            }

            $totalQty = 0.0;
            $totalSecondary = 0.0;

            foreach ($rowsToInsert as $row) {
                $transporterId = $row['transporter_id'];
                $rowDeliveryOrder = ($transporterId && isset($doByTransporter[(int) $transporterId]))
                    ? $doByTransporter[(int) $transporterId]
                    : $deliveryOrder;

                $delivery = Delivery::create([
                    'delivery_order_id' => $rowDeliveryOrder->id,
                    'trip_sequence' => $isReplaceAll ? $row['trip_sequence'] : null,
                    'work_date' => $row['work_date'],
                    'shift_number' => $row['shift_number'],
                    'transporter_id' => $transporterId,
                    'truck_plate' => $row['truck_plate'],
                    'driver_name' => $row['driver_name'] ?? null,
                    'qty_delivered' => $row['qty_delivered'],
                    'secondary_qty' => $useSecondary ? $row['secondary_qty'] : null,
                    'gross_weight_kg' => 0,
                    'tare_weight_kg' => 0,
                    'gate_in_at' => Carbon::parse($row['work_date'], 'Asia/Jakarta'),
                    'status' => 'delivered',
                ]);

                $specIds = [];
                foreach ($row['specs'] as $specLabel) {
                    if (! isset($specCache[$specLabel])) {
                        $specCache[$specLabel] = CargoSpecification::firstOrCreate([
                            'manifest_id' => $manifest->id,
                            'spec_label' => $specLabel,
                        ]);
                    }
                    $specIds[] = $specCache[$specLabel]->id;
                }

                if ($specIds !== []) {
                    $delivery->specifications()->sync($specIds);
                }

                $totalQty += $row['qty_delivered'];
                $totalSecondary += (float) ($row['secondary_qty'] ?? 0);
            }

            return [
                'imported_count' => count($rowsToInsert),
                'skipped_count' => $skippedCount,
                'total_qty' => round($totalQty, 2),
                'total_secondary_qty' => round($totalSecondary, 2),
                'nomat_updated' => $nomatUpdated,
                'reference_numbers' => $manifest->reference_numbers,
            ];
        });
    }

    private function parseDateString(string $dateStr): ?string
    {
        if (preg_match('/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/i', $dateStr, $m)) {
            $monthKey = mb_strtoupper($m[2]);
            if (isset(self::MONTHS_MAP[$monthKey])) {
                return sprintf('%04d-%02d-%02d', (int) $m[3], self::MONTHS_MAP[$monthKey], (int) $m[1]);
            }
        }

        if (preg_match('/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/', $dateStr, $m)) {
            return sprintf('%04d-%02d-%02d', (int) $m[3], (int) $m[2], (int) $m[1]);
        }

        return null;
    }

    /**
     * Expand specs like "FC 13.5 & 14.4 GSM" or "FC 13.5 / 14.4 GSM" into ["FC 13.5 GSM", "FC 14.4 GSM"].
     *
     * @return array<int, string>
     */
    private function parseSpecs(string $specRaw): array
    {
        $specRaw = trim($specRaw);
        if ($specRaw === '') {
            return [];
        }

        // Pattern: "FC 13.5 & 14.4 GSM" or "FC 13.5 / 14.4 GSM"
        if (preg_match('/^([A-Z]+)\s+([\d.]+)\s*(?:&|\/|,)\s*([\d.]+)\s*([A-Z]+)$/i', $specRaw, $m)) {
            $prefix = mb_strtoupper($m[1]);
            $suffix = mb_strtoupper($m[4]);

            return [
                "{$prefix} {$m[2]} {$suffix}",
                "{$prefix} {$m[3]} {$suffix}",
            ];
        }

        $parts = preg_split('/\s*(?:&|,)\s*/', $specRaw) ?: [$specRaw];

        return array_values(array_filter(array_map(
            static fn (string $p): string => trim($p),
            $parts
        )));
    }

    /**
     * Validate or filter rows against existing deliveries on the same voyage & manifest,
     * and ensure no duplicate lines exist within the pasted text itself.
     *
     * @param  array<int, array<string, mixed>>  $rows
     * @return array{0: array<int, array<string, mixed>>, 1: int}
     */
    private function filterOrValidateDuplicates(
        CargoManifest $manifest,
        array $rows,
        bool $useSecondary,
        string $importMode
    ): array {
        $seenInBatch = [];
        foreach ($rows as $row) {
            $batchKey = sprintf(
                '%s|%s|%d|%s|%s',
                $row['work_date'],
                $row['shift_number'],
                (int) $row['trip_sequence'],
                mb_strtoupper(trim((string) $row['truck_plate'])),
                (string) ($row['transporter_id'] ?? '')
            );
            if (isset($seenInBatch[$batchKey])) {
                throw new \InvalidArgumentException(sprintf(
                    'Terdapat baris ritase ganda di dalam teks yang diimpor: #%d %s (%s, Shift %s). Periksa kembali teks sebelum mengimpor.',
                    (int) $row['trip_sequence'],
                    $row['truck_plate'],
                    Carbon::parse($row['work_date'])->format('d/m/Y'),
                    $row['shift_number']
                ));
            }
            $seenInBatch[$batchKey] = true;
        }

        $manifest->loadMissing('voyage.vessel');
        $voyage = $manifest->voyage;

        $existingDeliveries = Delivery::query()
            ->with('specifications')
            ->whereHas('deliveryOrder.manifest', function ($q) use ($manifest): void {
                $q->where('voyage_id', $manifest->voyage_id)
                    ->where('id', $manifest->id);
            })
            ->get();

        if ($existingDeliveries->isEmpty()) {
            return [$rows, 0];
        }

        $existingCounts = [];
        foreach ($existingDeliveries as $existing) {
            $specs = $existing->specifications
                ->pluck('spec_label')
                ->map(static fn (string $s): string => mb_strtoupper(trim($s)))
                ->sort()
                ->values()
                ->implode(',');

            $key = $this->buildDeliveryFingerprint(
                workDate: $existing->work_date?->format('Y-m-d') ?? '',
                shiftNumber: (string) $existing->shift_number,
                truckPlate: (string) $existing->truck_plate,
                transporterId: $existing->transporter_id ? (int) $existing->transporter_id : null,
                qtyPrimary: (float) $existing->qty_delivered,
                qtySecondary: $useSecondary && $existing->secondary_qty !== null ? (float) $existing->secondary_qty : null,
                specsKey: $specs
            );

            $existingCounts[$key] = ($existingCounts[$key] ?? 0) + 1;
        }

        $incomingCounts = [];
        $duplicateSamples = [];
        $duplicateCount = 0;
        $newRows = [];

        foreach ($rows as $row) {
            $specs = collect($row['specs'] ?? [])
                ->map(static fn (string $s): string => mb_strtoupper(trim($s)))
                ->sort()
                ->values()
                ->implode(',');

            $key = $this->buildDeliveryFingerprint(
                workDate: (string) $row['work_date'],
                shiftNumber: (string) $row['shift_number'],
                truckPlate: (string) $row['truck_plate'],
                transporterId: $row['transporter_id'] ?? null,
                qtyPrimary: (float) $row['qty_delivered'],
                qtySecondary: $useSecondary && $row['secondary_qty'] !== null ? (float) $row['secondary_qty'] : null,
                specsKey: $specs
            );

            $incomingCounts[$key] = ($incomingCounts[$key] ?? 0) + 1;

            if ($incomingCounts[$key] <= ($existingCounts[$key] ?? 0)) {
                $duplicateCount++;
                if (count($duplicateSamples) < 3) {
                    $duplicateSamples[] = sprintf(
                        '%s Shift %s - %s (%s)',
                        Carbon::parse($row['work_date'])->format('d/m/Y'),
                        $row['shift_number'],
                        $row['truck_plate'],
                        rtrim(rtrim(number_format((float) $row['qty_delivered'], 3, '.', ''), '0'), '.')
                    );
                }
            } else {
                $newRows[] = $row;
            }
        }

        if ($duplicateCount > 0 && $importMode === 'strict') {
            $voyageLabel = $voyage
                ? sprintf('%s Voyage %s', $voyage->vessel?->vessel_name ?? 'Kapal', $voyage->voyage_number)
                : 'Voyage ini';

            throw new \InvalidArgumentException(sprintf(
                'Import dibatalkan karena ditemukan %d data ritase yang sudah terdaftar pada %s / Manifest %s (%s): %s. Pilih mode "Tambahkan data baru saja" atau "Timpa data lama" jika ingin melanjutkan.',
                $duplicateCount,
                $voyageLabel,
                $manifest->bl_number,
                $manifest->commodity_name,
                implode('; ', $duplicateSamples)
            ));
        }

        if ($importMode === 'append_new' && $newRows === []) {
            throw new \InvalidArgumentException(sprintf(
                'Tidak ada data ritase baru untuk ditambahkan. Semua %d baris pada teks sudah terdaftar di manifest %s.',
                count($rows),
                $manifest->bl_number
            ));
        }

        return [$newRows, $duplicateCount];
    }

    private function buildDeliveryFingerprint(
        string $workDate,
        string $shiftNumber,
        string $truckPlate,
        ?int $transporterId,
        float $qtyPrimary,
        ?float $qtySecondary,
        string $specsKey
    ): string {
        return sprintf(
            '%s|%s|%s|%s|%.3f|%s|%s',
            $workDate,
            $shiftNumber,
            mb_strtoupper(preg_replace('/\s+/', ' ', trim($truckPlate)) ?? trim($truckPlate)),
            (string) ($transporterId ?? ''),
            $qtyPrimary,
            $qtySecondary !== null ? sprintf('%.3f', $qtySecondary) : '',
            $specsKey
        );
    }
}
