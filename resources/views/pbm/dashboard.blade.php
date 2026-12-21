@extends('pbm.layouts.app')

@section('title', 'Dashboard — PBM LSM')
@section('page_title', 'Ringkasan Operasional PBM')

@section('content')
@if($shrinkageAlerts->isNotEmpty())
    <div class="alert alert-danger d-flex align-items-start gap-2 shadow-sm" role="alert">
        <i class="bi bi-exclamation-octagon-fill fs-5 flex-shrink-0 mt-1" aria-hidden="true"></i>
        <div>
            <div class="fw-bold">Peringatan Susut Curah (&gt; 0,5%) Terdeteksi!</div>
            <ul class="mb-0 ps-3 small mt-1">
                @foreach($shrinkageAlerts as $alertManifest)
                    @php $st = $alertManifest->shrinkageStats(); @endphp
                    <li>
                        <a href="{{ route('manifests.show', $alertManifest) }}" class="alert-link">
                            {{ $alertManifest->voyage?->vessel?->vessel_name }} ({{ $alertManifest->bl_number }})
                        </a>:
                        Susut {{ number_format($st['shrinkage_pct'], 2, ',', '.') }}%
                        ({{ number_format($st['diff_mt'], 3, ',', '.') }} MT dari target {{ number_format($st['target_mt'], 3, ',', '.') }} MT)
                    </li>
                @endforeach
            </ul>
        </div>
    </div>
@endif

<div class="row g-3 mb-4">
    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex justify-content-between align-items-start">
                <div>
                    <div class="text-body-secondary small mb-1">Kunjungan Kapal Aktif</div>
                    <div class="fs-3 fw-bold">{{ number_format($stats['active_voyages'], 0, ',', '.') }}</div>
                    <small class="text-body-secondary">Jadwal s.d. Bekerja</small>
                </div>
                <span class="rounded-3 bg-primary-subtle text-primary p-2 fs-4">
                    <i class="bi bi-compass-fill" aria-hidden="true"></i>
                </span>
            </div>
        </div>
    </div>

    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex justify-content-between align-items-start">
                <div>
                    <div class="text-body-secondary small mb-1">Alert Dokumen Wajib</div>
                    <div class="fs-3 fw-bold {{ $stats['doc_alerts'] > 0 ? 'text-danger' : 'text-success' }}">
                        {{ number_format($stats['doc_alerts'], 0, ',', '.') }}
                    </div>
                    <small class="text-body-secondary">Kurang / Ditolak / Expired</small>
                </div>
                <span class="rounded-3 {{ $stats['doc_alerts'] > 0 ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success' }} p-2 fs-4">
                    <i class="bi bi-file-earmark-check-fill" aria-hidden="true"></i>
                </span>
            </div>
        </div>
    </div>

    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex justify-content-between align-items-start">
                <div>
                    <div class="text-body-secondary small mb-1">Total Ritase Truk</div>
                    <div class="fs-3 fw-bold">{{ number_format($stats['total_deliveries'], 0, ',', '.') }}</div>
                    <small class="text-body-secondary">Hari ini: {{ number_format($stats['total_deliveries_today'], 0, ',', '.') }} rit</small>
                </div>
                <span class="rounded-3 bg-info-subtle text-info p-2 fs-4">
                    <i class="bi bi-truck" aria-hidden="true"></i>
                </span>
            </div>
        </div>
    </div>

    <div class="col-12 col-sm-6 col-xl-3">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body d-flex justify-content-between align-items-start">
                <div>
                    <div class="text-body-secondary small mb-1">Piutang Tagihan Netto</div>
                    <div class="fs-4 fw-bold">Rp {{ number_format($stats['outstanding_receivable'], 0, ',', '.') }}</div>
                    <small class="text-body-secondary">Belum lunas (setelah PPh 23)</small>
                </div>
                <span class="rounded-3 bg-success-subtle text-success p-2 fs-4">
                    <i class="bi bi-cash-coin" aria-hidden="true"></i>
                </span>
            </div>
        </div>
    </div>
</div>

