<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\CargoProfile;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\StatementOfFact;
use App\Models\Vessel;
use App\Models\Voyage;
use App\Models\VoyageDocument;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\View\View;

class VoyageController extends Controller
{
    public function index(Request $request): View
    {
        Gate::authorize('viewAny', Voyage::class);

        $query = Voyage::with(['vessel', 'agent', 'documents.documentType'])
            ->latest('eta');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('q')) {
            $q = trim($request->string('q')->toString());
            $query->where(function ($sub) use ($q): void {
                $sub->where('voyage_number', 'like', "%{$q}%")
                    ->orWhereHas('vessel', fn ($vq) => $vq->where('vessel_name', 'like', "%{$q}%"));
            });
        }

        $voyages = $query->paginate(12)->withQueryString();
        $vessels = Vessel::orderBy('vessel_name')->get();
        $agents = Partner::where('partner_type', 'agent')->orderBy('name')->get();

        return view('pbm.voyages.index', compact('voyages', 'vessels', 'agents'));
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Voyage::class);

        $validated = $request->validate([
            'vessel_id' => ['required', 'exists:vessels,id'],
            'agent_id' => ['required', 'exists:partners,id'],
            'voyage_number' => ['required', 'string', 'max:50'],
            'operation_type' => ['required', 'in:discharge,loading,both'],
            'berth_location' => ['nullable', 'string', 'max:100'],
            'eta' => ['nullable', 'date'],
            'etd' => ['nullable', 'date'],
            'status' => ['required', 'in:scheduled,anchored,berthed,working,completed,departed'],
            'notes' => ['nullable', 'string'],
        ]);

        $voyage = Voyage::create($validated);
        $voyage->syncMandatoryDocuments();

        return redirect()
            ->route('voyages.show', $voyage)
            ->with('success', 'Kunjungan kapal dibuat dan checklist dokumen wajib otomatis digenerate.');
    }

    public function show(Voyage $voyage): View
    {
        Gate::authorize('view', $voyage);

        $voyage->load([
            'vessel',
            'agent',
            'documents.documentType',
            'documents.verifier',
            'statementOfFacts.recorder',
            'manifests.cargoProfile',
            'manifests.consignee',
            'manifests.specifications',
            'equipmentUsages.tariff',
            'invoices.billToPartner',
        ]);

        $completeness = $voyage->documentCompleteness();
        $cargoProfiles = CargoProfile::where('is_active', true)->orderBy('id')->get();
        $consignees = Partner::whereIn('partner_type', ['consignee', 'shipper'])->orderBy('name')->get();
        $tariffs = ServiceTariff::where('is_active', true)->orderBy('service_name')->get();
        $billToPartners = Partner::orderBy('name')->get();

        return view('pbm.voyages.show', compact(
            'voyage',
            'completeness',
            'cargoProfiles',
            'consignees',
            'tariffs',
            'billToPartners'
        ));
    }

    public function updateStatus(Request $request, Voyage $voyage): RedirectResponse
    {
        Gate::authorize('update', $voyage);

        $validated = $request->validate([
            'status' => ['required', 'in:scheduled,anchored,berthed,working,completed,departed'],
            'berth_location' => ['nullable', 'string', 'max:100'],
            'ata' => ['nullable', 'date'],
            'atd' => ['nullable', 'date'],
            'commence_work_at' => ['nullable', 'date'],
            'complete_work_at' => ['nullable', 'date'],
        ]);

        $voyage->update($validated);

        return back()->with('success', 'Status kunjungan kapal berhasil diperbarui.');
    }

    public function updateDocument(Request $request, VoyageDocument $voyageDocument): RedirectResponse
    {
        Gate::authorize('update', $voyageDocument);

        $validated = $request->validate([
            'document_number' => ['nullable', 'string', 'max:100'],
            'issued_date' => ['nullable', 'date'],
            'expiry_date' => ['nullable', 'date'],
            'verification_status' => ['required', 'in:missing,uploaded,verified,rejected,expired'],
            'remarks' => ['nullable', 'string'],
            'file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ]);

        if (in_array($validated['verification_status'], ['verified', 'rejected'], true)) {
            Gate::authorize('verify', $voyageDocument);
        }

        $filePath = $voyageDocument->file_path;
        if ($request->hasFile('file')) {
            $filePath = $request->file('file')->store('voyage-documents', 'public');
        }

        $isVerifying = $validated['verification_status'] === 'verified';

        $voyageDocument->update([
            'document_number' => $validated['document_number'],
            'issued_date' => $validated['issued_date'],
            'expiry_date' => $validated['expiry_date'],
            'verification_status' => $validated['verification_status'],
            'remarks' => $validated['remarks'],
            'file_path' => $filePath,
            'verified_by' => $isVerifying ? $request->user()->id : $voyageDocument->verified_by,
            'verified_at' => $isVerifying ? now() : $voyageDocument->verified_at,
        ]);

        return back()->with('success', 'Status dokumen kapal diperbarui.');
    }

    public function storeSof(Request $request, Voyage $voyage): RedirectResponse
    {
        Gate::authorize('view', $voyage);

        $validated = $request->validate([
            'event_time' => ['required', 'date'],
            'event_category' => ['required', 'in:navigation,operation,weather_delay,equipment_delay,customs,other'],
            'description' => ['required', 'string', 'max:1000'],
        ]);

        StatementOfFact::create([
            'voyage_id' => $voyage->id,
            'event_time' => $validated['event_time'],
            'event_category' => $validated['event_category'],
            'description' => $validated['description'],
            'recorded_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Catatan Statement of Facts (SOF) ditambahkan.');
    }

    public function storeEquipment(Request $request, Voyage $voyage): RedirectResponse
    {
        Gate::authorize('view', $voyage);

        $validated = $request->validate([
            'manifest_id' => ['nullable', 'exists:cargo_manifests,id'],
            'tariff_id' => ['required', 'exists:service_tariffs,id'],
            'equipment_name' => ['required', 'string', 'max:150'],
            'start_time' => ['required', 'date'],
            'end_time' => ['nullable', 'date'],
            'duration_qty' => ['required', 'numeric', 'min:0.01'],
            'operator_name' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $voyage->equipmentUsages()->create([
            ...$validated,
            'recorded_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Penggunaan alat bongkar muat berhasil dicatat.');
    }
}
