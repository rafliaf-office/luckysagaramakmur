@extends('pbm.layouts.app')

@section('title', 'Muatan & Tally — PBM LSM')
@section('page_title', 'Daftar Manifest Muatan & Tally')

@section('content')
<div class="d-flex flex-wrap gap-2 mb-3">
    <a href="{{ route('manifests.index') }}" class="btn btn-sm {{ !request('handling_mode') ? 'btn-primary' : 'btn-outline-secondary' }}">Semua Profil</a>
    <a href="{{ route('manifests.index', ['handling_mode' => 'packaged_default']) }}" class="btn btn-sm {{ request('handling_mode') === 'packaged_default' ? 'btn-primary' : 'btn-outline-secondary' }}">Kargo Kemasan (Packaged)</a>
    <a href="{{ route('manifests.index', ['handling_mode' => 'bulk']) }}" class="btn btn-sm {{ request('handling_mode') === 'bulk' ? 'btn-primary' : 'btn-outline-secondary' }}">Jalur Curah (Bulk)</a>
</div>

<div class="card border-0 shadow-sm">
    <div class="card-body p-0">
        <div class="table-responsive pbm-table-wrapper" tabindex="0" role="region" aria-label="Tabel manifest muatan">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Kapal &amp; Voyage</th>
                        <th scope="col">B/L &amp; Komoditas</th>
                        <th scope="col">Profil Muatan</th>
                        <th scope="col">Target</th>
                        <th scope="col">Terkirim / Realisasi</th>
                        <th scope="col">Balance / Susut</th>
                        <th scope="col" class="text-end">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($manifests as $m)
                        @php
                            $isBulk = $m->cargoProfile?->isBulk() ?? false;
                            $delivered = $m->deliveredPrimaryQty();
                            $balance = max(0, (float) $m->manifest_qty - $delivered);
                            $shrink = $isBulk ? $m->shrinkageStats() : null;
                        @endphp
                        <tr>
                            <td>
                                <div class="fw-semibold">{{ $m->voyage?->vessel?->vessel_name }}</div>
                                <small class="text-body-secondary">{{ $m->voyage?->voyage_number }}</small>
                            </td>
                            <td>
                                <div class="fw-medium">{{ $m->commodity_name }}</div>
                                <small class="text-body-secondary">{{ $m->bl_number }} &middot; {{ $m->consignee?->name }}</small>
                            </td>
                            <td>
                                <span class="badge {{ $isBulk ? 'text-bg-warning' : 'text-bg-info' }}">{{ $m->cargoProfile?->code }}</span>
                            </td>
                            <td>{{ number_format((float) $m->manifest_qty, 0, ',', '.') }} {{ $m->unit_type }}</td>
                            <td>
                                @if($isBulk && $shrink)
                                    {{ number_format($shrink['realized_mt'], 3, ',', '.') }} MT
                                @else
                                    {{ number_format($delivered, 0, ',', '.') }} {{ $m->unit_type }}
                                @endif
                            </td>
                            <td>
                                @if($isBulk && $shrink)
                                    @if($shrink['is_alert'])
                                        <span class="badge text-bg-danger">Susut {{ number_format($shrink['shrinkage_pct'], 2, ',', '.') }}%</span>
                                    @else
                                        <span class="badge text-bg-success">Susut {{ number_format($shrink['shrinkage_pct'], 2, ',', '.') }}%</span>
                                    @endif
                                @else
                                    <span class="fw-semibold">{{ number_format($balance, 0, ',', '.') }} {{ $m->unit_type }}</span>
                                @endif
                            </td>
                            <td class="text-end">
                                <a href="{{ route('manifests.show', $m) }}" class="btn btn-sm btn-primary">Operasional &amp; WA</a>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Belum ada manifest.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
    @if($manifests->hasPages())
        <div class="card-footer bg-transparent">{{ $manifests->links() }}</div>
    @endif
</div>
@endsection
