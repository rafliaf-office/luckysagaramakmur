<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\CargoProfile;
use App\Models\DocumentType;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\User;
use App\Models\Vessel;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class MasterDataController extends Controller
{
    public function index(): View
    {
        $partners = Partner::orderBy('partner_type')->orderBy('name')->get();
        $vessels = Vessel::orderBy('vessel_name')->get();
        $cargoProfiles = CargoProfile::orderBy('id')->get();
        $documentTypes = DocumentType::orderBy('id')->get();
        $tariffs = ServiceTariff::with('partner')->orderBy('service_code')->get();
        $users = User::orderBy('id')->get();
        $roles = UserRole::cases();

        return view('pbm.masters.index', compact(
            'partners',
            'vessels',
            'cargoProfiles',
            'documentTypes',
            'tariffs',
            'users',
            'roles'
        ));
    }

    public function storePartner(Request $request): RedirectResponse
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

        Partner::create($validated);

        return back()->with('success', 'Partner berhasil ditambahkan.');
    }

    public function storeVessel(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'imo_number' => ['nullable', 'string', 'max:30', 'unique:vessels,imo_number'],
            'vessel_name' => ['required', 'string', 'max:255'],
            'call_sign' => ['nullable', 'string', 'max:30'],
            'flag' => ['nullable', 'string', 'max:60'],
            'vessel_type' => ['nullable', 'string', 'max:60'],
            'gross_tonnage' => ['nullable', 'numeric', 'min:0'],
            'dwt' => ['nullable', 'numeric', 'min:0'],
        ]);

        Vessel::create([
            ...$validated,
            'gross_tonnage' => $validated['gross_tonnage'] ?? 0,
            'dwt' => $validated['dwt'] ?? 0,
        ]);

        return back()->with('success', 'Data kapal berhasil ditambahkan.');
    }

    public function storeCargoProfile(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:cargo_profiles,code'],
            'name' => ['required', 'string', 'max:255'],
            'handling_mode' => ['required', 'in:packaged_default,container,bulk'],
            'default_primary_unit' => ['required', 'string', 'max:30'],
            'use_secondary_unit' => ['nullable', 'boolean'],
            'default_secondary_unit' => ['nullable', 'string', 'max:30'],
            'require_weighbridge' => ['nullable', 'boolean'],
            'spec_label' => ['required', 'string', 'max:60'],
            'ref_label' => ['required', 'string', 'max:60'],
        ]);

        CargoProfile::create([
            ...$validated,
            'use_secondary_unit' => (bool) ($validated['use_secondary_unit'] ?? false),
            'require_weighbridge' => (bool) ($validated['require_weighbridge'] ?? false),
            'is_active' => true,
        ]);

        return back()->with('success', 'Profil muatan baru berhasil ditambahkan.');
    }

    public function toggleUserActive(Request $request, User $user): RedirectResponse
    {
        if ($request->user()->id === $user->id) {
            return back()->withErrors(['user' => 'Anda tidak dapat menonaktifkan akun Anda sendiri.']);
        }

        $user->update(['is_active' => ! $user->is_active]);

        return back()->with('success', "Status aktif {$user->email} diperbarui.");
    }

    public function storeUser(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(array_map(fn (UserRole $r) => $r->value, UserRole::cases()))],
        ]);

        User::create([
            'name' => $validated['name'],
            'email' => mb_strtolower(trim($validated['email'])),
            'password' => $validated['password'],
            'role' => $validated['role'],
            'is_active' => true,
        ]);

        return back()->with('success', 'Pengguna baru berhasil dibuat.');
    }
}
