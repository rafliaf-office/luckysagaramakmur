<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\CargoManifest;
use App\Models\CargoProfile;
use App\Models\CargoSpecification;
use App\Models\CargoUnit;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Models\Partner;
use App\Models\Voyage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\View\View;

class ManifestController extends Controller
{
    public function index(Request $request): View
    {
        Gate::authorize('viewAny', CargoManifest::class);

        $query = CargoManifest::with(['voyage.vessel', 'cargoProfile', 'consignee'])
            ->latest();

        if ($request->filled('handling_mode')) {
            $mode = $request->string('handling_mode')->toString();
            $query->whereHas('cargoProfile', fn ($q) => $q->where('handling_mode', $mode));
        }

        $manifests = $query->paginate(12)->withQueryString();

        return view('pbm.manifests.index', compact('manifests'));
    }

    public function store(Request $request, Voyage $voyage): RedirectResponse
    {
        Gate::authorize('create', CargoManifest::class);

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
            'manifest_weight_mt' => ['required', 'numeric', 'min:0'],
            'origin_port' => ['nullable', 'string', 'max:100'],
            'destination_port' => ['nullable', 'string', 'max:100'],
            'specs_input' => ['nullable', 'string'],
        ]);

        $profile = CargoProfile::findOrFail($validated['cargo_profile_id']);
        if (! $profile->use_secondary_unit) {
            $validated['manifest_secondary_qty'] = null;
            $validated['secondary_unit_type'] = null;
        }

        $manifest = $voyage->manifests()->create($validated);

        if (! empty($validated['specs_input'])) {
            $specs = array_filter(array_map('trim', explode(',', $validated['specs_input'])));
            foreach ($specs as $label) {
                CargoSpecification::create([
                    'manifest_id' => $manifest->id,
                    'spec_label' => $label,
                ]);
            }
        }

        return redirect()
            ->route('manifests.show', $manifest)
            ->with('success', 'Manifest muatan berhasil ditambahkan.');
    }

    public function show(CargoManifest $manifest): View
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

        $profile = $manifest->cargoProfile;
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
            ->map(fn ($d) => $d->format('Y-m-d'))
            ->unique()
            ->sort()
            ->values();

        return view('pbm.manifests.show', compact(
            'manifest',
            'profile',
            'deliveredPrimary',
            'deliveredSecondary',
            'balancePrimary',
            'shrinkage',
            'transporters',
            'truckPlates',
            'workDates'
        ));
    }

    public function storeDeliveryOrder(Request $request, CargoManifest $manifest): RedirectResponse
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

        $manifest->deliveryOrders()->create([
            ...$validated,
            'allocated_weight_mt' => $validated['allocated_weight_mt'] ?? 0,
            'status' => 'open',
        ]);

        return back()->with('success', 'Delivery Order (DO) baru berhasil dibuat.');
    }

    public function storeSpecification(Request $request, CargoManifest $manifest): RedirectResponse
    {
        Gate::authorize('create', CargoManifest::class);

        $validated = $request->validate([
            'spec_label' => ['required', 'string', 'max:100'],
            'nomat_code' => ['nullable', 'string', 'max:80'],
        ]);

        $manifest->specifications()->create($validated);

        return back()->with('success', 'Spesifikasi barang berhasil ditambahkan.');
    }

    public function storeUnit(Request $request, CargoManifest $manifest): RedirectResponse
    {
        Gate::authorize('recordTally', $manifest);

        $validated = $request->validate([
            'unit_identifier' => ['required', 'string', 'max:80'],
            'container_size' => ['nullable', 'string', 'max:30'],
            'seal_number' => ['nullable', 'string', 'max:60'],
            'gross_weight_kg' => ['required', 'numeric', 'min:0'],
            'hatch_number' => ['nullable', 'string', 'max:30'],
            'condition_status' => ['required', 'string', 'max:40'],
            'damage_notes' => ['nullable', 'string'],
        ]);

        CargoUnit::create([
            ...$validated,
            'manifest_id' => $manifest->id,
            'current_status' => 'discharged',
            'discharged_at' => now(),
            'tally_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Unit kargo / peti kemas berhasil dicatat.');
    }
}
