<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BulkTallyLog;
use App\Models\CargoManifest;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Services\DeliveryTextImportService;
use App\Services\WhatsAppRecapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class DeliveryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Delivery::class);

        $query = Delivery::with([
            'deliveryOrder.manifest.voyage.vessel',
            'deliveryOrder.manifest.cargoProfile',
            'transporter',
            'specifications',
            'securityUser',
        ])->orderBy('work_date', 'asc')->orderBy('id', 'asc');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('q')) {
            $q = trim($request->string('q')->toString());
            $query->where(function ($sub) use ($q): void {
                $sub->where('truck_plate', 'like', "%{$q}%")
                    ->orWhere('sj_number', 'like', "%{$q}%")
                    ->orWhere('driver_name', 'like', "%{$q}%");
            });
        }

        $deliveries = $query->limit(100)->get()->map(static function (Delivery $d): array {
            $manifest = $d->deliveryOrder?->manifest;

            return [
                'id' => $d->id,
                'trip_sequence' => $d->trip_sequence,
                'sj_number' => $d->sj_number,
                'qr_token' => $d->qr_token,
                'work_date' => $d->work_date?->format('d/m/Y'),
                'shift_number' => $d->shift_number,
                'truck_plate' => $d->truck_plate,
                'driver_name' => $d->driver_name,
                'transporter_name' => $d->transporter?->name,
                'commodity_name' => $manifest?->commodity_name,
                'vessel_name' => $manifest?->voyage?->vessel?->vessel_name,
                'unit_type' => $manifest?->unit_type,
                'qty_delivered' => (float) $d->qty_delivered,
                'secondary_qty' => $d->secondary_qty !== null ? (float) $d->secondary_qty : null,
                'gross_weight_kg' => (float) $d->gross_weight_kg,
                'net_weight_kg' => (float) $d->net_weight_kg,
                'status' => $d->status,
                'pod_receiver_name' => $d->pod_receiver_name,
                'manifest_id' => $manifest?->id,
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar pengiriman berhasil dimuat.',
            'data' => ['deliveries' => $deliveries],
        ]);
    }

    public function show(Delivery $delivery): JsonResponse
    {
        Gate::authorize('view', $delivery);

        $delivery->load([
            'deliveryOrder.manifest.voyage.vessel',
            'deliveryOrder.manifest.voyage.terminal',
            'deliveryOrder.manifest.voyage.agent',
            'deliveryOrder.manifest.cargoProfile',
            'deliveryOrder.manifest.consignee',
            'transporter',
            'specifications',
        ]);

        $manifest = $delivery->deliveryOrder?->manifest;
        $voyage = $manifest?->voyage;

        return response()->json([
            'status' => 'success',
            'message' => 'Detail surat jalan berhasil dimuat.',
            'data' => [
                'delivery' => [
                    'id' => $delivery->id,
                    'trip_sequence' => $delivery->trip_sequence,
                    'sj_number' => $delivery->sj_number,
                    'qr_token' => $delivery->qr_token,
                    'work_date' => $delivery->work_date?->format('Y-m-d'),
                    'work_date_formatted' => $delivery->work_date?->format('d/m/Y'),
                    'shift_number' => $delivery->shift_number,
                    'truck_plate' => $delivery->truck_plate,
                    'driver_name' => $delivery->driver_name,
                    'qty_delivered' => (float) $delivery->qty_delivered,
                    'secondary_qty' => $delivery->secondary_qty !== null ? (float) $delivery->secondary_qty : null,
                    'gross_weight_kg' => (float) $delivery->gross_weight_kg,
                    'tare_weight_kg' => (float) $delivery->tare_weight_kg,
                    'net_weight_kg' => (float) $delivery->net_weight_kg,
                    'status' => $delivery->status,
                    'pod_receiver_name' => $delivery->pod_receiver_name,
                    'transporter_name' => $delivery->transporter?->name,
                    'do_number' => $delivery->deliveryOrder?->do_number,
                    'specifications' => $delivery->specifications->pluck('spec_label')->values(),
                ],
                'manifest' => $manifest ? [
                    'id' => $manifest->id,
                    'bl_number' => $manifest->bl_number,
                    'reference_numbers' => $manifest->reference_numbers,
                    'commodity_name' => $manifest->commodity_name,
                    'cargo_category' => $manifest->cargo_category,
                    'unit_type' => $manifest->unit_type,
                    'secondary_unit_type' => $manifest->secondary_unit_type,
                    'origin_port' => $manifest->origin_port,
                    'destination_port' => $manifest->destination_port,
                    'consignee_name' => $manifest->consignee?->name,
                    'consignee_address' => $manifest->consignee?->address,
                    'specifications' => $manifest->specifications->map(static fn ($sp): array => [
                        'id' => $sp->id,
                        'spec_label' => $sp->spec_label,
                        'nomat_code' => $sp->nomat_code,
                    ])->values(),
                    'cargo_profile' => $manifest->cargoProfile,
                ] : null,
                'voyage' => $voyage ? [
                    'id' => $voyage->id,
                    'voyage_number' => $voyage->voyage_number,
                    'operation_type' => $voyage->operation_type,
                    'berth_location' => $voyage->berth_location,
                    'eta' => $voyage->eta?->format('Y-m-d\TH:i'),
                    'etd' => $voyage->etd?->format('Y-m-d\TH:i'),
                    'vessel_id' => $voyage->vessel_id,
                    'vessel_name' => $voyage->vessel?->vessel_name,
                    'terminal_name' => $voyage->terminal?->terminal_name,
                    'agent_name' => $voyage->agent?->name,
                ] : null,
            ],
        ]);
    }

    public function store(Request $request, CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('create', Delivery::class);

        $manifest->load('cargoProfile');
        $profile = $manifest->cargoProfile;
        $isBulk = $profile?->isBulk() ?? false;
        $requireWeighbridge = (bool) ($profile?->require_weighbridge ?? false);

        $validated = $request->validate([
            'delivery_order_id' => ['required', 'exists:delivery_orders,id'],
            'work_date' => ['required', 'date'],
            'shift_number' => ['required', 'in:1,2,3'],
            'transporter_id' => ['required', 'exists:partners,id'],
            'truck_plate' => ['required', 'string', 'max:30'],
            'driver_name' => ['nullable', 'string', 'max:100'],
            'driver_phone' => ['nullable', 'string', 'max:40'],
            'qty_delivered' => ['required', 'numeric', 'min:0.01'],
            'secondary_qty' => ['nullable', 'numeric', 'min:0'],
            'gross_weight_kg' => ['nullable', 'numeric', 'min:0'],
            'tare_weight_kg' => ['nullable', 'numeric', 'min:0'],
            'specification_ids' => ['nullable', 'array'],
            'specification_ids.*' => ['exists:cargo_specifications,id'],
        ]);

        $deliveryOrder = DeliveryOrder::where('id', $validated['delivery_order_id'])
            ->where('manifest_id', $manifest->id)
            ->firstOrFail();

        $gross = (float) ($validated['gross_weight_kg'] ?? 0);
        $tare = (float) ($validated['tare_weight_kg'] ?? 0);
        $qtyDelivered = (float) $validated['qty_delivered'];

        if ($isBulk && $gross > 0 && $gross > $tare && $qtyDelivered <= 0) {
            $qtyDelivered = round(($gross - $tare) / 1000, 3);
        }

        $delivery = Delivery::create([
            'delivery_order_id' => $deliveryOrder->id,
            'work_date' => $validated['work_date'],
            'shift_number' => $validated['shift_number'],
            'transporter_id' => $validated['transporter_id'],
            'truck_plate' => mb_strtoupper(trim($validated['truck_plate'])),
            'driver_name' => $validated['driver_name'] ?? null,
            'driver_phone' => $validated['driver_phone'] ?? null,
            'qty_delivered' => $qtyDelivered,
            'secondary_qty' => ($profile?->use_secondary_unit ?? false) ? ($validated['secondary_qty'] ?? null) : null,
            'gross_weight_kg' => $gross,
            'tare_weight_kg' => $tare,
            'gate_in_at' => now('Asia/Jakarta'),
            'status' => 'loading',
        ]);

        if (! empty($validated['specification_ids'])) {
            $delivery->specifications()->sync($validated['specification_ids']);
        }

        $deliveryOrder->refreshProgressStatus();

        return response()->json([
            'status' => 'success',
            'message' => "Ritase #{$delivery->trip_sequence} ({$delivery->truck_plate}) berhasil dicatat.",
            'data' => ['delivery' => $delivery],
        ], Response::HTTP_CREATED);
    }

    public function update(Request $request, Delivery $delivery): JsonResponse
    {
        Gate::authorize('create', Delivery::class);

        $delivery->load('deliveryOrder.manifest.cargoProfile');
        $manifest = $delivery->deliveryOrder?->manifest;
        $profile = $manifest?->cargoProfile;
        $isBulk = $profile?->isBulk() ?? false;

        $validated = $request->validate([
            'delivery_order_id' => ['required', 'exists:delivery_orders,id'],
            'work_date' => ['required', 'date'],
            'shift_number' => ['required', 'in:1,2,3'],
            'transporter_id' => ['required', 'exists:partners,id'],
            'truck_plate' => ['required', 'string', 'max:30'],
            'driver_name' => ['nullable', 'string', 'max:100'],
            'qty_delivered' => ['required', 'numeric', 'min:0.01'],
            'secondary_qty' => ['nullable', 'numeric', 'min:0'],
            'gross_weight_kg' => ['nullable', 'numeric', 'min:0'],
            'tare_weight_kg' => ['nullable', 'numeric', 'min:0'],
            'specification_ids' => ['nullable', 'array'],
            'specification_ids.*' => ['exists:cargo_specifications,id'],
        ]);

        $oldDeliveryOrder = $delivery->deliveryOrder;
        $deliveryOrder = DeliveryOrder::where('id', $validated['delivery_order_id'])
            ->when($manifest, fn ($q) => $q->where('manifest_id', $manifest->id))
            ->firstOrFail();

        $gross = (float) ($validated['gross_weight_kg'] ?? 0);
        $tare = (float) ($validated['tare_weight_kg'] ?? 0);
        $qtyDelivered = (float) $validated['qty_delivered'];

        if ($isBulk && $gross > 0 && $gross > $tare && $qtyDelivered <= 0) {
            $qtyDelivered = round(($gross - $tare) / 1000, 3);
        }

        $delivery->update([
            'delivery_order_id' => $deliveryOrder->id,
            'work_date' => $validated['work_date'],
            'shift_number' => $validated['shift_number'],
            'transporter_id' => $validated['transporter_id'],
            'truck_plate' => mb_strtoupper(trim($validated['truck_plate'])),
            'driver_name' => $validated['driver_name'] ?? null,
            'qty_delivered' => $qtyDelivered,
            'secondary_qty' => ($profile?->use_secondary_unit ?? false) ? ($validated['secondary_qty'] ?? null) : null,
            'gross_weight_kg' => $gross,
            'tare_weight_kg' => $tare,
        ]);

        $delivery->specifications()->sync($validated['specification_ids'] ?? []);

        if ($oldDeliveryOrder && $oldDeliveryOrder->id !== $deliveryOrder->id) {
            $oldDeliveryOrder->refreshProgressStatus();
        }
        $deliveryOrder->refreshProgressStatus();

        return response()->json([
            'status' => 'success',
            'message' => "Ritase #{$delivery->trip_sequence} ({$delivery->truck_plate}) berhasil diperbarui.",
            'data' => ['delivery' => $delivery->fresh(['transporter', 'specifications', 'deliveryOrder'])],
        ]);
    }

    public function updateGate(Request $request, Delivery $delivery): JsonResponse
    {
        Gate::authorize('gateAction', $delivery);

        $validated = $request->validate([
            'action' => ['required', 'in:gate_out,delivered,dispute'],
            'pod_receiver_name' => ['nullable', 'string', 'max:120'],
        ]);

        if ($validated['action'] === 'gate_out') {
            $delivery->update([
                'status' => 'in_transit',
                'gate_out_at' => now('Asia/Jakarta'),
                'security_out_by' => $request->user()->id,
            ]);
        } elseif ($validated['action'] === 'delivered') {
            $delivery->update([
                'status' => 'delivered',
                'arrived_at' => now('Asia/Jakarta'),
                'pod_receiver_name' => $validated['pod_receiver_name'] ?: 'Penerima Gudang',
            ]);
        } else {
            $delivery->update(['status' => 'dispute']);
        }

        return response()->json([
            'status' => 'success',
            'message' => "Status surat jalan {$delivery->sj_number} diperbarui.",
            'data' => ['delivery' => $delivery->fresh()],
        ]);
    }

    public function storeBulkTally(Request $request, CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('recordTally', $manifest);

        $validated = $request->validate([
            'work_date' => ['required', 'date'],
            'shift_number' => ['required', 'in:1,2,3'],
            'hatch_number' => ['nullable', 'string', 'max:30'],
            'equipment_used' => ['nullable', 'string', 'max:100'],
            'weight_mt' => ['required', 'numeric', 'min:0.001'],
            'measurement_method' => ['required', 'in:weighbridge,draft_survey,flow_meter,grab_estimate'],
            'notes' => ['nullable', 'string'],
        ]);

        $log = BulkTallyLog::create([
            ...$validated,
            'manifest_id' => $manifest->id,
            'tally_by' => $request->user()->id,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Log tally curah berhasil disimpan.',
            'data' => ['bulk_tally_log' => $log],
        ], Response::HTTP_CREATED);
    }

    public function waRecap(Request $request, CargoManifest $manifest, WhatsAppRecapService $recapService): JsonResponse
    {
        Gate::authorize('view', $manifest);

        $filterDate = $request->query('date');
        $filterShift = $request->query('shift');

        $text = $recapService->generate(
            $manifest,
            is_string($filterDate) ? $filterDate : null,
            is_string($filterShift) ? $filterShift : null
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Rekap WhatsApp berhasil digenerate.',
            'data' => ['text' => $text],
        ]);
    }

    public function importText(
        Request $request,
        CargoManifest $manifest,
        DeliveryTextImportService $importService
    ): JsonResponse {
        Gate::authorize('create', Delivery::class);

        $validated = $request->validate([
            'raw_text' => ['nullable', 'string'],
            'file' => ['nullable', 'file', 'mimes:txt', 'max:2048'],
            'delivery_order_id' => ['nullable', 'exists:delivery_orders,id'],
            'transporter_id' => ['nullable', 'exists:partners,id'],
            'replace_existing' => ['nullable', 'boolean'],
            'import_mode' => ['nullable', 'in:strict,append_new,replace_all'],
        ]);

        $rawText = (string) ($validated['raw_text'] ?? '');
        if ($request->hasFile('file')) {
            $rawText = (string) file_get_contents($request->file('file')->getRealPath());
        }

        if (trim($rawText) === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Silakan tempel teks rekap atau pilih file .txt terlebih dahulu.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $result = $importService->import(
                manifest: $manifest,
                rawText: $rawText,
                deliveryOrderId: isset($validated['delivery_order_id']) ? (int) $validated['delivery_order_id'] : null,
                defaultTransporterId: isset($validated['transporter_id']) ? (int) $validated['transporter_id'] : null,
                replaceExisting: (bool) ($validated['replace_existing'] ?? false),
                importMode: (string) ($validated['import_mode'] ?? 'strict'),
            );
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $message = sprintf(
            'Berhasil mengimpor %d ritase pengiriman (Total %s %s).',
            $result['imported_count'],
            number_format($result['total_qty'], 0, ',', '.'),
            $manifest->unit_type
        );
        if (($result['skipped_count'] ?? 0) > 0) {
            $message .= sprintf(' %d data lama yang sama dilewati.', $result['skipped_count']);
        }
        if (! empty($result['nomat_updated'])) {
            $message .= ' NOMAT manifest diperbarui.';
        }

        return response()->json([
            'status' => 'success',
            'message' => $message,
            'data' => $result,
        ], Response::HTTP_CREATED);
    }

    public function destroy(Delivery $delivery): JsonResponse
    {
        Gate::authorize('delete', $delivery);

        $delivery->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Ritase pengiriman berhasil dihapus.',
        ]);
    }

    public function destroyAllByManifest(CargoManifest $manifest): JsonResponse
    {
        Gate::authorize('delete', new Delivery());

        $doIds = DeliveryOrder::where('manifest_id', $manifest->id)->pluck('id');
        $deletedCount = $doIds->isNotEmpty()
            ? Delivery::whereIn('delivery_order_id', $doIds)->delete()
            : 0;

        return response()->json([
            'status' => 'success',
            'message' => sprintf(
                'Berhasil menghapus %d data riwayat ritase pada manifest %s.',
                $deletedCount,
                $manifest->bl_number
            ),
            'data' => [
                'deleted_count' => $deletedCount,
            ],
        ]);
    }
}
