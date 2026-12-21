@extends('pbm.layouts.app')

@section('title', 'Master Data & User — PBM LSM')
@section('page_title', 'Master Data Operasional & Manajemen User')

@section('content')
<div class="row g-4">
    {{-- Cargo Profiles --}}
    <div class="col-12">
        <div class="card border-0 shadow-sm">
            <div class="card-header bg-transparent border-bottom py-3">
                <h2 class="h6 fw-semibold mb-0">Profil Muatan Dinamis (`cargo_profiles`)</h2>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th>Kode</th>
                                <th>Nama Profil</th>
                                <th>Mode</th>
                                <th>Satuan Utama</th>
                                <th>Satuan Sekunder</th>
                                <th>Weighbridge</th>
                                <th>Label Spec / Ref</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach($cargoProfiles as $cp)
                                <tr>
                                    <td><code>{{ $cp->code }}</code></td>
                                    <td class="fw-medium">{{ $cp->name }}</td>
                                    <td><span class="badge {{ $cp->isBulk() ? 'text-bg-warning' : 'text-bg-info' }}">{{ $cp->handling_mode }}</span></td>
                                    <td>{{ $cp->default_primary_unit }}</td>
                                    <td>{{ $cp->use_secondary_unit ? $cp->default_secondary_unit : 'Nonaktif' }}</td>
                                    <td><span class="badge {{ $cp->require_weighbridge ? 'text-bg-primary' : 'text-bg-secondary' }}">{{ $cp->require_weighbridge ? 'Wajib' : 'Opsional' }}</span></td>
                                    <td class="small">{{ $cp->spec_label }} / {{ $cp->ref_label }}</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    {{-- Partners & Vessels --}}
    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Partners (Agen, Consignee, Transporter)</h3>
            </div>
            <div class="card-body">
                @if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops']))
                    <form action="{{ route('masters.partners.store') }}" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        @csrf
                        <div class="col-4"><input type="text" name="code" class="form-control form-control-sm" placeholder="Kode" required></div>
                        <div class="col-4"><input type="text" name="name" class="form-control form-control-sm" placeholder="Nama PT" required></div>
                        <div class="col-4">
                            <select name="partner_type" class="form-select form-select-sm" required>
                                @foreach(['shipping_line', 'agent', 'consignee', 'shipper', 'transporter'] as $pt)
                                    <option value="{{ $pt }}">{{ $pt }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-12"><button type="submit" class="btn btn-primary btn-sm">Tambah Partner</button></div>
                    </form>
                @endif
                <ul class="list-group list-group-flush small">
                    @foreach($partners as $p)
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <span><strong>{{ $p->name }}</strong> (<code>{{ $p->code }}</code>)</span>
                            <span class="badge text-bg-secondary">{{ $p->partner_type }}</span>
                        </li>
                    @endforeach
                </ul>
            </div>
        </div>
    </div>

    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Data Kapal (`vessels`)</h3>
            </div>
            <div class="card-body">
                @if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops']))
                    <form action="{{ route('masters.vessels.store') }}" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        @csrf
                        <div class="col-4"><input type="text" name="imo_number" class="form-control form-control-sm" placeholder="IMO"></div>
                        <div class="col-4"><input type="text" name="vessel_name" class="form-control form-control-sm" placeholder="Nama Kapal" required></div>
                        <div class="col-4"><input type="text" name="vessel_type" class="form-control form-control-sm" placeholder="Tipe Kapal"></div>
                        <div class="col-12"><button type="submit" class="btn btn-primary btn-sm">Tambah Kapal</button></div>
                    </form>
                @endif
                <ul class="list-group list-group-flush small">
                    @foreach($vessels as $v)
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <span><strong>{{ $v->vessel_name }}</strong> ({{ $v->vessel_type ?: '-' }})</span>
                            <span class="text-body-secondary">IMO: {{ $v->imo_number ?: '-' }}</span>
                        </li>
                    @endforeach
                </ul>
            </div>
        </div>
    </div>

    {{-- User Management (Superadmin) --}}
    @if(auth()->user()?->hasAnyRole(['superadmin']))
        <div class="col-12">
            <div class="card border-0 shadow-sm">
                <div class="card-header bg-transparent border-bottom py-3">
                    <h3 class="h6 fw-semibold mb-0">Manajemen Pengguna &amp; Role RBAC (Superadmin)</h3>
                </div>
                <div class="card-body">
                    <form action="{{ route('masters.users.store') }}" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        @csrf
                        <div class="col-md-3"><input type="text" name="name" class="form-control form-control-sm" placeholder="Nama" required></div>
                        <div class="col-md-3"><input type="email" name="email" class="form-control form-control-sm" placeholder="Email" required></div>
                        <div class="col-md-2"><input type="password" name="password" class="form-control form-control-sm" placeholder="Sandi (min 8)" required></div>
                        <div class="col-md-2">
                            <select name="role" class="form-select form-select-sm" required>
                                @foreach($roles as $r)
                                    <option value="{{ $r->value }}">{{ $r->label() }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-md-2"><button type="submit" class="btn btn-primary btn-sm w-100">Tambah User</button></div>
                    </form>

                    <div class="table-responsive">
                        <table class="table table-sm align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>Nama</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th class="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach($users as $u)
                                    <tr>
                                        <td class="fw-medium">{{ $u->name }}</td>
                                        <td><code>{{ $u->email }}</code></td>
                                        <td><span class="badge text-bg-primary">{{ $u->role?->label() }}</span></td>
                                        <td><span class="badge {{ $u->is_active ? 'text-bg-success' : 'text-bg-danger' }}">{{ $u->is_active ? 'Aktif' : 'Nonaktif' }}</span></td>
                                        <td class="text-end">
                                            @if(auth()->id() !== $u->id)
                                                <form action="{{ route('masters.users.toggle', $u) }}" method="POST">
                                                    @csrf
                                                    @method('PATCH')
                                                    <button type="submit" class="btn btn-sm {{ $u->is_active ? 'btn-outline-danger' : 'btn-outline-success' }}">
                                                        {{ $u->is_active ? 'Nonaktifkan' : 'Aktifkan' }}
                                                    </button>
                                                </form>
                                            @endif
                                        </td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    @endif
</div>
@endsection
