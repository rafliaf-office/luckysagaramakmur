@extends('pbm.layouts.app')

@section('title', 'Kunjungan Kapal — PBM LSM')
@section('page_title', 'Manajemen Kunjungan Kapal (Voyages)')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <form method="GET" action="{{ route('voyages.index') }}" class="d-flex flex-wrap gap-2">
        <input type="search" name="q" value="{{ request('q') }}" class="form-control form-control-sm" placeholder="Cari kapal / voyage..." style="width: 220px;">
        <select name="status" class="form-select form-select-sm" style="width: 170px;">
            <option value="">Semua Status</option>
            @foreach(['scheduled', 'anchored', 'berthed', 'working', 'completed', 'departed'] as $st)
                <option value="{{ $st }}" @selected(request('status') === $st)>{{ strtoupper($st) }}</option>
            @endforeach
        </select>
        <button type="submit" class="btn btn-outline-secondary btn-sm">Filter</button>
    </form>

    @can('create', App\Models\Voyage::class)
        <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#newVoyageModal">
            <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Tambah Kunjungan Kapal
        </button>
    @endcan
</div>

<div class="card border-0 shadow-sm">
    <div class="card-body p-0">
        <div class="table-responsive pbm-table-wrapper" tabindex="0" role="region" aria-label="Tabel kunjungan kapal">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Kapal</th>
                        <th scope="col">No. Voyage / Operasi</th>
                        <th scope="col">Agen</th>
                        <th scope="col">Dermaga &amp; ETA</th>
                        <th scope="col">Kelengkapan Dokumen</th>
                        <th scope="col">Status</th>
                        <th scope="col" class="text-end">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($voyages as $v)
                        @php $doc = $v->documentCompleteness(); @endphp
                        <tr>
                            <td class="fw-semibold">{{ $v->vessel?->vessel_name }}</td>
                            <td>
                                <div>{{ $v->voyage_number }}</div>
                                <small class="text-body-secondary text-uppercase">{{ $v->operation_type }}</small>
                            </td>
                            <td>{{ $v->agent?->name }}</td>
                            <td class="small">
                                <div>{{ $v->berth_location ?: '-' }}</div>
                                <div class="text-body-secondary">{{ $v->eta?->timezone('Asia/Jakarta')->format('d/m/Y H:i') }} WIB</div>
                            </td>
                            <td style="min-width: 170px;">
                                <div class="d-flex justify-content-between small mb-1">
                                    <span class="badge {{ $doc['percent'] === 100 ? 'text-bg-success' : 'text-bg-warning' }}">
                                        {{ $doc['verified'] }}/{{ $doc['total'] }} Lengkap
                                    </span>
                                    @if($doc['missing_or_expired'] > 0)
                                        <span class="badge text-bg-danger">{{ $doc['missing_or_expired'] }} Kurang/Exp</span>
                                    @endif
                                </div>
                                <div class="progress" style="height: 6px;">
                                    <div class="progress-bar {{ $doc['percent'] === 100 ? 'bg-success' : 'bg-warning' }}" style="width: {{ $doc['percent'] }}%;"></div>
                                </div>
                            </td>
                            <td><span class="badge text-bg-secondary">{{ strtoupper($v->status) }}</span></td>
                            <td class="text-end">
                                <a href="{{ route('voyages.show', $v) }}" class="btn btn-sm btn-primary">Kelola</a>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Tidak ada data kunjungan kapal.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
    @if($voyages->hasPages())
        <div class="card-footer bg-transparent">{{ $voyages->links() }}</div>
    @endif
</div>

@can('create', App\Models\Voyage::class)
<div class="modal fade" id="newVoyageModal" tabindex="-1" aria-labelledby="newVoyageModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <form action="{{ route('voyages.store') }}" method="POST" class="modal-content">
            @csrf
            <div class="modal-header">
                <h5 class="modal-title" id="newVoyageModalLabel">Buat Kunjungan Kapal Baru</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
            </div>
            <div class="modal-body">
                <div class="alert alert-info small py-2">
                    <i class="bi bi-info-circle-fill me-1" aria-hidden="true"></i>
                    Sistem akan otomatis men-generate checklist dokumen wajib (PKK, PPKB, RKBM, BC11, SPPB) dengan status awal <code>missing</code>.
                </div>
                <div class="row g-3">
                    <div class="col-md-6">
                        <label for="vessel_id" class="form-label">Kapal</label>
                        <select id="vessel_id" name="vessel_id" class="form-select" required>
                            @foreach($vessels as $vessel)
                                <option value="{{ $vessel->id }}">{{ $vessel->vessel_name }} ({{ $vessel->vessel_type }})</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label for="agent_id" class="form-label">Agen Kapal</label>
                        <select id="agent_id" name="agent_id" class="form-select" required>
                            @foreach($agents as $agent)
                                <option value="{{ $agent->id }}">{{ $agent->name }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="voyage_number" class="form-label">Nomor Voyage</label>
                        <input id="voyage_number" name="voyage_number" type="text" class="form-control" placeholder="VOYAGE 28" required>
                    </div>
                    <div class="col-md-4">
                        <label for="operation_type" class="form-label">Jenis Operasi</label>
                        <select id="operation_type" name="operation_type" class="form-select" required>
                            <option value="discharge">Bongkar (Discharge)</option>
                            <option value="loading">Muat (Loading)</option>
                            <option value="both">Bongkar &amp; Muat</option>
                        </select>
                    </div>
                    <div class="col-md-4">
                        <label for="status" class="form-label">Status Awal</label>
                        <select id="status" name="status" class="form-select" required>
                            @foreach(['scheduled', 'anchored', 'berthed', 'working'] as $st)
                                <option value="{{ $st }}">{{ strtoupper($st) }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label for="berth_location" class="form-label">Lokasi Sandar / Dermaga</label>
                        <input id="berth_location" name="berth_location" type="text" class="form-control" placeholder="Dermaga Jamrud Utara">
                    </div>
                    <div class="col-md-3">
                        <label for="eta" class="form-label">ETA (WIB)</label>
                        <input id="eta" name="eta" type="datetime-local" class="form-control">
                    </div>
                    <div class="col-md-3">
                        <label for="etd" class="form-label">ETD (WIB)</label>
                        <input id="etd" name="etd" type="datetime-local" class="form-control">
                    </div>
                    <div class="col-12">
                        <label for="notes" class="form-label">Catatan</label>
                        <textarea id="notes" name="notes" rows="2" class="form-control"></textarea>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button>
                <button type="submit" class="btn btn-primary">Simpan &amp; Generate Checklist</button>
            </div>
        </form>
    </div>
</div>
@endcan
@endsection
