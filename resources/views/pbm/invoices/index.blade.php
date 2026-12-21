@extends('pbm.layouts.app')

@section('title', 'Tagihan & Invoice — PBM LSM')
@section('page_title', 'Billing: Proforma, Invoice & Pembayaran')

@section('content')
@can('create', App\Models\Invoice::class)
<div class="card border-0 shadow-sm mb-4">
    <div class="card-body">
        <form action="{{ route('invoices.from-voyage') }}" method="POST" class="row g-2 align-items-end">
            @csrf
            <div class="col-md-4">
                <label for="inv_voyage_id" class="form-label small fw-medium mb-1">Pilih Kunjungan Kapal</label>
                <select id="inv_voyage_id" name="voyage_id" class="form-select form-select-sm" required>
                    @foreach($voyages as $v)
                        <option value="{{ $v->id }}">{{ $v->vessel?->vessel_name }} — {{ $v->voyage_number }}</option>
                    @endforeach
                </select>
            </div>
            <div class="col-md-4">
                <label for="inv_partner_id" class="form-label small fw-medium mb-1">Tagih Kepada (Partner)</label>
                <select id="inv_partner_id" name="bill_to_partner_id" class="form-select form-select-sm" required>
                    @foreach($partners as $p)
                        <option value="{{ $p->id }}">{{ $p->name }} ({{ $p->partner_type }})</option>
                    @endforeach
                </select>
            </div>
            <div class="col-md-4">
                <button type="submit" class="btn btn-primary btn-sm w-100 fw-semibold">
                    <i class="bi bi-file-earmark-plus me-1" aria-hidden="true"></i>Generate Proforma Otomatis
                </button>
            </div>
        </form>
    </div>
</div>
@endcan

<div class="card border-0 shadow-sm">
    <div class="card-body p-0">
        <div class="table-responsive pbm-table-wrapper" tabindex="0" role="region" aria-label="Daftar proforma dan invoice">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Proforma / Invoice</th>
                        <th scope="col">Kapal &amp; Partner</th>
                        <th scope="col" class="text-end">Subtotal</th>
                        <th scope="col" class="text-end">Grand Total (+PPN)</th>
                        <th scope="col" class="text-end">Net Receivable (-PPh23)</th>
                        <th scope="col" class="text-end">Terbayar</th>
                        <th scope="col">Status</th>
                        <th scope="col" class="text-end">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($invoices as $inv)
                        @php
                            $stMap = [
                                'draft_proforma' => 'secondary',
                                'waiting_approval' => 'warning',
                                'issued' => 'primary',
                                'partial_paid' => 'info',
                                'paid' => 'success',
                                'overdue' => 'danger',
                                'void' => 'dark',
                            ];
                        @endphp
                        <tr>
                            <td>
                                <div class="fw-semibold">{{ $inv->invoice_number ?: $inv->proforma_number }}</div>
                                <small class="text-body-secondary">{{ $inv->proforma_number }}</small>
                            </td>
                            <td class="small">
                                <div class="fw-medium">{{ $inv->billToPartner?->name }}</div>
                                <div class="text-body-secondary">{{ $inv->voyage?->vessel?->vessel_name }} ({{ $inv->voyage?->voyage_number }})</div>
                            </td>
                            <td class="text-end">Rp {{ number_format((float) $inv->subtotal_amount, 0, ',', '.') }}</td>
                            <td class="text-end fw-semibold">Rp {{ number_format((float) $inv->grand_total, 0, ',', '.') }}</td>
                            <td class="text-end text-primary fw-semibold">Rp {{ number_format((float) $inv->net_receivable, 0, ',', '.') }}</td>
                            <td class="text-end">Rp {{ number_format((float) $inv->paid_amount, 0, ',', '.') }}</td>
                            <td><span class="badge text-bg-{{ $stMap[$inv->status] ?? 'secondary' }}">{{ strtoupper($inv->status) }}</span></td>
                            <td class="text-end">
                                <a href="{{ route('invoices.show', $inv) }}" class="btn btn-sm btn-outline-primary">Detail / Cetak</a>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="8" class="text-center text-body-secondary py-4">Belum ada proforma atau invoice.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
    @if($invoices->hasPages())
        <div class="card-footer bg-transparent">{{ $invoices->links() }}</div>
    @endif
</div>
@endsection