<div class="row g-4">
    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h2 class="h6 fw-semibold mb-0">Kunjungan Kapal &amp; Kelengkapan Dokumen</h2>
                <a href="{{ route('voyages.index') }}" class="btn btn-outline-primary btn-sm">Semua Kapal</a>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive" tabindex="0" role="region" aria-label="Daftar kunjungan kapal terbaru">
                    <table class="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th scope="col">Kapal / Voyage</th>
                                <th scope="col">Status</th>
                                <th scope="col">Dokumen Wajib</th>
                                <th scope="col" class="text-end">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            @forelse($voyages as $v)
                                @php $doc = $v->documentCompleteness(); @endphp
                                <tr>
                                    <td>
                                        <div class="fw-semibold">{{ $v->vessel?->vessel_name }}</div>
                                        <small class="text-body-secondary">{{ $v->voyage_number }} &middot; {{ $v->berth_location ?: '-' }}</small>
                                    </td>
                                    <td><span class="badge text-bg-secondary">{{ strtoupper($v->status) }}</span></td>
                                    <td style="min-width: 150px;">
                                        <div class="d-flex justify-content-between small mb-1">
                                            <span class="fw-medium">{{ $doc['verified'] }}/{{ $doc['total'] }} Lengkap</span>
                                            @if($doc['missing_or_expired'] > 0)
                                                <span class="badge text-bg-danger">{{ $doc['missing_or_expired'] }} Alert</span>
                                            @endif
                                        </div>
                                        <div class="progress" style="height: 6px;">
                                            <div
                                                class="progress-bar {{ $doc['percent'] === 100 ? 'bg-success' : 'bg-warning' }}"
                                                style="width: {{ $doc['percent'] }}%;"
                                                role="progressbar"
                                                aria-valuenow="{{ $doc['percent'] }}"
                                                aria-valuemin="0"
                                                aria-valuemax="100"
                                            ></div>
                                        </div>
                                    </td>
                                    <td class="text-end">
                                        <a href="{{ route('voyages.show', $v) }}" class="btn btn-sm btn-outline-secondary">Detail</a>
                                    </td>
                                </tr>
                            @empty
                                <tr><td colspan="4" class="text-center text-body-secondary py-4">Belum ada kunjungan kapal.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h2 class="h6 fw-semibold mb-0">Progress Muatan &amp; Pengiriman</h2>
                <a href="{{ route('manifests.index') }}" class="btn btn-outline-primary btn-sm">Semua Manifest</a>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive" tabindex="0" role="region" aria-label="Progress manifest muatan">
                    <table class="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th scope="col">Komoditas / B/L</th>
                                <th scope="col">Profil</th>
                                <th scope="col">Target / Sisa</th>
                                <th scope="col" class="text-end">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            @forelse($manifests as $m)
                                @php
                                    $delivered = $m->deliveredPrimaryQty();
                                    $balance = max(0, (float) $m->manifest_qty - $delivered);
                                @endphp
                                <tr>
                                    <td>
                                        <div class="fw-semibold">{{ $m->commodity_name }}</div>
                                        <small class="text-body-secondary">{{ $m->bl_number }} &middot; {{ $m->voyage?->vessel?->vessel_name }}</small>
                                    </td>
                                    <td>
                                        <span class="badge {{ $m->cargoProfile?->isBulk() ? 'text-bg-warning' : 'text-bg-info' }}">
                                            {{ $m->cargoProfile?->code }}
                                        </span>
                                    </td>
                                    <td class="small">
                                        <div>Target: <strong>{{ number_format((float) $m->manifest_qty, 0, ',', '.') }} {{ $m->unit_type }}</strong></div>
                                        <div>Sisa: <strong class="{{ $balance > 0 ? 'text-primary' : 'text-success' }}">{{ number_format($balance, 0, ',', '.') }} {{ $m->unit_type }}</strong></div>
                                    </td>
                                    <td class="text-end">
                                        <a href="{{ route('manifests.show', $m) }}" class="btn btn-sm btn-primary">Operasional</a>
                                    </td>
                                </tr>
                            @empty
                                <tr><td colspan="4" class="text-center text-body-secondary py-4">Belum ada manifest.</td></tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection
