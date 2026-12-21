@extends('pbm.layouts.app')

@section('title', ($voyage->vessel?->vessel_name ?? 'Voyage') . ' — PBM LSM')
@section('page_title', ($voyage->vessel?->vessel_name ?? 'Kapal') . ' — ' . $voyage->voyage_number)

@section('content')
@if($completeness['missing_or_expired'] > 0)
    <div class="alert alert-danger d-flex align-items-center gap-2 shadow-sm" role="alert">
        <i class="bi bi-exclamation-triangle-fill fs-5" aria-hidden="true"></i>
        <div>
            <strong>Perhatian Kelengkapan Dokumen:</strong>
            Terdapat <strong>{{ $completeness['missing_or_expired'] }}</strong> dokumen wajib yang masih kurang, ditolak, atau kedaluwarsa ({{ $completeness['verified'] }}/{{ $completeness['total'] }} Lengkap).
        </div>
    </div>
@endif

<div class="row g-3 mb-4">
    <div class="col-lg-8">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div>
                        <h2 class="h5 fw-bold mb-1">{{ $voyage->vessel?->vessel_name }} <span class="badge text-bg-primary">{{ $voyage->voyage_number }}</span></h2>
                        <div class="text-body-secondary small">
                            Agen: <strong>{{ $voyage->agent?->name }}</strong> &middot;
                            Dermaga: <strong>{{ $voyage->berth_location ?: '-' }}</strong> &middot;
                            Operasi: <strong class="text-uppercase">{{ $voyage->operation_type }}</strong>
                        </div>
                    </div>
                    <span class="badge text-bg-secondary fs-6">{{ strtoupper($voyage->status) }}</span>
                </div>

                @can('update', $voyage)
                    <form action="{{ route('voyages.status', $voyage) }}" method="POST" class="row g-2 align-items-end border-top pt-3">
                        @csrf
                        @method('PATCH')
                        <div class="col-sm-4 col-md-3">
                            <label for="v-status" class="form-label small mb-1">Status Kapal</label>
                            <select id="v-status" name="status" class="form-select form-select-sm">
                                @foreach(['scheduled', 'anchored', 'berthed', 'working', 'completed', 'departed'] as $st)
                                    <option value="{{ $st }}" @selected($voyage->status === $st)>{{ strtoupper($st) }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-sm-4 col-md-3">
                            <label for="v-berth" class="form-label small mb-1">Dermaga</label>
                            <input id="v-berth" type="text" name="berth_location" value="{{ $voyage->berth_location }}" class="form-control form-control-sm">
                        </div>
                        <div class="col-sm-4 col-md-3">
                            <label for="v-ata" class="form-label small mb-1">ATA (WIB)</label>
                            <input id="v-ata" type="datetime-local" name="ata" value="{{ $voyage->ata?->timezone('Asia/Jakarta')->format('Y-m-d\TH:i') }}" class="form-control form-control-sm">
                        </div>
                        <div class="col-md-3">
                            <button type="submit" class="btn btn-primary btn-sm w-100">Update Status</button>
                        </div>
                    </form>
                @endcan
            </div>
        </div>
    </div>

    <div class="col-lg-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="fw-semibold">Rasio Dokumen Wajib</span>
                    <span class="badge {{ $completeness['percent'] === 100 ? 'text-bg-success' : 'text-bg-warning' }}">
                        {{ $completeness['verified'] }}/{{ $completeness['total'] }} Lengkap
                    </span>
                </div>
                <div class="progress mb-3" style="height: 10px;">
                    <div class="progress-bar {{ $completeness['percent'] === 100 ? 'bg-success' : 'bg-warning' }}" style="width: {{ $completeness['percent'] }}%;"></div>
                </div>
                @can('create', App\Models\Invoice::class)
                    <form action="{{ route('invoices.from-voyage') }}" method="POST" class="border-top pt-2">
                        @csrf
                        <input type="hidden" name="voyage_id" value="{{ $voyage->id }}">
                        <label for="bill_to_partner_id" class="form-label small fw-medium mb-1">Generate Proforma Tagihan:</label>
                        <div class="input-group input-group-sm">
                            <select id="bill_to_partner_id" name="bill_to_partner_id" class="form-select" required>
                                @foreach($billToPartners as $p)
                                    <option value="{{ $p->id }}">{{ $p->name }}</option>
                                @endforeach
                            </select>
                            <button type="submit" class="btn btn-success">Buat Proforma</button>
                        </div>
                    </form>
                @endcan
            </div>
        </div>
    </div>
</div>

{{-- Checklist Dokumen Wajib --}}
<div class="card border-0 shadow-sm mb-4">
    <div class="card-header bg-transparent border-bottom py-3">
        <h3 class="h6 fw-semibold mb-0">Checklist Dokumen Kepelabuhanan &amp; Bea Cukai</h3>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive" tabindex="0" role="region" aria-label="Daftar dokumen kapal">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Kode</th>
                        <th scope="col">Nama Dokumen</th>
                        <th scope="col">No. Dokumen &amp; Masa Berlaku</th>
                        <th scope="col">Status</th>
                        <th scope="col">Aksi Dokumen</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($voyage->documents as $doc)
                        @php
                            $eff = $doc->effectiveStatus();
                            $badgeMap = [
                                'verified' => 'success',
                                'uploaded' => 'info',
                                'missing' => 'danger',
                                'rejected' => 'danger',
                                'expired' => 'danger',
                            ];
                        @endphp
                        <tr>
                            <td><code>{{ $doc->documentType?->code }}</code></td>
                            <td>
                                <div class="fw-medium">{{ $doc->documentType?->name }}</div>
                                <small class="text-body-secondary text-uppercase">{{ $doc->documentType?->category }}</small>
                            </td>
                            <td class="small">
                                <div>No: <strong>{{ $doc->document_number ?: '-' }}</strong></div>
                                <div class="text-body-secondary">Exp: {{ $doc->expiry_date?->format('d/m/Y') ?: '-' }}</div>
                            </td>
                            <td>
                                <span class="badge text-bg-{{ $badgeMap[$eff] ?? 'secondary' }}">{{ strtoupper($eff) }}</span>
                                @if($doc->verified_at)
                                    <div class="small text-body-secondary">Oleh {{ $doc->verifier?->name }}</div>
                                @endif
                            </td>
                            <td>
                                @can('update', $doc)
                                    <form action="{{ route('voyage-documents.update', $doc) }}" method="POST" enctype="multipart/form-data" class="d-flex flex-wrap gap-1 align-items-center">
                                        @csrf
                                        <input type="text" name="document_number" value="{{ $doc->document_number }}" placeholder="No. Dok" class="form-control form-control-sm" style="width: 120px;">
                                        <input type="date" name="expiry_date" value="{{ $doc->expiry_date?->format('Y-m-d') }}" class="form-control form-control-sm" style="width: 135px;">
                                        <input type="file" name="file" class="form-control form-control-sm" style="width: 170px;">
                                        <select name="verification_status" class="form-select form-select-sm" style="width: 115px;">
                                            <option value="uploaded" @selected($doc->verification_status === 'uploaded')>Uploaded</option>
                                            @can('verify', $doc)
                                                <option value="verified" @selected($doc->verification_status === 'verified')>Verified</option>
                                                <option value="rejected" @selected($doc->verification_status === 'rejected')>Rejected</option>
                                            @endcan
                                        </select>
                                        <button type="submit" class="btn btn-sm btn-outline-primary">Simpan</button>
                                    </form>
                                @else
                                    <span class="text-body-secondary small">Lihat saja</span>
                                @endcan
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    </div>
</div>

{{-- Manifest Muatan --}}
<div class="card border-0 shadow-sm mb-4">
    <div class="card-header bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
        <h3 class="h6 fw-semibold mb-0">Manifest Muatan di Kapal Ini</h3>
        @can('create', App\Models\CargoManifest::class)
            <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="collapse" data-bs-target="#addManifestBox">
                <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Tambah Manifest
            </button>
        @endcan
    </div>

    @can('create', App\Models\CargoManifest::class)
        @php
            $profileData = $cargoProfiles->mapWithKeys(fn ($p) => [
                $p->id => [
                    'primary' => $p->default_primary_unit,
                    'use_secondary' => $p->use_secondary_unit,
                    'secondary' => $p->default_secondary_unit ?? '',
                    'spec_label' => $p->spec_label,
                    'ref_label' => $p->ref_label,
                    'mode' => $p->handling_mode,
                ],
            ]);
            $firstProfileId = $cargoProfiles->first()?->id ?? 1;
        @endphp
        <div class="collapse border-bottom p-3 bg-body-tertiary" id="addManifestBox"
             x-data="{
                 profiles: {{ Js::from($profileData) }},
                 selectedId: '{{ $firstProfileId }}',
                 get current() { return this.profiles[this.selectedId] || { primary: 'UNIT', use_secondary: false, secondary: '', spec_label: 'Spesifikasi', ref_label: 'B/L' }; }
             }">
            <form action="{{ route('manifests.store', $voyage) }}" method="POST" class="row g-3">
                @csrf
                <div class="col-md-4">
                    <label for="cargo_profile_id" class="form-label small fw-medium">Profil Muatan</label>
                    <select id="cargo_profile_id" name="cargo_profile_id" x-model="selectedId" class="form-select form-select-sm" required>
                        @foreach($cargoProfiles as $cp)
                            <option value="{{ $cp->id }}">{{ $cp->name }} ({{ $cp->code }})</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-md-4">
                    <label for="consignee_id" class="form-label small fw-medium">Consignee / Pemilik Barang</label>
                    <select id="consignee_id" name="consignee_id" class="form-select form-select-sm" required>
                        @foreach($consignees as $c)
                            <option value="{{ $c->id }}">{{ $c->name }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="col-md-4">
                    <label for="bl_number" class="form-label small fw-medium">Nomor B/L</label>
                    <input id="bl_number" type="text" name="bl_number" class="form-control form-control-sm" required>
                </div>
                <div class="col-md-4">
                    <label for="commodity_name" class="form-label small fw-medium">Nama Komoditas</label>
                    <input id="commodity_name" type="text" name="commodity_name" class="form-control form-control-sm" required>
                </div>
                <div class="col-md-4">
                    <label for="cargo_category" class="form-label small fw-medium">Kategori / Judul WA</label>
                    <input id="cargo_category" type="text" name="cargo_category" class="form-control form-control-sm" placeholder="TISSUE ROLL LOCAL" required>
                </div>
                <div class="col-md-4">
                    <label for="reference_numbers" class="form-label small fw-medium">Referensi (<span x-text="current.ref_label"></span>)</label>
                    <input id="reference_numbers" type="text" name="reference_numbers" class="form-control form-control-sm" placeholder="64005148, 64006079">
                </div>
                <div class="col-md-3">
                    <label for="manifest_qty" class="form-label small fw-medium">Target Qty Utama</label>
                    <div class="input-group input-group-sm">
                        <input id="manifest_qty" type="number" step="0.01" name="manifest_qty" class="form-control" required>
                        <input type="text" name="unit_type" :value="current.primary" class="form-control" style="max-width: 90px;" required>
                    </div>
                </div>
                <div class="col-md-3" x-show="current.use_secondary">
                    <label for="manifest_secondary_qty" class="form-label small fw-medium">Target Qty Sekunder</label>
                    <div class="input-group input-group-sm">
                        <input id="manifest_secondary_qty" type="number" step="0.01" name="manifest_secondary_qty" class="form-control">
                        <input type="text" name="secondary_unit_type" :value="current.secondary" class="form-control" style="max-width: 90px;">
                    </div>
                </div>
                <div class="col-md-2">
                    <label for="manifest_weight_mt" class="form-label small fw-medium">Berat (MT)</label>
                    <input id="manifest_weight_mt" type="number" step="0.001" name="manifest_weight_mt" value="0" class="form-control form-control-sm" required>
                </div>
                <div class="col-md-4">
                    <label for="specs_input" class="form-label small fw-medium">Daftar <span x-text="current.spec_label"></span> (pisah koma)</label>
                    <input id="specs_input" type="text" name="specs_input" class="form-control form-control-sm" placeholder="FC 13.5 GSM, FC 14.4 GSM">
                </div>
                <div class="col-12">
                    <button type="submit" class="btn btn-success btn-sm">Simpan Manifest</button>
                </div>
            </form>
        </div>
    @endcan

    <div class="card-body p-0">
        <div class="table-responsive" tabindex="0" role="region" aria-label="Manifest muatan pada voyage ini">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">B/L &amp; Komoditas</th>
                        <th scope="col">Consignee</th>
                        <th scope="col">Profil</th>
                        <th scope="col">Target Manifest</th>
                        <th scope="col" class="text-end">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($voyage->manifests as $m)
                        <tr>
                            <td>
                                <div class="fw-semibold">{{ $m->commodity_name }}</div>
                                <small class="text-body-secondary">{{ $m->bl_number }}</small>
                            </td>
                            <td>{{ $m->consignee?->name }}</td>
                            <td><span class="badge text-bg-info">{{ $m->cargoProfile?->code }}</span></td>
                            <td>
                                {{ number_format((float) $m->manifest_qty, 0, ',', '.') }} {{ $m->unit_type }}
                                @if($m->manifest_weight_mt > 0)
                                    <div class="small text-body-secondary">{{ number_format((float) $m->manifest_weight_mt, 3, ',', '.') }} MT</div>
                                @endif
                            </td>
                            <td class="text-end">
                                <a href="{{ route('manifests.show', $m) }}" class="btn btn-sm btn-primary">Input Tally &amp; Rekap WA</a>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="text-center text-body-secondary py-3">Belum ada manifest pada voyage ini.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>

{{-- SOF & Equipment --}}
<div class="row g-4">
    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Statement of Facts (SOF)</h3>
            </div>
            <div class="card-body">
                @if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops', 'tally', 'doc_officer']))
                    <form action="{{ route('voyages.sof.store', $voyage) }}" method="POST" class="row g-2 mb-3">
                        @csrf
                        <div class="col-sm-5">
                            <input type="datetime-local" name="event_time" value="{{ now('Asia/Jakarta')->format('Y-m-d\TH:i') }}" class="form-control form-control-sm" required>
                        </div>
                        <div class="col-sm-4">
                            <select name="event_category" class="form-select form-select-sm" required>
                                @foreach(['navigation', 'operation', 'weather_delay', 'equipment_delay', 'customs', 'other'] as $cat)
                                    <option value="{{ $cat }}">{{ strtoupper($cat) }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-sm-3">
                            <button type="submit" class="btn btn-outline-primary btn-sm w-100">Catat SOF</button>
                        </div>
                        <div class="col-12">
                            <input type="text" name="description" class="form-control form-control-sm" placeholder="Deskripsi kejadian di pelabuhan..." required>
                        </div>
                    </form>
                @endif

                <ul class="list-group list-group-flush small">
                    @forelse($voyage->statementOfFacts as $sof)
                        <li class="list-group-item px-0">
                            <div class="d-flex justify-content-between">
                                <span class="badge text-bg-secondary">{{ strtoupper($sof->event_category) }}</span>
                                <span class="text-body-secondary">{{ $sof->event_time?->timezone('Asia/Jakarta')->format('d/m/Y H:i') }} WIB</span>
                            </div>
                            <div class="mt-1">{{ $sof->description }}</div>
                        </li>
                    @empty
                        <li class="list-group-item px-0 text-body-secondary">Belum ada catatan SOF.</li>
                    @endforelse
                </ul>
            </div>
        </div>
    </div>

    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Penggunaan Alat Bongkar Muat</h3>
            </div>
            <div class="card-body">
                @if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops', 'tally']))
                    <form action="{{ route('voyages.equipment.store', $voyage) }}" method="POST" class="row g-2 mb-3">
                        @csrf
                        <div class="col-sm-6">
                            <select name="tariff_id" class="form-select form-select-sm" required>
                                @foreach($tariffs as $t)
                                    <option value="{{ $t->id }}">{{ $t->service_name }} (Rp {{ number_format((float) $t->unit_price, 0, ',', '.') }}/{{ $t->billing_unit }})</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-sm-6">
                            <input type="text" name="equipment_name" class="form-control form-control-sm" placeholder="Nama unit alat (misal Forklift 5T #1)" required>
                        </div>
                        <div class="col-sm-5">
                            <input type="datetime-local" name="start_time" value="{{ now('Asia/Jakarta')->format('Y-m-d\TH:i') }}" class="form-control form-control-sm" required>
                        </div>
                        <div class="col-sm-4">
                            <input type="number" step="0.01" name="duration_qty" value="1" class="form-control form-control-sm" placeholder="Durasi" required>
                        </div>
                        <div class="col-sm-3">
                            <button type="submit" class="btn btn-outline-primary btn-sm w-100">Simpan Alat</button>
                        </div>
                    </form>
                @endif

                <ul class="list-group list-group-flush small">
                    @forelse($voyage->equipmentUsages as $eq)
                        <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                            <div>
                                <div class="fw-semibold">{{ $eq->equipment_name }}</div>
                                <div class="text-body-secondary">Durasi: {{ $eq->duration_qty }} {{ $eq->tariff?->billing_unit }}</div>
                            </div>
                            <span class="badge {{ $eq->is_billed ? 'text-bg-success' : 'text-bg-warning' }}">
                                {{ $eq->is_billed ? 'Sudah Ditagih' : 'Belum Ditagih' }}
                            </span>
                        </li>
                    @empty
                        <li class="list-group-item px-0 text-body-secondary">Belum ada pemakaian alat tercatat.</li>
                    @endforelse
                </ul>
            </div>
        </div>
    </div>
</div>
@endsection
