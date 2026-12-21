@extends('pbm.layouts.app')

@section('title', 'Pengiriman & Gate — PBM LSM')
@section('page_title', 'Pengiriman Ritase Truk & Gate Control')

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <form method="GET" action="{{ route('deliveries.index') }}" class="d-flex flex-wrap gap-2">
        <input type="search" name="q" value="{{ request('q') }}" class="form-control form-control-sm" placeholder="Cari nopol / SJ / sopir..." style="width: 230px;">
        <select name="status" class="form-select form-select-sm" style="width: 160px;">
            <option value="">Semua Status</option>
            @foreach(['loading', 'in_transit', 'delivered', 'dispute'] as $st)
                <option value="{{ $st }}" @selected(request('status') === $st)>{{ strtoupper($st) }}</option>
            @endforeach
        </select>
        <button type="submit" class="btn btn-outline-secondary btn-sm">Filter</button>
    </form>
    <a href="{{ route('manifests.index') }}" class="btn btn-primary btn-sm">Input Ritase di Manifest</a>
</div>

<div class="card border-0 shadow-sm">
    <div class="card-body p-0">
        <div class="table-responsive pbm-table-wrapper" tabindex="0" role="region" aria-label="Tabel pengiriman dan gate control">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Surat Jalan / QR</th>
                        <th scope="col">Kapal &amp; Muatan</th>
                        <th scope="col">Nopol / Vendor</th>
                        <th scope="col">Tgl &amp; Shift</th>
                        <th scope="col">Qty &amp; Netto</th>
                        <th scope="col">Status</th>
                        <th scope="col" class="text-end">Gate / POD</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($deliveries as $d)
                        @php $manifest = $d->deliveryOrder?->manifest; @endphp
                        <tr>
                            <td>
                                <div class="fw-semibold">{{ $d->sj_number }}</div>
                                <small class="text-body-secondary font-monospace">{{ substr((string) $d->qr_token, 0, 8) }}</small>
                            </td>
                            <td class="small">
                                <div class="fw-medium">{{ $manifest?->commodity_name }}</div>
                                <div class="text-body-secondary">{{ $manifest?->voyage?->vessel?->vessel_name }}</div>
                            </td>
                            <td>
                                <div class="fw-semibold">{{ $d->truck_plate }}</div>
                                <small class="text-body-secondary">{{ $d->transporter?->name }}</small>
                            </td>
                            <td class="small">
                                <div>{{ $d->work_date?->format('d/m/Y') }}</div>
                                <span class="badge text-bg-secondary">Shift {{ $d->shift_number }}</span>
                            </td>
                            <td class="small">
                                <div class="fw-semibold">{{ number_format((float) $d->qty_delivered, 2, ',', '.') }} {{ $manifest?->unit_type }}</div>
                                @if($d->gross_weight_kg > 0)
                                    <div class="text-body-secondary">Netto: {{ number_format((float) $d->net_weight_kg, 0, ',', '.') }} Kg</div>
                                @endif
                            </td>
                            <td>
                                @php
                                    $stMap = ['loading' => 'warning', 'in_transit' => 'info', 'delivered' => 'success', 'dispute' => 'danger'];
                                @endphp
                                <span class="badge text-bg-{{ $stMap[$d->status] ?? 'secondary' }}">{{ strtoupper($d->status) }}</span>
                                @if($d->pod_receiver_name)
                                    <div class="small text-body-secondary">POD: {{ $d->pod_receiver_name }}</div>
                                @endif
                            </td>
                            <td class="text-end">
                                @can('gateAction', $d)
                                    <div class="d-inline-flex flex-wrap gap-1 justify-content-end">
                                        @if($d->status === 'loading')
                                            <form action="{{ route('deliveries.gate', $d) }}" method="POST">
                                                @csrf
                                                @method('PATCH')
                                                <input type="hidden" name="action" value="gate_out">
                                                <button type="submit" class="btn btn-sm btn-outline-primary">Gate Out</button>
                                            </form>
                                        @elseif($d->status === 'in_transit')
                                            <form action="{{ route('deliveries.gate', $d) }}" method="POST" class="d-inline-flex gap-1">
                                                @csrf
                                                @method('PATCH')
                                                <input type="hidden" name="action" value="delivered">
                                                <input type="text" name="pod_receiver_name" placeholder="Penerima POD" class="form-control form-control-sm" style="width: 120px;">
                                                <button type="submit" class="btn btn-sm btn-success">POD Selesai</button>
                                            </form>
                                        @endif
                                    </div>
                                @endcan
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Belum ada data pengiriman.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
    @if($deliveries->hasPages())
        <div class="card-footer bg-transparent">{{ $deliveries->links() }}</div>
    @endif
</div>
@endsection
