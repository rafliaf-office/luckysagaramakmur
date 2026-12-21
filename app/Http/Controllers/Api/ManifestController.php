<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CargoManifest;
use App\Models\CargoProfile;
use App\Models\CargoSpecification;
use App\Models\CargoUnit;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Models\Partner;
use App\Models\Voyage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class ManifestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', CargoManifest::class);

        $query = CargoManifest::with(['voyage.vessel', 'cargoProfile', 'consignee'])
            ->withSum('deliveries as delivered_primary_sum', 'qty_delivered')
            ->withSum('deliveries as delivered_net_kg_sum', 'net_weight_kg')
            ->withSum('bulkTallyLogs as bulk_tally_mt_sum', 'weight_mt')
            ->orderBy('id', 'asc');

        if ($request->filled('handling_mode')) {
            $mode = $request->string('handling_mode')->toString();
            $query->whereHas('cargoProfile', fn ($q) => $q->where('handling_mode', $mode));
        }

        $manifests = $query->get()->map(static function (CargoManifest $m): array {
            $isBulk = $m->cargoProfile?->isBulk() ?? false;
            $delivered = (float) ($m->delivered_primary_sum ?? 0);
            $balance = max(0.0, (float) $m->manifest_qty - $delivered);

            $shrink = null;
            if ($isBulk) {
                $targetMt = (float) $m->manifest_weight_mt;
                $tallyMt = (float) ($m->bulk_tally_mt_sum ?? 0);
                $truckMt = (float) ($m->delivered_net_kg_sum ?? 0) / 1000;
                $realizedMt = $tallyMt > 0 ? $tallyMt : $truckMt;
                $diffMt = $targetMt - $realizedMt;
                $shrinkagePct = $targetMt > 0 ? ($diffMt / $targetMt) * 100 : 0.0;
                $shrink = [
                    'target_mt' => $targetMt,
                    'tally_mt' => $tallyMt,
                    'truck_mt' => $truckMt,
                    'realized_mt' => $realizedMt,
                    'diff_mt' => $diffMt,
                    'shrinkage_pct' => round($shrinkagePct, 2),
                    'is_alert' => $shrinkagePct > 0.5,
                ];
            }

            return [
                'id' => $m->id,
                'bl_number' => $m->bl_number,
                'commodity_name' => $m->commodity_name,
                'cargo_category' => $m->cargo_category,
                'manifest_qty' => (float) $m->manifest_qty,
                'unit_type' => $m->unit_type,
                'manifest_weight_mt' => (float) $m->manifest_weight_mt,
                'delivered_qty' => $delivered,
                'balance_qty' => $balance,
                'voyage' => [
                    'id' => $m->voyage_id,
                    'voyage_number' => $m->voyage?->voyage_number,
                    'vessel_name' => $m->voyage?->vessel?->vessel_name,
                ],
                'consignee_name' => $m->consignee?->name,
                'cargo_profile' => $m->cargoProfile,
                'shrinkage' => $shrink,
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar manifest berhasil dimuat.',
            'data' => ['manifests' => $manifests],
        ]);
    }

    public function store(Request $request, Voyage $voyage): JsonResponse
    {
        Gate::authorize('create', CargoManifest::class);

        $request->merge([
            'bl_number' => trim((string) $request->input('bl_number', '')),
        ]);

        $validated = $request->validate([
            'cargo_profile_id' => ['required', 'exists:cargo_profiles,id'],
            'consignee_id' => ['required', 'exists:partners,id'],
            'bl_number' => ['required', 'string', 'max:100'],
            'reference_numbers' => ['nullable', 'string'],
            'cargo_category' => ['required', 'string', 'max:80'],
            'commodity_name' => ['required', 'string', 'max:255'],
            'manifest_qty' => ['required', 'numeric', 'min:0'],
            'unit_type' => ['required', 'string', 'max:30'],
            'manifest_secondary_qty' => ['nullable', 'numeric', 'min:0'],
            'secondary_unit_type' => ['nullable', 'string', 'max:30'],
            'manifest_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'manifest_gross_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'manifest_net_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'origin_port' => ['nullable', 'string', 'max:100'],
            'destination_port' => ['nullable', 'string', 'max:100'],
            'specs_input' => ['nullable', 'string'],
        ]);

        $profile = CargoProfile::findOrFail($validated['cargo_profile_id']);
        if (! $profile->use_secondary_unit) {
            $validated['manifest_secondary_qty'] = null;
            $validated['secondary_unit_type'] = null;
        }

        $grossMt = isset($validated['manifest_gross_weight_mt']) && $validated['manifest_gross_weight_mt'] !== ''
            ? (float) $validated['manifest_gross_weight_mt']
            : null;
        $netMt = isset($validated['manifest_net_weight_mt']) && $validated['manifest_net_weight_mt'] !== ''
            ? (float) $validated['manifest_net_weight_mt']
            : null;
        $validated['manifest_gross_weight_mt'] = $grossMt;
        $validated['manifest_net_weight_mt'] = $netMt;
        $validated['manifest_weight_mt'] = $grossMt ?? $netMt ?? (float) ($validated['manifest_weight_mt'] ?? 0);

        $manifest = $voyage->manifests()->create([
            ...$validated,
            'vessel_id' => $voyage->vessel_id,
        ]);

        if (! empty($validated['specs_input'])) {
            $specs = array_filter(array_map('trim', explode(',', $validated['specs_input'])));
            foreach ($specs as $label) {
                CargoSpecification::create([
                    'manifest_id' => $manifest->id,
                    'spec_label' => $label,
                ]);
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Manifest muatan berhasil ditambahkan.',
            'data' => ['manifest' => $manifest],
        ], Response::HTTP_CREATED);
    }

    public function update(Request $request, CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('update', $manifest);

        $request->merge([
            'bl_number' => trim((string) $request->input('bl_number', '')),
        ]);

        $validated = $request->validate([
            'cargo_profile_id' => ['required', 'exists:cargo_profiles,id'],
            'consignee_id' => ['required', 'exists:partners,id'],
            'bl_number' => ['required', 'string', 'max:100'],
            'reference_numbers' => ['nullable', 'string'],
            'cargo_category' => ['required', 'string', 'max:80'],
            'commodity_name' => ['required', 'string', 'max:255'],
            'manifest_qty' => ['required', 'numeric', 'min:0'],
            'unit_type' => ['required', 'string', 'max:30'],
            'manifest_secondary_qty' => ['nullable', 'numeric', 'min:0'],
            'secondary_unit_type' => ['nullable', 'string', 'max:30'],
            'manifest_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'manifest_gross_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'manifest_net_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'origin_port' => ['nullable', 'string', 'max:100'],
            'destination_port' => ['nullable', 'string', 'max:100'],
            'specs_input' => ['nullable', 'string'],
        ]);

        $profile = CargoProfile::findOrFail($validated['cargo_profile_id']);
        if (! $profile->use_secondary_unit) {
            $validated['manifest_secondary_qty'] = null;
            $validated['secondary_unit_type'] = null;
        }

        $specsInput = $validated['specs_input'] ?? null;
        unset($validated['specs_input']);

        $grossMt = isset($validated['manifest_gross_weight_mt']) && $validated['manifest_gross_weight_mt'] !== ''
            ? (float) $validated['manifest_gross_weight_mt']
            : null;
        $netMt = isset($validated['manifest_net_weight_mt']) && $validated['manifest_net_weight_mt'] !== ''
            ? (float) $validated['manifest_net_weight_mt']
            : null;
        $validated['manifest_gross_weight_mt'] = $grossMt;
        $validated['manifest_net_weight_mt'] = $netMt;
        $validated['manifest_weight_mt'] = $grossMt ?? $netMt ?? (float) ($validated['manifest_weight_mt'] ?? 0);

        $manifest->update($validated);

        if ($specsInput !== null) {
            $desiredLabels = array_values(array_unique(array_filter(array_map('trim', explode(',', $specsInput)))));
            $existingSpecs = $manifest->specifications()->get();
            $existingLabels = $existingSpecs->pluck('spec_label')->all();

            foreach ($desiredLabels as $label) {
                if (! in_array($label, $existingLabels, true)) {
                    CargoSpecification::create([
                        'manifest_id' => $manifest->id,
                        'spec_label' => $label,
                    ]);
                }
            }

            foreach ($existingSpecs as $spec) {
                if (! in_array($spec->spec_label, $desiredLabels, true) && ! $spec->deliveries()->exists()) {
                    $spec->delete();
                }
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Manifest muatan berhasil diperbarui.',
            'data' => ['manifest' => $manifest->fresh(['cargoProfile', 'consignee', 'specifications'])],
        ]);
    }

    public function show(CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('view', $manifest);

        $manifest->load([
            'voyage.vessel',
            'cargoProfile',
            'consignee',
            'specifications',
            'units',
            'bulkTallyLogs.tallyUser',
            'deliveryOrders.transporter',
            'deliveries.transporter',
            'deliveries.specifications',
            'deliveries.deliveryOrder',
        ]);

        $deliveredPrimary = $manifest->deliveredPrimaryQty();
        $deliveredSecondary = $manifest->deliveredSecondaryQty();
        $balancePrimary = $manifest->balancePrimaryQty();
        $shrinkage = $manifest->shrinkageStats();

        $transporters = Partner::where('partner_type', 'transporter')->orderBy('name')->get();
        $truckPlates = Delivery::query()
            ->select('truck_plate')
            ->distinct()
            ->orderBy('truck_plate')
            ->pluck('truck_plate')
            ->values();

        $workDates = $manifest->deliveries
            ->pluck('work_date')
            ->filter()
            ->map(static fn ($d): string => $d->format('Y-m-d'))
            ->unique()
            ->sort()
            ->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Detail manifest berhasil dimuat.',
            'data' => [
                'manifest' => $manifest,
                'summary' => [
                    'target_qty' => (float) $manifest->manifest_qty,
                    'delivered_primary' => $deliveredPrimary,
                    'delivered_secondary' => $deliveredSecondary,
                    'balance_primary' => $balancePrimary,
                ],
                'shrinkage' => $shrinkage,
                'transporters' => $transporters,
                'cargo_profiles' => CargoProfile::where('is_active', true)->orderBy('id')->get(),
                'consignees' => Partner::whereIn('partner_type', ['consignee', 'shipper'])->orderBy('name')->get(),
                'truck_plates' => $truckPlates,
                'work_dates' => $workDates,
                'deliveries' => $manifest->deliveries->sortBy([['trip_sequence', 'asc'], ['id', 'asc']])->values()->map(static fn (Delivery $d): array => [
                    'id' => $d->id,
                    'delivery_order_id' => $d->delivery_order_id,
                    'transporter_id' => $d->transporter_id,
                    'trip_sequence' => $d->trip_sequence,
                    'sj_number' => $d->sj_number,
                    'qr_token' => $d->qr_token,
                    'work_date' => $d->work_date?->format('Y-m-d'),
                    'work_date_formatted' => $d->work_date?->format('d/m/Y'),
                    'shift_number' => $d->shift_number,
                    'truck_plate' => $d->truck_plate,
                    'driver_name' => $d->driver_name,
                    'transporter_name' => $d->transporter?->name,
                    'do_number' => $d->deliveryOrder?->do_number,
                    'qty_delivered' => (float) $d->qty_delivered,
                    'secondary_qty' => $d->secondary_qty !== null ? (float) $d->secondary_qty : null,
                    'gross_weight_kg' => (float) $d->gross_weight_kg,
                    'tare_weight_kg' => (float) $d->tare_weight_kg,
                    'net_weight_kg' => (float) $d->net_weight_kg,
                    'status' => $d->status,
                    'specification_ids' => $d->specifications->pluck('id')->values(),
                    'specifications' => $d->specifications->pluck('spec_label')->values(),
                ]),
                'bulk_tally_logs' => $manifest->bulkTallyLogs->sortBy('id')->values()->map(static fn ($log): array => [
                    'id' => $log->id,
                    'work_date' => $log->work_date?->format('d/m/Y'),
                    'shift_number' => $log->shift_number,
                    'hatch_number' => $log->hatch_number,
                    'equipment_used' => $log->equipment_used,
                    'weight_mt' => (float) $log->weight_mt,
                    'measurement_method' => $log->measurement_method,
                    'tally_by_name' => $log->tallyUser?->name,
                    'notes' => $log->notes,
                ])->values(),
            ],
        ]);
    }

    public function storeDeliveryOrder(Request $request, CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('create', CargoManifest::class);

        $validated = $request->validate([
            'do_number' => ['required', 'string', 'max:80', 'unique:delivery_orders,do_number'],
            'transporter_id' => ['required', 'exists:partners,id'],
            'allocated_qty' => ['required', 'numeric', 'min:0.01'],
            'allocated_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'valid_until' => ['nullable', 'date'],
            'destination_address' => ['nullable', 'string'],
        ]);

        $do = $manifest->deliveryOrders()->create([
            ...$validated,
            'allocated_weight_mt' => $validated['allocated_weight_mt'] ?? 0,
            'status' => 'open',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Delivery Order (DO) baru berhasil dibuat.',
            'data' => ['delivery_order' => $do->load('transporter')],
        ], Response::HTTP_CREATED);
    }

    public function updateDeliveryOrder(
        Request $request,
        CargoManifest $manifest,
        DeliveryOrder $deliveryOrder
    ): JsonResponse {
        Gate::authorize('update', $manifest);

        if ((int) $deliveryOrder->manifest_id !== (int) $manifest->id) {
            abort(Response::HTTP_NOT_FOUND, 'Delivery Order tidak ditemukan pada manifest ini.');
        }

        $request->merge([
            'do_number' => trim((string) $request->input('do_number', '')),
        ]);

        $validated = $request->validate([
            'do_number' => ['required', 'string', 'max:80', Rule::unique('delivery_orders', 'do_number')->ignore($deliveryOrder->id)],
            'transporter_id' => ['required', 'exists:partners,id'],
            'allocated_qty' => ['required', 'numeric', 'min:0.01'],
            'allocated_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'status' => ['nullable', 'in:open,partial,closed,cancelled'],
        ], [
            'do_number.unique' => 'Nomor DO sudah terdaftar. Gunakan nomor DO yang berbeda.',
        ]);

        $deliveryOrder->update([
            'do_number' => $validated['do_number'],
            'transporter_id' => $validated['transporter_id'],
            'allocated_qty' => $validated['allocated_qty'],
            'allocated_weight_mt' => $validated['allocated_weight_mt'] ?? $deliveryOrder->allocated_weight_mt,
            'status' => $validated['status'] ?? $deliveryOrder->status,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Delivery Order (DO) berhasil diperbarui.',
            'data' => ['delivery_order' => $deliveryOrder->fresh('transporter')],
        ]);
    }

    public function destroyDeliveryOrder(CargoManifest $manifest, DeliveryOrder $deliveryOrder): JsonResponse
    {
        Gate::authorize('delete', $manifest);

        if ((int) $deliveryOrder->manifest_id !== (int) $manifest->id) {
            abort(Response::HTTP_NOT_FOUND, 'Delivery Order tidak ditemukan pada manifest ini.');
        }

        $deliveryCount = $deliveryOrder->deliveries()->count();
        if ($deliveryCount > 0) {
            return response()->json([
                'status' => 'error',
                'message' => sprintf(
                    'DO %s tidak dapat dihapus karena masih digunakan oleh %d ritase pengiriman.',
                    $deliveryOrder->do_number,
                    $deliveryCount
                ),
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $doNumber = $deliveryOrder->do_number;
        $deliveryOrder->delete();

        return response()->json([
            'status' => 'success',
            'message' => "Delivery Order ({$doNumber}) berhasil dihapus.",
        ]);
    }

    public function storeSpecification(Request $request, CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('create', CargoManifest::class);

        $validated = $request->validate([
            'spec_label' => ['required', 'string', 'max:100'],
            'nomat_code' => ['nullable', 'string', 'max:80'],
        ]);

        $spec = $manifest->specifications()->create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Spesifikasi berhasil ditambahkan.',
            'data' => ['specification' => $spec],
        ], Response::HTTP_CREATED);
    }

    public function updateSpecification(
        Request $request,
        CargoManifest $manifest,
        CargoSpecification $specification
    ): JsonResponse {
        Gate::authorize('create', CargoManifest::class);

        if ((int) $specification->manifest_id !== (int) $manifest->id) {
            abort(404);
        }

        $validated = $request->validate([
            'spec_label' => ['required', 'string', 'max:100'],
            'nomat_code' => ['nullable', 'string', 'max:80'],
        ]);

        $specification->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Spesifikasi berhasil diperbarui.',
            'data' => ['specification' => $specification->fresh()],
        ]);
    }

    public function destroySpecification(
        CargoManifest $manifest,
        CargoSpecification $specification
    ): JsonResponse {
        Gate::authorize('create', CargoManifest::class);

        if ((int) $specification->manifest_id !== (int) $manifest->id) {
            abort(404);
        }

        $usageCount = $specification->deliveries()->count();
        if ($usageCount > 0) {
            return response()->json([
                'status' => 'error',
                'message' => sprintf(
                    'Spesifikasi %s tidak dapat dihapus karena masih digunakan oleh %d ritase pengiriman.',
                    $specification->spec_label,
                    $usageCount
                ),
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $label = $specification->spec_label;
        $specification->delete();

        return response()->json([
            'status' => 'success',
            'message' => "Spesifikasi ({$label}) berhasil dihapus.",
        ]);
    }

    public function storeUnit(Request $request, CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('recordTally', $manifest);

        $validated = $request->validate([
            'unit_identifier' => ['required', 'string', 'max:80'],
            'container_size' => ['nullable', 'string', 'max:30'],
            'seal_number' => ['nullable', 'string', 'max:60'],
            'gross_weight_kg' => ['nullable', 'numeric', 'min:0'],
            'hatch_number' => ['nullable', 'string', 'max:30'],
            'condition_status' => ['required', 'string', 'max:40'],
            'damage_notes' => ['nullable', 'string'],
        ]);

        $validated['gross_weight_kg'] = (float) ($validated['gross_weight_kg'] ?? 0);

        $unit = CargoUnit::create([
            ...$validated,
            'manifest_id' => $manifest->id,
            'current_status' => 'discharged',
            'discharged_at' => now('Asia/Jakarta'),
            'tally_by' => $request->user()->id,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Unit kargo berhasil dicatat.',
            'data' => ['unit' => $unit],
        ], Response::HTTP_CREATED);
    }

    public function destroy(CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('delete', $manifest);

        $connected = [];
        $deliveryCount = $manifest->deliveries()->count();
        $doCount = $manifest->deliveryOrders()->count();
        $bulkLogCount = $manifest->bulkTallyLogs()->count();
        $unitCount = $manifest->units()->count();

        if ($deliveryCount > 0) {
            $connected[] = "{$deliveryCount} riwayat ritase";
        }
        if ($doCount > 0) {
            $connected[] = "{$doCount} Delivery Order (DO)";
        }
        if ($bulkLogCount > 0) {
            $connected[] = "{$bulkLogCount} log tally curah";
        }
        if ($unitCount > 0) {
            $connected[] = "{$unitCount} unit kargo";
        }

        if ($connected !== []) {
            return response()->json([
                'status' => 'error',
                'message' => 'Manifest tidak dapat dihapus karena masih terhubung dengan ' . implode(', ', $connected) . '.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $manifest->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Manifest berhasil dihapus.',
        ]);
    }
}
