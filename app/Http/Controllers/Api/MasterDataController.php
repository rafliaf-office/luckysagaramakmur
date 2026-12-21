<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\CargoManifest;
use App\Models\CargoProfile;
use App\Models\Consignee;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Models\DocumentType;
use App\Models\Invoice;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\Terminal;
use App\Models\TruckVendor;
use App\Models\User;
use App\Models\Vessel;
use App\Models\VesselType;
use App\Models\Voyage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class MasterDataController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $isSuperadmin = $request->user()->role === UserRole::Superadmin;

        return response()->json([
            'status' => 'success',
            'message' => 'Master data berhasil dimuat.',
            'data' => [
                'partners' => Partner::orderBy('partner_type')->orderBy('name')->get(),
                'vessels' => Vessel::orderBy('vessel_name')->get(),
                'vessel_types' => VesselType::withCount('vessels')->orderBy('name')->get(),
                'cargo_profiles' => CargoProfile::orderBy('id')->get(),
                'document_types' => DocumentType::orderBy('id')->get(),
                'tariffs' => ServiceTariff::with('partner')->orderBy('service_code')->get(),
                'terminals' => Terminal::orderBy('terminal_id')->get(),
                'truck_vendors' => TruckVendor::orderBy('name')->get(),
                'consignees' => Consignee::orderBy('name')->get(),
                'users' => $isSuperadmin
                    ? User::orderBy('id')->get()->map(static fn (User $u): array => $u->toRbacArray())->values()
                    : [],
            ],
        ]);
    }

    public function storePartner(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:partners,code'],
            'name' => ['required', 'string', 'max:255'],
            'partner_type' => ['required', 'in:shipping_line,agent,consignee,shipper,transporter'],
            'npwp' => ['nullable', 'string', 'max:40'],
            'pic_name' => ['nullable', 'string', 'max:120'],
            'pic_phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string'],
        ]);

        $partner = Partner::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Partner berhasil ditambahkan.',
            'data' => ['partner' => $partner],
        ], Response::HTTP_CREATED);
    }

    public function storeVessel(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'imo_number' => ['nullable', 'string', 'max:30', 'unique:vessels,imo_number'],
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

        $vessel = Vessel::create([
            ...$validated,
            'gross_tonnage' => $validated['gross_tonnage'] ?? 0,
            'dwt' => $validated['dwt'] ?? 0,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Data kapal berhasil ditambahkan.',
            'data' => ['vessel' => $vessel],
        ], Response::HTTP_CREATED);
    }

    public function storeCargoProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:cargo_profiles,code'],
            'name' => ['required', 'string', 'max:255'],
            'handling_mode' => ['required', 'in:packaged_default,container,bulk'],
            'default_primary_unit' => ['required', 'string', 'max:30'],
            'default_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'default_gross_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'default_net_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'use_secondary_unit' => ['nullable', 'boolean'],
            'default_secondary_unit' => ['nullable', 'string', 'max:30'],
            'require_weighbridge' => ['nullable', 'boolean'],
            'spec_label' => ['required', 'string', 'max:60'],
            'ref_label' => ['required', 'string', 'max:60'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $useSecondary = (bool) ($validated['use_secondary_unit'] ?? false);
        $code = Str::upper(Str::slug(trim($validated['code']), '_'));

        $profile = CargoProfile::create([
            'code' => $code,
            'name' => trim($validated['name']),
            'handling_mode' => $validated['handling_mode'],
            'default_primary_unit' => mb_strtoupper(trim($validated['default_primary_unit'])),
            'default_gross_weight_mt' => isset($validated['default_gross_weight_mt']) && $validated['default_gross_weight_mt'] !== ''
                ? (float) $validated['default_gross_weight_mt']
                : null,
            'default_net_weight_mt' => isset($validated['default_net_weight_mt']) && $validated['default_net_weight_mt'] !== ''
                ? (float) $validated['default_net_weight_mt']
                : null,
            'default_weight_mt' => isset($validated['default_gross_weight_mt']) && $validated['default_gross_weight_mt'] !== ''
                ? (float) $validated['default_gross_weight_mt']
                : (isset($validated['default_net_weight_mt']) && $validated['default_net_weight_mt'] !== ''
                    ? (float) $validated['default_net_weight_mt']
                    : (isset($validated['default_weight_mt']) && $validated['default_weight_mt'] !== ''
                        ? (float) $validated['default_weight_mt']
                        : null)),
            'use_secondary_unit' => $useSecondary,
            'default_secondary_unit' => $useSecondary
                ? (mb_strtoupper(trim((string) ($validated['default_secondary_unit'] ?? ''))) ?: null)
                : null,
            'require_weighbridge' => (bool) ($validated['require_weighbridge'] ?? false),
            'spec_label' => trim($validated['spec_label']),
            'ref_label' => trim($validated['ref_label']),
            'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Profil muatan baru berhasil ditambahkan.',
            'data' => ['cargo_profile' => $profile],
        ], Response::HTTP_CREATED);
    }

    public function updateCargoProfile(Request $request, CargoProfile $cargoProfile): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', Rule::unique('cargo_profiles', 'code')->ignore($cargoProfile->id)],
            'name' => ['required', 'string', 'max:255'],
            'handling_mode' => ['required', 'in:packaged_default,container,bulk'],
            'default_primary_unit' => ['required', 'string', 'max:30'],
            'default_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'default_gross_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'default_net_weight_mt' => ['nullable', 'numeric', 'min:0'],
            'use_secondary_unit' => ['nullable', 'boolean'],
            'default_secondary_unit' => ['nullable', 'string', 'max:30'],
            'require_weighbridge' => ['nullable', 'boolean'],
            'spec_label' => ['required', 'string', 'max:60'],
            'ref_label' => ['required', 'string', 'max:60'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $useSecondary = (bool) ($validated['use_secondary_unit'] ?? false);
        $code = Str::upper(Str::slug(trim($validated['code']), '_'));

        $cargoProfile->update([
            'code' => $code,
            'name' => trim($validated['name']),
            'handling_mode' => $validated['handling_mode'],
            'default_primary_unit' => mb_strtoupper(trim($validated['default_primary_unit'])),
            'default_gross_weight_mt' => isset($validated['default_gross_weight_mt']) && $validated['default_gross_weight_mt'] !== ''
                ? (float) $validated['default_gross_weight_mt']
                : null,
            'default_net_weight_mt' => isset($validated['default_net_weight_mt']) && $validated['default_net_weight_mt'] !== ''
                ? (float) $validated['default_net_weight_mt']
                : null,
            'default_weight_mt' => isset($validated['default_gross_weight_mt']) && $validated['default_gross_weight_mt'] !== ''
                ? (float) $validated['default_gross_weight_mt']
                : (isset($validated['default_net_weight_mt']) && $validated['default_net_weight_mt'] !== ''
                    ? (float) $validated['default_net_weight_mt']
                    : (isset($validated['default_weight_mt']) && $validated['default_weight_mt'] !== ''
                        ? (float) $validated['default_weight_mt']
                        : null)),
            'use_secondary_unit' => $useSecondary,
            'default_secondary_unit' => $useSecondary
                ? (mb_strtoupper(trim((string) ($validated['default_secondary_unit'] ?? ''))) ?: null)
                : null,
            'require_weighbridge' => (bool) ($validated['require_weighbridge'] ?? false),
            'spec_label' => trim($validated['spec_label']),
            'ref_label' => trim($validated['ref_label']),
            'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : $cargoProfile->is_active,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Profil muatan berhasil diperbarui.',
            'data' => ['cargo_profile' => $cargoProfile->fresh()],
        ]);
    }

    public function destroyCargoProfile(CargoProfile $cargoProfile): JsonResponse
    {
        if ($cargoProfile->manifests()->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Profil muatan tidak dapat dihapus karena masih digunakan oleh data manifest.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $cargoProfile->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Profil muatan berhasil dihapus.',
        ]);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(array_map(fn (UserRole $r): string => $r->value, UserRole::cases()))],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => mb_strtolower(trim($validated['email'])),
            'password' => $validated['password'],
            'role' => $validated['role'],
            'is_active' => true,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Pengguna baru berhasil dibuat.',
            'data' => ['user' => $user->toRbacArray()],
        ], Response::HTTP_CREATED);
    }

    public function showTerminal(Terminal $terminal): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'message' => 'Detail terminal berhasil dimuat.',
            'data' => ['terminal' => $terminal],
        ]);
    }

    public function storeTerminal(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'terminal_name' => ['required', 'string', 'max:255'],
            'terminal_second_name' => ['nullable', 'string', 'max:255'],
            'terminal_code' => ['required', 'string', 'max:255', 'unique:terminal,terminal_code'],
            'terminal_slug' => ['nullable', 'string', 'max:255', 'unique:terminal,terminal_slug'],
        ]);

        $slug = ! empty($validated['terminal_slug'])
            ? Str::slug($validated['terminal_slug'])
            : Str::slug($validated['terminal_name']);

        if (Terminal::where('terminal_slug', $slug)->exists()) {
            $slug .= '-' . Str::lower(Str::random(4));
        }

        $terminal = Terminal::create([
            'terminal_slug' => $slug,
            'terminal_name' => trim($validated['terminal_name']),
            'terminal_second_name' => trim((string) ($validated['terminal_second_name'] ?? '')) ?: ('Terminal ' . trim($validated['terminal_name'])),
            'terminal_code' => mb_strtoupper(trim($validated['terminal_code'])),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Terminal berhasil ditambahkan.',
            'data' => ['terminal' => $terminal],
        ], Response::HTTP_CREATED);
    }

    public function updateTerminal(Request $request, Terminal $terminal): JsonResponse
    {
        $validated = $request->validate([
            'terminal_name' => ['required', 'string', 'max:255'],
            'terminal_second_name' => ['nullable', 'string', 'max:255'],
            'terminal_code' => [
                'required',
                'string',
                'max:255',
                Rule::unique('terminal', 'terminal_code')->ignore($terminal->terminal_id, 'terminal_id'),
            ],
            'terminal_slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('terminal', 'terminal_slug')->ignore($terminal->terminal_id, 'terminal_id'),
            ],
        ]);

        $slug = ! empty($validated['terminal_slug'])
            ? Str::slug($validated['terminal_slug'])
            : Str::slug($validated['terminal_name']);

        $terminal->update([
            'terminal_slug' => $slug,
            'terminal_name' => trim($validated['terminal_name']),
            'terminal_second_name' => trim((string) ($validated['terminal_second_name'] ?? '')) ?: ('Terminal ' . trim($validated['terminal_name'])),
            'terminal_code' => mb_strtoupper(trim($validated['terminal_code'])),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Terminal berhasil diperbarui.',
            'data' => ['terminal' => $terminal->fresh()],
        ]);
    }

    public function destroyTerminal(Terminal $terminal): JsonResponse
    {
        $voyageCount = Voyage::withTrashed()
            ->where('terminal_id', $terminal->terminal_id)
            ->count();

        if ($voyageCount > 0) {
            return response()->json([
                'status' => 'error',
                'message' => "Terminal tidak dapat dihapus karena masih terhubung dengan {$voyageCount} data voyage.",
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $terminal->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Terminal berhasil dihapus.',
        ]);
    }

    public function storeVesselType(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:vessels_type,name'],
            'code' => ['nullable', 'string', 'max:40', 'unique:vessels_type,code'],
        ]);

        $name = trim($validated['name']);
        $code = trim((string) ($validated['code'] ?? '')) !== ''
            ? Str::upper(Str::slug(trim((string) $validated['code']), '_'))
            : Str::upper(Str::slug($name, '_'));

        $vesselType = VesselType::create([
            'code' => $code,
            'name' => $name,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Tipe kapal berhasil ditambahkan.',
            'data' => ['vessel_type' => $vesselType],
        ], Response::HTTP_CREATED);
    }

    public function updateVesselType(Request $request, VesselType $vesselType): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('vessels_type', 'name')->ignore($vesselType->id)],
            'code' => ['nullable', 'string', 'max:40', Rule::unique('vessels_type', 'code')->ignore($vesselType->id)],
        ]);

        $name = trim($validated['name']);
        $code = trim((string) ($validated['code'] ?? '')) !== ''
            ? Str::upper(Str::slug(trim((string) $validated['code']), '_'))
            : Str::upper(Str::slug($name, '_'));

        $vesselType->update([
            'code' => $code,
            'name' => $name,
        ]);

        Vessel::where('vessel_type_id', $vesselType->id)->update(['vessel_type' => $name]);

        return response()->json([
            'status' => 'success',
            'message' => 'Tipe kapal berhasil diperbarui.',
            'data' => ['vessel_type' => $vesselType->fresh()],
        ]);
    }

    public function destroyVesselType(VesselType $vesselType): JsonResponse
    {
        if ($vesselType->vessels()->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tipe kapal tidak dapat dihapus karena masih digunakan oleh data kapal.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $vesselType->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Tipe kapal berhasil dihapus.',
        ]);
    }

    public function storeTruckVendor(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:truck_vendors,code'],
            'name' => ['required', 'string', 'max:255'],
            'pic_name' => ['nullable', 'string', 'max:120'],
            'pic_phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $code = mb_strtoupper(trim($validated['code']));
        $name = trim($validated['name']);
        $picName = trim((string) ($validated['pic_name'] ?? '')) ?: null;
        $picPhone = trim((string) ($validated['pic_phone'] ?? '')) ?: null;
        $address = trim((string) ($validated['address'] ?? '')) ?: null;
        $isActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true;

        $vendor = DB::transaction(function () use ($code, $name, $picName, $picPhone, $address, $isActive): TruckVendor {
            $partnerCode = $code;
            if (Partner::where('code', $partnerCode)->exists()) {
                $partnerCode = Str::limit($code, 34, '') . '-' . Str::upper(Str::random(4));
            }

            $partner = Partner::create([
                'code' => $partnerCode,
                'name' => $name,
                'partner_type' => 'transporter',
                'pic_name' => $picName,
                'pic_phone' => $picPhone,
                'address' => $address,
            ]);

            return TruckVendor::create([
                'partner_id' => $partner->id,
                'code' => $code,
                'name' => $name,
                'pic_name' => $picName,
                'pic_phone' => $picPhone,
                'address' => $address,
                'is_active' => $isActive,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Vendor truk berhasil ditambahkan.',
            'data' => ['truck_vendor' => $vendor],
        ], Response::HTTP_CREATED);
    }

    public function updateTruckVendor(Request $request, TruckVendor $truckVendor): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', Rule::unique('truck_vendors', 'code')->ignore($truckVendor->id)],
            'name' => ['required', 'string', 'max:255'],
            'pic_name' => ['nullable', 'string', 'max:120'],
            'pic_phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $code = mb_strtoupper(trim($validated['code']));
        $name = trim($validated['name']);
        $picName = trim((string) ($validated['pic_name'] ?? '')) ?: null;
        $picPhone = trim((string) ($validated['pic_phone'] ?? '')) ?: null;
        $address = trim((string) ($validated['address'] ?? '')) ?: null;
        $isActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : $truckVendor->is_active;

        DB::transaction(function () use ($truckVendor, $code, $name, $picName, $picPhone, $address, $isActive): void {
            $partner = $truckVendor->partner;

            if ($partner) {
                $partnerData = [
                    'name' => $name,
                    'pic_name' => $picName,
                    'pic_phone' => $picPhone,
                    'address' => $address,
                ];
                if (! Partner::where('code', $code)->where('id', '!=', $partner->id)->exists()) {
                    $partnerData['code'] = $code;
                }
                $partner->update($partnerData);
            } else {
                $partnerCode = Partner::where('code', $code)->exists()
                    ? Str::limit($code, 34, '') . '-' . Str::upper(Str::random(4))
                    : $code;
                $partner = Partner::create([
                    'code' => $partnerCode,
                    'name' => $name,
                    'partner_type' => 'transporter',
                    'pic_name' => $picName,
                    'pic_phone' => $picPhone,
                    'address' => $address,
                ]);
            }

            $truckVendor->update([
                'partner_id' => $partner->id,
                'code' => $code,
                'name' => $name,
                'pic_name' => $picName,
                'pic_phone' => $picPhone,
                'address' => $address,
                'is_active' => $isActive,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Vendor truk berhasil diperbarui.',
            'data' => ['truck_vendor' => $truckVendor->fresh()],
        ]);
    }

    public function destroyTruckVendor(TruckVendor $truckVendor): JsonResponse
    {
        $partnerId = $truckVendor->partner_id;
        if ($partnerId) {
            $usedInOrders = DeliveryOrder::where('transporter_id', $partnerId)->exists();
            $usedInDeliveries = Delivery::where('transporter_id', $partnerId)->exists();

            if ($usedInOrders || $usedInDeliveries) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Vendor truk tidak dapat dihapus karena masih digunakan pada Delivery Order atau ritase pengiriman.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
        }

        DB::transaction(function () use ($truckVendor, $partnerId): void {
            $truckVendor->delete();
            if ($partnerId) {
                Partner::where('id', $partnerId)
                    ->where('partner_type', 'transporter')
                    ->delete();
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Vendor truk berhasil dihapus.',
        ]);
    }

    public function storeConsignee(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:consignees,code'],
            'name' => ['required', 'string', 'max:255'],
            'npwp' => ['nullable', 'string', 'max:40'],
            'pic_name' => ['nullable', 'string', 'max:120'],
            'pic_phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $code = mb_strtoupper(trim($validated['code']));
        $name = trim($validated['name']);
        $npwp = trim((string) ($validated['npwp'] ?? '')) ?: null;
        $picName = trim((string) ($validated['pic_name'] ?? '')) ?: null;
        $picPhone = trim((string) ($validated['pic_phone'] ?? '')) ?: null;
        $address = trim((string) ($validated['address'] ?? '')) ?: null;
        $isActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true;

        $consignee = DB::transaction(function () use ($code, $name, $npwp, $picName, $picPhone, $address, $isActive): Consignee {
            $partnerCode = Partner::where('code', $code)->exists()
                ? Str::limit($code, 34, '') . '-' . Str::upper(Str::random(4))
                : $code;

            $partner = Partner::create([
                'code' => $partnerCode,
                'name' => $name,
                'partner_type' => 'consignee',
                'npwp' => $npwp,
                'pic_name' => $picName,
                'pic_phone' => $picPhone,
                'address' => $address,
            ]);

            return Consignee::create([
                'partner_id' => $partner->id,
                'code' => $code,
                'name' => $name,
                'npwp' => $npwp,
                'pic_name' => $picName,
                'pic_phone' => $picPhone,
                'address' => $address,
                'is_active' => $isActive,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Consignee berhasil ditambahkan.',
            'data' => ['consignee' => $consignee],
        ], Response::HTTP_CREATED);
    }

    public function updateConsignee(Request $request, Consignee $consignee): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', Rule::unique('consignees', 'code')->ignore($consignee->id)],
            'name' => ['required', 'string', 'max:255'],
            'npwp' => ['nullable', 'string', 'max:40'],
            'pic_name' => ['nullable', 'string', 'max:120'],
            'pic_phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $code = mb_strtoupper(trim($validated['code']));
        $name = trim($validated['name']);
        $npwp = trim((string) ($validated['npwp'] ?? '')) ?: null;
        $picName = trim((string) ($validated['pic_name'] ?? '')) ?: null;
        $picPhone = trim((string) ($validated['pic_phone'] ?? '')) ?: null;
        $address = trim((string) ($validated['address'] ?? '')) ?: null;
        $isActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : $consignee->is_active;

        DB::transaction(function () use ($consignee, $code, $name, $npwp, $picName, $picPhone, $address, $isActive): void {
            $partner = $consignee->partner;

            if ($partner) {
                $partnerData = [
                    'name' => $name,
                    'npwp' => $npwp,
                    'pic_name' => $picName,
                    'pic_phone' => $picPhone,
                    'address' => $address,
                ];
                if (! Partner::where('code', $code)->where('id', '!=', $partner->id)->exists()) {
                    $partnerData['code'] = $code;
                }
                $partner->update($partnerData);
            } else {
                $partnerCode = Partner::where('code', $code)->exists()
                    ? Str::limit($code, 34, '') . '-' . Str::upper(Str::random(4))
                    : $code;
                $partner = Partner::create([
                    'code' => $partnerCode,
                    'name' => $name,
                    'partner_type' => 'consignee',
                    'npwp' => $npwp,
                    'pic_name' => $picName,
                    'pic_phone' => $picPhone,
                    'address' => $address,
                ]);
            }

            $consignee->update([
                'partner_id' => $partner->id,
                'code' => $code,
                'name' => $name,
                'npwp' => $npwp,
                'pic_name' => $picName,
                'pic_phone' => $picPhone,
                'address' => $address,
                'is_active' => $isActive,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Consignee berhasil diperbarui.',
            'data' => ['consignee' => $consignee->fresh()],
        ]);
    }

    public function destroyConsignee(Consignee $consignee): JsonResponse
    {
        $partnerId = $consignee->partner_id;
        if ($partnerId) {
            $usedInManifests = CargoManifest::where('consignee_id', $partnerId)->exists();
            $usedInInvoices = Invoice::where('bill_to_partner_id', $partnerId)->exists();

            if ($usedInManifests || $usedInInvoices) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Consignee tidak dapat dihapus karena masih digunakan pada manifest muatan atau tagihan.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
        }

        DB::transaction(function () use ($consignee, $partnerId): void {
            $consignee->delete();
            if ($partnerId) {
                Partner::where('id', $partnerId)
                    ->whereIn('partner_type', ['consignee', 'shipper'])
                    ->delete();
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Consignee berhasil dihapus.',
        ]);
    }
}
