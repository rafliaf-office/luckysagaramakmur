<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CargoProfile;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\StatementOfFact;
use App\Models\Terminal;
use App\Models\Vessel;
use App\Models\Voyage;
use App\Models\VoyageDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class VoyageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Voyage::class);

        $query = Voyage::with(['vessel', 'agent', 'terminal', 'documents.documentType'])
            ->orderBy('eta', 'asc')
            ->orderBy('id', 'asc');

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

        $voyages = $query->get()->sortByDesc('voyage_number', SORT_NATURAL | SORT_FLAG_CASE)->values()->map(static function (Voyage $v): array {
            return [
                'id' => $v->id,
                'voyage_number' => $v->voyage_number,
                'operation_type' => $v->operation_type,
                'berth_location' => $v->berth_location,
                'status' => $v->status,
                'eta' => $v->eta?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'etd' => $v->etd?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'vessel' => $v->vessel,
                'agent' => $v->agent,
                'completeness' => $v->documentCompleteness(),
            ];
        })->values();

        $vesselId = $request->integer('vessel_id') ?: null;
        $lastVoyageNumber = $this->lastVoyageNumber($vesselId);

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar kunjungan kapal berhasil dimuat.',
            'data' => [
                'voyages' => $voyages,
                'vessels' => Vessel::orderBy('vessel_name')->get(),
                'agents' => Partner::where('partner_type', 'agent')->orderBy('name')->get(),
                'terminals' => Terminal::orderBy('terminal_id')->get(),
                'last_voyage_number' => $lastVoyageNumber,
                'next_voyage_number' => $this->nextVoyageNumber($vesselId),
            ],
        ]);
    }

    private function normalizeVoyageNumber(string $raw): string
    {
        $cleaned = trim((string) preg_replace('/^(?:VOYAGE|VOY\.?|#)\s*/i', '', trim($raw)));
        if (preg_match('/(\d+)/', $cleaned, $m)) {
            return (string) ((int) $m[1]);
        }

        return $cleaned;
    }

    private function lastVoyageNumber(?int $vesselId = null): ?string
    {
        $numbers = Voyage::query()
            ->when($vesselId !== null, fn ($q) => $q->where('vessel_id', $vesselId))
            ->pluck('voyage_number')
            ->map(fn ($v): string => $this->normalizeVoyageNumber((string) $v))
            ->filter(fn (string $v): bool => $v !== '');

        if ($numbers->isEmpty()) {
            return null;
        }

        $maxNum = $numbers
            ->filter(fn (string $v): bool => ctype_digit($v))
            ->map(fn (string $v): int => (int) $v)
            ->max();

        return $maxNum !== null ? (string) $maxNum : $numbers->last();
    }

    private function nextVoyageNumber(?int $vesselId = null): string
    {
        $last = $this->lastVoyageNumber($vesselId);
        if ($last !== null && ctype_digit($last)) {
            return (string) ((int) $last + 1);
        }

        return '1';
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create', Voyage::class);

        $validated = $request->validate([
            'vessel_id' => ['required', 'exists:vessels,id'],
            'agent_id' => ['required', 'exists:partners,id'],
            'terminal_id' => ['nullable', 'exists:terminal,terminal_id'],
            'voyage_number' => ['nullable', 'string', 'max:50'],
            'operation_type' => ['required', 'in:discharge,loading,both'],
            'berth_location' => ['nullable', 'string', 'max:100'],
            'berth_direction' => ['nullable', 'string', 'max:40'],
            'eta' => ['nullable', 'date'],
            'etd' => ['nullable', 'date'],
            'status' => ['required', 'in:scheduled,anchored,berthed,working,completed,departed'],
            'notes' => ['nullable', 'string'],
        ]);

        if (! empty($validated['terminal_id'])) {
            $terminal = Terminal::find($validated['terminal_id']);
            if ($terminal) {
                $baseName = $terminal->terminal_second_name ?: $terminal->terminal_name;
                $direction = trim((string) ($validated['berth_direction'] ?? ''));
                $validated['berth_location'] = $direction !== '' ? "{$baseName} - {$direction}" : $baseName;
            }
        }

        if (empty(trim((string) ($validated['voyage_number'] ?? '')))) {
            $validated['voyage_number'] = $this->nextVoyageNumber((int) $validated['vessel_id']);
        } else {
            $validated['voyage_number'] = $this->normalizeVoyageNumber((string) $validated['voyage_number']);
        }

        $voyage = Voyage::create($validated);
        $voyage->syncMandatoryDocuments();

        return response()->json([
            'status' => 'success',
            'message' => 'Kunjungan kapal dibuat dan checklist dokumen wajib otomatis digenerate.',
            'data' => [
                'voyage' => $voyage->load(['vessel', 'agent', 'terminal']),
            ],
        ], Response::HTTP_CREATED);
    }

    public function show(Voyage $voyage): JsonResponse
    {
        Gate::authorize('view', $voyage);

        $voyage->load([
            'vessel',
            'agent',
            'terminal',
            'documents.documentType',
            'documents.verifier',
            'statementOfFacts.recorder',
            'manifests' => fn ($q) => $q->with(['cargoProfile', 'consignee', 'specifications'])
                ->withSum('deliveries as delivered_primary_sum', 'qty_delivered')
                ->withSum('deliveries as delivered_net_kg_sum', 'net_weight_kg')
                ->withSum('bulkTallyLogs as bulk_tally_mt_sum', 'weight_mt'),
            'equipmentUsages.tariff',
            'invoices.billToPartner',
        ]);

        $docs = $voyage->documents->map(static fn ($doc): array => [
            'id' => $doc->id,
            'document_type_id' => $doc->document_type_id,
            'code' => $doc->documentType?->code,
            'name' => $doc->documentType?->name,
            'category' => $doc->documentType?->category,
            'is_mandatory' => (bool) $doc->documentType?->is_mandatory,
            'document_number' => $doc->document_number,
            'issued_date' => $doc->issued_date?->format('Y-m-d'),
            'expiry_date' => $doc->expiry_date?->format('Y-m-d'),
            'verification_status' => $doc->verification_status,
            'effective_status' => $doc->effectiveStatus(),
            'verified_by_name' => $doc->verifier?->name,
            'verified_at' => $doc->verified_at?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
            'remarks' => $doc->remarks,
            'file_path' => $doc->file_path,
        ])->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Detail kunjungan kapal berhasil dimuat.',
            'data' => [
                'voyage' => [
                    'id' => $voyage->id,
                    'vessel_id' => $voyage->vessel_id,
                    'agent_id' => $voyage->agent_id,
                    'terminal_id' => $voyage->terminal_id,
                    'voyage_number' => $voyage->voyage_number,
                    'operation_type' => $voyage->operation_type,
                    'berth_location' => $voyage->berth_location,
                    'berth_direction' => $voyage->berth_direction,
                    'status' => $voyage->status,
                    'notes' => $voyage->notes,
                    'eta' => $voyage->eta?->timezone('Asia/Jakarta')->format('Y-m-d\TH:i'),
                    'ata' => $voyage->ata?->timezone('Asia/Jakarta')->format('Y-m-d\TH:i'),
                    'etd' => $voyage->etd?->timezone('Asia/Jakarta')->format('Y-m-d\TH:i'),
                    'atd' => $voyage->atd?->timezone('Asia/Jakarta')->format('Y-m-d\TH:i'),
                    'vessel' => $voyage->vessel,
                    'agent' => $voyage->agent,
                    'terminal' => $voyage->terminal,
                ],
                'completeness' => $voyage->documentCompleteness(),
                'documents' => $docs,
                'manifests' => $voyage->manifests->map(static function ($m): array {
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
                        'voyage_id' => $m->voyage_id,
                        'vessel_id' => $m->vessel_id,
                        'cargo_profile_id' => $m->cargo_profile_id,
                        'consignee_id' => $m->consignee_id,
                        'bl_number' => $m->bl_number,
                        'reference_numbers' => $m->reference_numbers,
                        'commodity_name' => $m->commodity_name,
                        'cargo_category' => $m->cargo_category,
                        'manifest_qty' => (float) $m->manifest_qty,
                        'unit_type' => $m->unit_type,
                        'manifest_secondary_qty' => $m->manifest_secondary_qty !== null ? (float) $m->manifest_secondary_qty : null,
                        'secondary_unit_type' => $m->secondary_unit_type,
                        'manifest_weight_mt' => (float) $m->manifest_weight_mt,
                        'manifest_gross_weight_mt' => $m->manifest_gross_weight_mt !== null ? (float) $m->manifest_gross_weight_mt : null,
                        'manifest_net_weight_mt' => $m->manifest_net_weight_mt !== null ? (float) $m->manifest_net_weight_mt : null,
                        'origin_port' => $m->origin_port,
                        'destination_port' => $m->destination_port,
                        'specifications' => $m->specifications->pluck('spec_label')->values(),
                        'delivered_qty' => $delivered,
                        'balance_qty' => $balance,
                        'consignee' => $m->consignee,
                        'cargo_profile' => $m->cargoProfile,
                        'shrinkage' => $shrink,
                    ];
                })->values(),
                'statement_of_facts' => $voyage->statementOfFacts->map(static fn ($s): array => [
                    'id' => $s->id,
                    'event_time' => $s->event_time?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                    'event_category' => $s->event_category,
                    'description' => $s->description,
                    'recorded_by_name' => $s->recorder?->name,
                ])->values(),
                'equipment_usages' => $voyage->equipmentUsages,
                'invoices' => $voyage->invoices,
                'cargo_profiles' => CargoProfile::where('is_active', true)->orderBy('id')->get(),
                'consignees' => Partner::whereIn('partner_type', ['consignee', 'shipper'])->orderBy('name')->get(),
                'tariffs' => ServiceTariff::where('is_active', true)->orderBy('service_name')->get(),
                'bill_to_partners' => Partner::orderBy('name')->get(),
                'agents' => Partner::where('partner_type', 'agent')->orderBy('name')->get(),
                'terminals' => Terminal::orderBy('terminal_id')->get(),
            ],
        ]);
    }

    public function update(Request $request, Voyage $voyage): JsonResponse
    {
        Gate::authorize('update', $voyage);

        $validated = $request->validate([
            'agent_id' => ['required', 'exists:partners,id'],
            'terminal_id' => ['nullable', 'exists:terminal,terminal_id'],
            'voyage_number' => ['required', 'string', 'max:50'],
            'operation_type' => ['required', 'in:discharge,loading,both'],
            'berth_location' => ['nullable', 'string', 'max:100'],
            'berth_direction' => ['nullable', 'string', 'max:40'],
            'eta' => ['nullable', 'date'],
            'ata' => ['nullable', 'date'],
            'etd' => ['nullable', 'date'],
            'atd' => ['nullable', 'date'],
            'status' => ['required', 'in:scheduled,anchored,berthed,working,completed,departed'],
            'notes' => ['nullable', 'string'],
        ]);

        if (! empty($validated['terminal_id'])) {
            $terminal = Terminal::find($validated['terminal_id']);
            if ($terminal) {
                $baseName = $terminal->terminal_second_name ?: $terminal->terminal_name;
                $direction = trim((string) ($validated['berth_direction'] ?? ''));
                $validated['berth_location'] = $direction !== '' ? "{$baseName} - {$direction}" : $baseName;
            }
        }

        $validated['voyage_number'] = $this->normalizeVoyageNumber((string) $validated['voyage_number']);

        $voyage->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Data kunjungan kapal berhasil diperbarui.',
            'data' => [
                'voyage' => $voyage->fresh(['vessel', 'agent', 'terminal']),
            ],
        ]);
    }

    public function destroy(Voyage $voyage): JsonResponse
    {
        Gate::authorize('delete', $voyage);

        $connected = [];
        $manifestCount = $voyage->manifests()->count();
        $invoiceCount = $voyage->invoices()->count();
        $sofCount = $voyage->statementOfFacts()->count();
        $equipCount = $voyage->equipmentUsages()->count();

        if ($manifestCount > 0) {
            $connected[] = "{$manifestCount} manifest";
        }
        if ($invoiceCount > 0) {
            $connected[] = "{$invoiceCount} tagihan";
        }
        if ($sofCount > 0) {
            $connected[] = "{$sofCount} catatan SOF";
        }
        if ($equipCount > 0) {
            $connected[] = "{$equipCount} pemakaian alat";
        }

        if ($connected !== []) {
            return response()->json([
                'status' => 'error',
                'message' => 'Voyage tidak dapat dihapus karena masih terhubung dengan ' . implode(', ', $connected) . '.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $voyage->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Voyage dipindahkan ke arsip sementara (temporary delete).',
        ]);
    }

    public function restore(int $voyageId): JsonResponse
    {
        $voyage = Voyage::onlyTrashed()->findOrFail($voyageId);
        Gate::authorize('restore', $voyage);

        $voyage->restore();

        return response()->json([
            'status' => 'success',
            'message' => 'Voyage berhasil dipulihkan dari arsip sementara.',
            'data' => ['voyage' => $voyage->fresh(['vessel', 'agent', 'terminal'])],
        ]);
    }

    public function forceDestroy(int $voyageId): JsonResponse
    {
        $voyage = Voyage::onlyTrashed()->findOrFail($voyageId);
        Gate::authorize('forceDelete', $voyage);

        if (
            $voyage->manifests()->exists() ||
            $voyage->invoices()->exists() ||
            $voyage->statementOfFacts()->exists() ||
            $voyage->equipmentUsages()->exists()
        ) {
            return response()->json([
                'status' => 'error',
                'message' => 'Voyage tidak dapat dihapus permanen karena masih memiliki data manifest, tagihan, SOF, atau pemakaian alat yang terhubung.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $voyage->forceDelete();

        return response()->json([
            'status' => 'success',
            'message' => 'Voyage berhasil dihapus permanen.',
        ]);
    }

    public function updateStatus(Request $request, Voyage $voyage): JsonResponse
    {
        Gate::authorize('update', $voyage);

        $validated = $request->validate([
            'status' => ['required', 'in:scheduled,anchored,berthed,working,completed,departed'],
            'berth_location' => ['nullable', 'string', 'max:100'],
            'ata' => ['nullable', 'date'],
            'atd' => ['nullable', 'date'],
        ]);

        $voyage->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Status kunjungan kapal diperbarui.',
            'data' => ['voyage' => $voyage->fresh()],
        ]);
    }

    public function updateDocument(Request $request, VoyageDocument $voyageDocument): JsonResponse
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
            'document_number' => $validated['document_number'] ?? null,
            'issued_date' => $validated['issued_date'] ?? null,
            'expiry_date' => $validated['expiry_date'] ?? null,
            'verification_status' => $validated['verification_status'],
            'remarks' => $validated['remarks'] ?? null,
            'file_path' => $filePath,
            'verified_by' => $isVerifying ? $request->user()->id : $voyageDocument->verified_by,
            'verified_at' => $isVerifying ? now('Asia/Jakarta') : $voyageDocument->verified_at,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Dokumen kapal diperbarui.',
            'data' => ['document' => $voyageDocument->fresh()],
        ]);
    }

    public function storeSof(Request $request, Voyage $voyage): JsonResponse
    {
        Gate::authorize('view', $voyage);

        $validated = $request->validate([
            'event_time' => ['required', 'date'],
            'event_category' => ['required', 'in:navigation,operation,weather_delay,equipment_delay,customs,other'],
            'description' => ['required', 'string', 'max:1000'],
        ]);

        $sof = StatementOfFact::create([
            'voyage_id' => $voyage->id,
            'event_time' => $validated['event_time'],
            'event_category' => $validated['event_category'],
            'description' => $validated['description'],
            'recorded_by' => $request->user()->id,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Catatan SOF ditambahkan.',
            'data' => ['sof' => $sof],
        ], Response::HTTP_CREATED);
    }

    public function storeEquipment(Request $request, Voyage $voyage): JsonResponse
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

        $eq = $voyage->equipmentUsages()->create([
            ...$validated,
            'recorded_by' => $request->user()->id,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Penggunaan alat bongkar muat berhasil dicatat.',
            'data' => ['equipment_usage' => $eq->load('tariff')],
        ], Response::HTTP_CREATED);
    }
}
