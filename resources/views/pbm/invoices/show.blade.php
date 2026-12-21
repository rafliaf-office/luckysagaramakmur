@extends('pbm.layouts.app')

@section('title', ($invoice->invoice_number ?: $invoice->proforma_number) . ' — PBM LSM')
@section('page_title', 'Detail Tagihan: ' . ($invoice->invoice_number ?: $invoice->proforma_number))

@section('content')
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 d-print-none">
    <a href="{{ route('invoices.index') }}" class="btn btn-outline-secondary btn-sm">Kembali ke Daftar Invoice</a>
    <div class="d-flex gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" onclick="window.print()">
            <i class="bi bi-printer me-1" aria-hidden="true"></i>Cetak Invoice / Proforma
        </button>
    </div>
</div>

<div class="card border-0 shadow-sm mb-4">
    <div class="card-body p-4">
        <div class="d-flex flex-wrap justify-content-between align-items-start border-bottom pb-3 mb-4 gap-3">
            <div class="d-flex align-items-center gap-3">
                @include('pbm.partials.brand-logo', ['size' => 'lg'])
                <div>
                    <h2 class="h4 fw-bold mb-1">PT. PBM LSM Stevedoring</h2>
                    <div class="small text-body-secondary">Perusahaan Bongkar Muat Kepelabuhanan</div>
                </div>
            </div>
            <div class="text-md-end">
                <div class="badge text-bg-primary mb-1">{{ strtoupper($invoice->status) }}</div>
                <div class="fw-bold fs-5">{{ $invoice->invoice_number ?: $invoice->proforma_number }}</div>
                <div class="small text-body-secondary">Proforma: {{ $invoice->proforma_number }}</div>
                @if($invoice->tax_invoice_number)
                    <div class="small text-body-secondary">Faktur Pajak: {{ $invoice->tax_invoice_number }}</div>
                @endif
            </div>
        </div>

        <div class="row g-3 mb-4 small">
            <div class="col-md-6">
                <div class="text-body-secondary">Ditagihkan Kepada:</div>
                <div class="fw-bold fs-6">{{ $invoice->billToPartner?->name }}</div>
                <div>NPWP: {{ $invoice->billToPartner?->npwp ?: '-' }}</div>
                <div>{{ $invoice->billToPartner?->address ?: '-' }}</div>
            </div>
            <div class="col-md-6 text-md-end">
                <div>Kapal: <strong>{{ $invoice->voyage?->vessel?->vessel_name }}</strong> ({{ $invoice->voyage?->voyage_number }})</div>
                <div>Tanggal Terbit: <strong>{{ $invoice->issue_date?->format('d/m/Y') ?: '-' }}</strong></div>
                <div>Jatuh Tempo: <strong>{{ $invoice->due_date?->format('d/m/Y') ?: '-' }}</strong></div>
            </div>
        </div>

        <div class="table-responsive mb-4">
            <table class="table table-bordered align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">#</th>
                        <th scope="col">Deskripsi Jasa / Item</th>
                        <th scope="col" class="text-end">Qty</th>
                        <th scope="col">Satuan</th>
                        <th scope="col" class="text-end">Harga Satuan</th>
                        <th scope="col" class="text-end">Total</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($invoice->items as $idx => $item)
                        <tr>
                            <td>{{ $idx + 1 }}</td>
                            <td>
                                {{ $item->description }}
                                @if($item->is_taxable_ppn)
                                    <span class="badge text-bg-light border text-dark ms-1">PPN</span>
                                @endif
                            </td>
                            <td class="text-end">{{ number_format((float) $item->qty, 2, ',', '.') }}</td>
                            <td class="text-uppercase">{{ $item->billing_unit }}</td>
                            <td class="text-end">Rp {{ number_format((float) $item->unit_price, 0, ',', '.') }}</td>
                            <td class="text-end fw-semibold">Rp {{ number_format((float) $item->line_total, 0, ',', '.') }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>

        <div class="row justify-content-end">
            <div class="col-md-5">
                <table class="table table-sm mb-0">
                    <tr>
                        <td>Subtotal</td>
                        <td class="text-end">Rp {{ number_format((float) $invoice->subtotal_amount, 0, ',', '.') }}</td>
                    </tr>
                    <tr>
                        <td>Diskon</td>
                        <td class="text-end">Rp {{ number_format((float) $invoice->discount_amount, 0, ',', '.') }}</td>
                    </tr>
                    <tr>
                        <td>PPN ({{ number_format((float) $invoice->ppn_rate, 0) }}%)</td>
                        <td class="text-end">Rp {{ number_format((float) $invoice->ppn_amount, 0, ',', '.') }}</td>
                    </tr>
                    <tr class="fw-bold">
                        <td>Grand Total</td>
                        <td class="text-end">Rp {{ number_format((float) $invoice->grand_total, 0, ',', '.') }}</td>
                    </tr>
                    <tr class="text-danger">
                        <td>Potongan PPh 23</td>
                        <td class="text-end">- Rp {{ number_format((float) $invoice->pph23_amount, 0, ',', '.') }}</td>
                    </tr>
                    <tr class="table-primary fw-bold">
                        <td>Net Receivable (Tagihan Bersih)</td>
                        <td class="text-end">Rp {{ number_format((float) $invoice->net_receivable, 0, ',', '.') }}</td>
                    </tr>
                    <tr>
                        <td>Sudah Dibayar</td>
                        <td class="text-end text-success fw-semibold">Rp {{ number_format((float) $invoice->paid_amount, 0, ',', '.') }}</td>
                    </tr>
                </table>
            </div>
        </div>
    </div>
</div>

@can('update', $invoice)
<div class="row g-4 d-print-none">
    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Tambah Item Manual &amp; Terbitkan Invoice</h3>
            </div>
            <div class="card-body">
                <form action="{{ route('invoices.items.store', $invoice) }}" method="POST" class="row g-2 mb-4 pb-3 border-bottom">
                    @csrf
                    <div class="col-12">
                        <input type="text" name="description" class="form-control form-control-sm" placeholder="Deskripsi item tagihan..." required>
                    </div>
                    <div class="col-4">
                        <input type="number" step="0.01" name="qty" value="1" class="form-control form-control-sm" placeholder="Qty" required>
                    </div>
                    <div class="col-4">
                        <input type="text" name="billing_unit" value="unit" class="form-control form-control-sm" placeholder="Satuan" required>
                    </div>
                    <div class="col-4">
                        <input type="number" step="0.01" name="unit_price" class="form-control form-control-sm" placeholder="Harga (Rp)" required>
                    </div>
                    <div class="col-12">
                        <button type="submit" class="btn btn-outline-primary btn-sm">Tambah Item</button>
                    </div>
                </form>

                @if($invoice->status === 'draft_proforma' || $invoice->status === 'waiting_approval')
                    <form action="{{ route('invoices.issue', $invoice) }}" method="POST" class="row g-2">
                        @csrf
                        <div class="col-sm-6">
                            <input type="text" name="tax_invoice_number" class="form-control form-control-sm" placeholder="Nomor Faktur Pajak (opsional)">
                        </div>
                        <div class="col-sm-6">
                            <button type="submit" class="btn btn-success btn-sm w-100 fw-semibold">Terbitkan Invoice Resmi</button>
                        </div>
                    </form>
                @endif
            </div>
        </div>
    </div>

    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Catat Pembayaran Invoice</h3>
            </div>
            <div class="card-body">
                <form action="{{ route('invoices.payments.store', $invoice) }}" method="POST" class="row g-2 mb-3">
                    @csrf
                    <div class="col-sm-6">
                        <input type="date" name="payment_date" value="{{ now('Asia/Jakarta')->format('Y-m-d') }}" class="form-control form-control-sm" required>
                    </div>
                    <div class="col-sm-6">
                        <input type="number" step="0.01" name="amount_paid" class="form-control form-control-sm" placeholder="Jumlah Bayar (Rp)" required>
                    </div>
                    <div class="col-sm-6">
                        <input type="text" name="payment_method" value="Transfer Bank" class="form-control form-control-sm" required>
                    </div>
                    <div class="col-sm-6">
                        <input type="text" name="pph23_withholding_slip" class="form-control form-control-sm" placeholder="No. Bukti Potong PPh 23">
                    </div>
                    <div class="col-12">
                        <button type="submit" class="btn btn-primary btn-sm">Simpan Pembayaran</button>
                    </div>
                </form>

                <ul class="list-group list-group-flush small">
                    @forelse($invoice->payments as $pay)
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <div>
                                <strong>Rp {{ number_format((float) $pay->amount_paid, 0, ',', '.') }}</strong>
                                <span class="text-body-secondary">({{ $pay->payment_method }})</span>
                            </div>
                            <span class="text-body-secondary">{{ $pay->payment_date?->format('d/m/Y') }}</span>
                        </li>
                    @empty
                        <li class="list-group-item px-0 text-body-secondary">Belum ada pembayaran tercatat.</li>
                    @endforelse
                </ul>
            </div>
        </div>
    </div>
</div>
@endcan
@endsection
