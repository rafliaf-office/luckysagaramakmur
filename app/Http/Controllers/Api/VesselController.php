<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CargoManifest;
use App\Models\Partner;
use App\Models\Vessel;
use App\Models\VesselType;
use App\Models\Voyage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class VesselController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Vessel::with([
            'voyages' => fn ($q) => $q->with(['agent', 'documents.documentType', 'manifests.cargoProfile'])
                ->orderBy('eta', 'asc')
                ->orderBy('id', 'asc'),
        ])->orderBy('vessel_name');

        if ($request->filled('q')) {
            $q = trim($request->string('q')->toString());
            $query->where(function ($sub) use ($q): void {
                $sub->where('vessel_name', 'like', "%{$q}%")
                    ->orWhere('imo_number', 'like', "%{$q}%")
                    ->orWhere('call_sign', 'like', "%{$q}%");
            });
        }

        $vessels = $query->get()->map(static function (Vessel $vessel): array {
            $voyages = $vessel->voyages->sortByDesc('voyage_number', SORT_NATURAL | SORT_FLAG_CASE)->values()->map(static function (Voyage $v): array {
                $modes = $v->manifests
                    ->map(static fn (CargoManifest $m): ?string => $m->cargoProfile?->handling_mode)
                    ->filter()
                    ->unique()
                    ->values();

                return [
                    'id' => $v->id,
                    'voyage_number' => $v->voyage_number,
                    'operation_type' => $v->operation_type,
                    'berth_location' => $v->berth_location,
                    'status' => $v->status,
                    'eta' => $v->eta?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                    'etd' => $v->etd?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                    'agent_name' => $v->agent?->name,
                    'completeness' => $v->documentCompleteness(),
                    'manifests_count' => $v->manifests->count(),
                    'cargo_modes' => $modes,
                ];
            })->values();

            return [
                'id' => $vessel->id,
                'imo_number' => $vessel->imo_number,
                'vessel_name' => $vessel->vessel_name,
                'call_sign' => $vessel->call_sign,
                'flag' => $vessel->flag,
                'vessel_type' => $vessel->vessel_type,
                'gross_tonnage' => (float) $vessel->gross_tonnage,
                'dwt' => (float) $vessel->dwt,
                'voyages_count' => $voyages->count(),
                'active_voyages_count' => $vessel->voyages->whereIn('status', ['scheduled', 'anchored', 'berthed', 'working'])->count(),
                'voyages' => $voyages,
            ];
        })->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar kapal dan ringkasan voyage berhasil dimuat.',
            'data' => [
                'vessels' => $vessels,
            ],
        ]);
    }

    public function show(Vessel $vessel): JsonResponse
    {
        $vessel->load([
            'voyages' => fn ($q) => $q->with([
                'agent',
                'documents.documentType',
                'manifests:id,voyage_id',
            ])->orderBy('eta', 'asc')->orderBy('id', 'asc'),
        ]);

        $voyages = $vessel->voyages->sortByDesc('voyage_number', SORT_NATURAL | SORT_FLAG_CASE)->values()->map(static function (Voyage $v): array {
            return [
                'id' => $v->id,
                'voyage_number' => $v->voyage_number,
                'operation_type' => $v->operation_type,
                'berth_location' => $v->berth_location,
                'status' => $v->status,
                'notes' => $v->notes,
                'eta' => $v->eta?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'ata' => $v->ata?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'etd' => $v->etd?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'atd' => $v->atd?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'agent' => $v->agent,
                'completeness' => $v->documentCompleteness(),
                'manifests' => $v->manifests->map(static fn ($m): array => ['id' => $m->id])->values(),
            ];
        })->values();

        $trashedVoyages = $vessel->voyages()
            ->onlyTrashed()
            ->with('agent')
            ->orderBy('deleted_at', 'asc')
            ->get()
            ->map(static fn (Voyage $v): array => [
                'id' => $v->id,
                'voyage_number' => $v->voyage_number,
                'operation_type' => $v->operation_type,
                'berth_location' => $v->berth_location,
                'status' => $v->status,
                'agent' => $v->agent,
                'deleted_at' => $v->deleted_at?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
            ])
            ->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Skema kapal dan detail per voyage berhasil dimuat.',
            'data' => [
                'vessel' => $vessel->only([
                    'id',
                    'imo_number',
                    'vessel_name',
                    'call_sign',
                    'flag',
                    'vessel_type_id',
                    'vessel_type',
                    'gross_tonnage',
                    'dwt',
                ]),
                'vessel_types' => VesselType::orderBy('name')->get(),
                'voyages' => $voyages,
                'trashed_voyages' => $trashedVoyages,
                'agents' => Partner::where('partner_type', 'agent')->orderBy('name')->get(),
            ],
        ]);
    }

    public function update(Request $request, Vessel $vessel): JsonResponse
    {
        $validated = $request->validate([
            'imo_number' => [
                'nullable',
                'string',
                'max:30',
                Rule::unique('vessels', 'imo_number')->ignore($vessel->id),
            ],
            'vessel_name' => ['required', 'string', 'max:255'],
            'call_sign' => ['nullable', 'string', 'max:30'],
            'flag' => ['nullable', 'string', 'max:60'],
            'vessel_type_id' => ['nullable', 'exists:vessels_type,id'],
            'vessel_type' => ['nullable', 'string', 'max:60'],
            'gross_tonnage' => ['nullable', 'numeric', 'min:0'],
            'dwt' => ['nullable', 'numeric', 'min:0'],
        ]);

        if (! empty($validated['vessel_type_id'])) {
            $type = VesselType::find($validated['vessel_type_id']);
            if ($type) {
                $validated['vessel_type'] = $type->name;
            }
        }

        $vessel->update([
            ...$validated,
            'gross_tonnage' => $validated['gross_tonnage'] ?? 0,
            'dwt' => $validated['dwt'] ?? 0,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Data kapal berhasil diperbarui.',
            'data' => ['vessel' => $vessel->fresh()],
        ]);
    }

    public function destroy(Vessel $vessel): JsonResponse
    {
        $voyageCount = $vessel->voyages()->withTrashed()->count();
        $manifestCount = CargoManifest::where('vessel_id', $vessel->id)->count();

        if ($voyageCount > 0 || $manifestCount > 0) {
            $reasons = [];
            if ($voyageCount > 0) {
                $reasons[] = "{$voyageCount} voyage";
            }
            if ($manifestCount > 0) {
                $reasons[] = "{$manifestCount} manifest";
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Data kapal tidak dapat dihapus karena masih terhubung dengan ' . implode(' dan ', $reasons) . '.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $vessel->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Data kapal berhasil dihapus.',
        ]);
    }
}
