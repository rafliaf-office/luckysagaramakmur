<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\BulkTallyLog;
use App\Models\CargoManifest;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Services\WhatsAppRecapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\View\View;

class DeliveryController extends Controller
{
    public function index(Request $request): View
    {
        Gate::authorize('viewAny', Delivery::class);

        $query = Delivery::with([
            'deliveryOrder.manifest.voyage.vessel',
            'deliveryOrder.manifest.cargoProfile',
            'transporter',
            'specifications',
            'securityUser',
        ])->latest('work_date')->latest('id');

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

        $deliveries = $query->paginate(15)->withQueryString();

        return view('pbm.deliveries.index', compact('deliveries'));
    }

    public function store(Request $request, CargoManifest $manifest): RedirectResponse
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
            'gross_weight_kg' => [$requireWeighbridge ? 'required' : 'nullable', 'numeric', 'min:0'],
            'tare_weight_kg' => [$requireWeighbridge ? 'required' : 'nullable', 'numeric', 'min:0'],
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

        return back()->with('success', "Ritase #{$delivery->trip_sequence} ({$delivery->truck_plate}) berhasil dicatat.");
    }

    public function updateGate(Request $request, Delivery $delivery): RedirectResponse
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
            $delivery->update([
                'status' => 'dispute',
            ]);
        }

        return back()->with('success', "Status surat jalan {$delivery->sj_number} diperbarui.");
    }

    public function storeBulkTally(Request $request, CargoManifest $manifest): RedirectResponse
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

        BulkTallyLog::create([
            ...$validated,
            'manifest_id' => $manifest->id,
            'tally_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Log tally curah berhasil disimpan.');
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
            'text' => $text,
        ]);
    }
}
