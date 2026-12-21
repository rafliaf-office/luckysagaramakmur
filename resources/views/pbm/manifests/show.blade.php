@extends('pbm.layouts.app')

@section('title', $manifest->commodity_name . ' — PBM LSM')
@section('page_title', 'Operasional Muatan: ' . $manifest->commodity_name)

@section('content')
@php
    $isBulk = $profile?->isBulk() ?? false;
    $useSecondary = (bool) ($profile?->use_secondary_unit ?? false);
    $requireWeighbridge = (bool) ($profile?->require_weighbridge ?? false);
    $primaryUnit = $manifest->unit_type ?: ($profile?->default_primary_unit ?? 'UNIT');
    $secondaryUnit = $manifest->secondary_unit_type ?: ($profile?->default_secondary_unit ?? '');
    $doTransporters = $manifest->deliveryOrders->mapWithKeys(fn ($do) => [$do->id => $do->transporter_id]);
    $firstDoId = $manifest->deliveryOrders->first()?->id;
    $firstTransporterId = $manifest->deliveryOrders->first()?->transporter_id ?? $transporters->first()?->id;
@endphp

<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <div class="small text-body-secondary">
        Kapal: <strong>{{ $manifest->voyage?->vessel?->vessel_name }}</strong> ({{ $manifest->voyage?->voyage_number }}) &middot;
        Consignee: <strong>{{ $manifest->consignee?->name }}</strong> &middot;
        Profil: <span class="badge {{ $isBulk ? 'text-bg-warning' : 'text-bg-info' }}">{{ $profile?->code }}</span>
    </div>
    <div class="d-flex gap-2">
        <button type="button" class="btn btn-success btn-sm" data-bs-toggle="modal" data-bs-target="#waRecapModal" id="openWaRecapBtn">
            <i class="bi bi-whatsapp me-1" aria-hidden="true"></i>Rekap WA
        </button>
        <a href="{{ route('voyages.show', $manifest->voyage_id) }}" class="btn btn-outline-secondary btn-sm">Kembali ke Kapal</a>
    </div>
</div>

{{-- Shrinkage Alert for Bulk --}}
@if($isBulk && $shrinkage['is_alert'])
    <div class="alert alert-danger d-flex align-items-center gap-2 shadow-sm" role="alert">
        <i class="bi bi-exclamation-octagon-fill fs-4 flex-shrink-0" aria-hidden="true"></i>
        <div>
            <strong>Shrinkage Alert (&gt; 0,5%):</strong>
            Realisasi curah <strong>{{ number_format($shrinkage['realized_mt'], 3, ',', '.') }} MT</strong> vs Target B/L <strong>{{ number_format($shrinkage['target_mt'], 3, ',', '.') }} MT</strong>.
            Susut tercatat <strong>{{ number_format($shrinkage['diff_mt'], 3, ',', '.') }} MT ({{ number_format($shrinkage['shrinkage_pct'], 2, ',', '.') }}%)</strong>.
        </div>
    </div>
@endif

{{-- Summary Cards --}}
<div class="row g-3 mb-4">
    <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="text-body-secondary small mb-1">Target Manifest</div>
                <div class="fs-3 fw-bold">{{ number_format((float) $manifest->manifest_qty, 0, ',', '.') }} {{ $primaryUnit }}</div>
                @if($useSecondary && $manifest->manifest_secondary_qty)
                    <div class="small text-body-secondary">{{ number_format((float) $manifest->manifest_secondary_qty, 0, ',', '.') }} {{ $secondaryUnit }}</div>
                @elseif($manifest->manifest_weight_mt > 0)
                    <div class="small text-body-secondary">{{ number_format((float) $manifest->manifest_weight_mt, 3, ',', '.') }} MT</div>
                @endif
            </div>
        </div>
    </div>

    <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="text-body-secondary small mb-1">Total Delivered</div>
                <div class="fs-3 fw-bold text-primary">{{ number_format($deliveredPrimary, 0, ',', '.') }} {{ $primaryUnit }}</div>
                @if($useSecondary)
                    <div class="small text-body-secondary">{{ number_format($deliveredSecondary, 0, ',', '.') }} {{ $secondaryUnit }}</div>
                @elseif($isBulk)
                    <div class="small text-body-secondary">Tally Dermaga: {{ number_format($shrinkage['tally_mt'], 3, ',', '.') }} MT</div>
                @endif
            </div>
        </div>
    </div>

    <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="text-body-secondary small mb-1">Balance (Sisa)</div>
                <div class="fs-3 fw-bold {{ $balancePrimary > 0 ? 'text-warning' : 'text-success' }}">
                    {{ number_format($balancePrimary, 0, ',', '.') }} {{ $primaryUnit }}
                </div>
                @if($isBulk)
                    <div class="small {{ $shrinkage['is_alert'] ? 'text-danger fw-semibold' : 'text-body-secondary' }}">
                        Selisih Susut: {{ number_format($shrinkage['shrinkage_pct'], 2, ',', '.') }}%
                    </div>
                @else
                    <div class="small text-body-secondary">{{ $profile?->ref_label }}: {{ $manifest->reference_numbers ?: $manifest->bl_number }}</div>
                @endif
            </div>
        </div>
    </div>
</div>

{{-- Form Input Delivery Dinamis + Jalur Curah --}}
<div class="row g-4 mb-4">
    <div class="col-lg-7">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h2 class="h6 fw-semibold mb-0">
                    @if($isBulk)
                        <i class="bi bi-speedometer me-1" aria-hidden="true"></i>Input Ritase Timbangan Curah (Bruto - Tara = Netto)
                    @else
                        <i class="bi bi-truck me-1" aria-hidden="true"></i>Input Cepat Ritase Pengiriman ({{ $profile?->name }})
                    @endif
                </h2>
            </div>
            <div class="card-body"
                 x-data="{
                     doMap: {{ Js::from($doTransporters) }},
                     selectedDo: '{{ $firstDoId }}',
                     transporterId: '{{ $firstTransporterId }}',
                     grossKg: 0,
                     tareKg: 0,
                     qtyDelivered: 0,
                     get netKg() { return Math.max(0, Number(this.grossKg || 0) - Number(this.tareKg || 0)); },
                     syncVendor() {
                         if (this.doMap[this.selectedDo]) {
                             this.transporterId = String(this.doMap[this.selectedDo]);
                         }
                     },
                     syncNetToMt() {
                         @if($isBulk)
                             this.qtyDelivered = (this.netKg / 1000).toFixed(3);
                         @endif
                     }
                 }">
                @if($manifest->deliveryOrders->isEmpty())
                    <div class="alert alert-warning small mb-0">
                        Belum ada Delivery Order (DO) untuk manifest ini. Buat DO terlebih dahulu di panel sebelah kanan.
                    </div>
                @elseif(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops', 'tally']))
                    <form action="{{ route('manifests.deliveries.store', $manifest) }}" method="POST" class="row g-3">
                        @csrf
                        <div class="col-md-6">
                            <label for="delivery_order_id" class="form-label small fw-medium">Delivery Order (DO)</label>
                            <select id="delivery_order_id" name="delivery_order_id" x-model="selectedDo" @change="syncVendor()" class="form-select form-select-sm" required>
                                @foreach($manifest->deliveryOrders as $do)
                                    <option value="{{ $do->id }}">{{ $do->do_number }} ({{ $do->transporter?->name }})</option>
                                @endforeach
                            </select>
                        </div>

                        <div class="col-md-6">
                            <label for="transporter_id" class="form-label small fw-medium">Vendor Truk (Default DO)</label>
                            <select id="transporter_id" name="transporter_id" x-model="transporterId" class="form-select form-select-sm" required>
                                @foreach($transporters as $tr)
                                    <option value="{{ $tr->id }}">{{ $tr->name }}</option>
                                @endforeach
                            </select>
                        </div>

                        <div class="col-md-4">
                            <label for="work_date" class="form-label small fw-medium">Tanggal Kerja</label>
                            <input id="work_date" type="date" name="work_date" value="{{ now('Asia/Jakarta')->format('Y-m-d') }}" class="form-control form-control-sm" required>
                        </div>

                        <div class="col-md-4">
                            <label class="form-label small fw-medium d-block">Shift</label>
                            <div class="btn-group btn-group-sm w-100" role="group" aria-label="Pilih shift kerja">
                                @foreach(['1', '2', '3'] as $sh)
                                    <input type="radio" class="btn-check" name="shift_number" id="shift-{{ $sh }}" value="{{ $sh }}" @checked($sh === '1')>
                                    <label class="btn btn-outline-primary" for="shift-{{ $sh }}">Shift {{ $sh }}</label>
                                @endforeach
                            </div>
                        </div>

                        <div class="col-md-4">
                            <label for="truck_plate" class="form-label small fw-medium">Nopol Truk</label>
                            <select id="truck_plate" name="truck_plate" class="form-select form-select-sm js-tom-select" data-create="true" data-placeholder="Ketik / pilih nopol..." required>
                                <option value="">Pilih atau ketik nopol...</option>
                                @foreach($truckPlates as $plate)
                                    <option value="{{ $plate }}">{{ $plate }}</option>
                                @endforeach
                            </select>
                        </div>

                        <div class="col-md-6">
                            <label for="driver_name" class="form-label small fw-medium">Nama Sopir</label>
                            <input id="driver_name" type="text" name="driver_name" class="form-control form-control-sm" placeholder="Opsional">
                        </div>

                        <div class="col-md-6">
                            <label for="driver_phone" class="form-label small fw-medium">No. HP Sopir</label>
                            <input id="driver_phone" type="text" name="driver_phone" class="form-control form-control-sm" placeholder="0812...">
                        </div>

                        @if($isBulk || $requireWeighbridge)
                            <div class="col-md-4">
                                <label for="gross_weight_kg" class="form-label small fw-medium">Timbang Bruto (Kg)</label>
                                <input id="gross_weight_kg" type="number" step="0.01" name="gross_weight_kg" x-model="grossKg" @input="syncNetToMt()" class="form-control form-control-sm" required>
                            </div>
                            <div class="col-md-4">
                                <label for="tare_weight_kg" class="form-label small fw-medium">Timbang Tara (Kg)</label>
                                <input id="tare_weight_kg" type="number" step="0.01" name="tare_weight_kg" x-model="tareKg" @input="syncNetToMt()" class="form-control form-control-sm" required>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label small fw-medium">Netto Otomatis</label>
                                <div class="form-control form-control-sm bg-body-secondary fw-bold" x-text="netKg.toLocaleString('id-ID') + ' Kg (' + (netKg / 1000).toFixed(3) + ' MT)'"></div>
                            </div>
                        @endif

                        <div class="col-md-6">
                            <label for="qty_delivered" class="form-label small fw-medium">Qty Utama ({{ $primaryUnit }})</label>
                            <div class="input-group input-group-sm">
                                <input id="qty_delivered" type="number" step="0.001" min="0.01" name="qty_delivered" x-model="qtyDelivered" class="form-control" required>
                                <span class="input-group-text fw-semibold">{{ $primaryUnit }}</span>
                            </div>
                        </div>

                        @if($useSecondary)
                            <div class="col-md-6">
                                <label for="secondary_qty" class="form-label small fw-medium">Qty Sekunder ({{ $secondaryUnit }})</label>
                                <div class="input-group input-group-sm">
                                    <input id="secondary_qty" type="number" step="0.01" min="0" name="secondary_qty" class="form-control">
                                    <span class="input-group-text fw-semibold">{{ $secondaryUnit }}</span>
                                </div>
                            </div>
                        @endif

                        @if($manifest->specifications->isNotEmpty())
                            <div class="col-12">
                                <label class="form-label small fw-medium d-block">
                                    Multi-Pilih {{ $profile?->spec_label ?? 'Spesifikasi' }}
                                </label>
                                <div class="d-flex flex-wrap gap-2">
                                    @foreach($manifest->specifications as $spec)
                                        <input type="checkbox" class="btn-check" name="specification_ids[]" value="{{ $spec->id }}" id="spec-btn-{{ $spec->id }}" autocomplete="off">
                                        <label class="btn btn-outline-primary btn-sm" for="spec-btn-{{ $spec->id }}">
                                            {{ $spec->spec_label }}
                                        </label>
                                    @endforeach
                                </div>
                            </div>
                        @endif

                        <div class="col-12">
                            <button type="submit" class="btn btn-primary fw-semibold">
                                <i class="bi bi-save2 me-1" aria-hidden="true"></i>Simpan Ritase Pengiriman
                            </button>
                        </div>
                    </form>
                @else
                    <p class="text-body-secondary small mb-0">Role Anda hanya memiliki akses lihat pada formulir input ritase.</p>
                @endif
            </div>
        </div>
    </div>

    {{-- Right column: Bulk Tally Log OR DO/Specs Management --}}
    <div class="col-lg-5">
        @if($isBulk)
            <div class="card border-0 shadow-sm mb-4">
                <div class="card-header bg-transparent border-bottom py-3">
                    <h3 class="h6 fw-semibold mb-0">Tally Curah Per Shift &amp; Palka</h3>
                </div>
                <div class="card-body">
                    @if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops', 'tally']))
                        <form action="{{ route('manifests.bulk-tally.store', $manifest) }}" method="POST" class="row g-2 mb-3">
                            @csrf
                            <div class="col-6">
                                <input type="date" name="work_date" value="{{ now('Asia/Jakarta')->format('Y-m-d') }}" class="form-control form-control-sm" required>
                            </div>
                            <div class="col-6">
                                <select name="shift_number" class="form-select form-select-sm" required>
                                    <option value="1">Shift 1</option>
                                    <option value="2">Shift 2</option>
                                    <option value="3">Shift 3</option>
                                </select>
                            </div>
                            <div class="col-6">
                                <input type="text" name="hatch_number" class="form-control form-control-sm" placeholder="Palka (misal Palka 1)">
                            </div>
                            <div class="col-6">
                                <select name="measurement_method" class="form-select form-select-sm" required>
                                    <option value="weighbridge">Weighbridge (Timbangan)</option>
                                    <option value="draft_survey">Draft Survey</option>
                                    <option value="flow_meter">Flow Meter</option>
                                    <option value="grab_estimate">Grab Estimate</option>
                                </select>
                            </div>
                            <div class="col-6">
                                <input type="number" step="0.001" min="0.001" name="weight_mt" class="form-control form-control-sm" placeholder="Tonase (MT)" required>
                            </div>
                            <div class="col-6">
                                <input type="text" name="equipment_used" class="form-control form-control-sm" placeholder="Alat (HMC / Grab)">
                            </div>
                            <div class="col-12">
                                <button type="submit" class="btn btn-warning btn-sm w-100 fw-semibold">Catat Tally Curah</button>
                            </div>
                        </form>
                    @endif

                    <div class="table-responsive">
                        <table class="table table-sm align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>Tgl/Shift</th>
                                    <th>Palka / Metode</th>
                                    <th class="text-end">MT</th>
                                </tr>
                            </thead>
                            <tbody>
                                @forelse($manifest->bulkTallyLogs as $log)
                                    <tr>
                                        <td class="small">{{ $log->work_date?->format('d/m') }} S{{ $log->shift_number }}</td>
                                        <td class="small">{{ $log->hatch_number ?: '-' }} &middot; <code>{{ $log->measurement_method }}</code></td>
                                        <td class="text-end fw-semibold">{{ number_format((float) $log->weight_mt, 3, ',', '.') }}</td>
                                    </tr>
                                @empty
                                    <tr><td colspan="3" class="text-body-secondary small text-center">Belum ada log curah.</td></tr>
                                @endforelse
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        @endif

        <div class="card border-0 shadow-sm">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Delivery Order (DO) &amp; {{ $profile?->spec_label ?? 'Spesifikasi' }}</h3>
            </div>
            <div class="card-body">
                @can('create', App\Models\CargoManifest::class)
                    <form action="{{ route('manifests.do.store', $manifest) }}" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        @csrf
                        <div class="col-6">
                            <input type="text" name="do_number" class="form-control form-control-sm" placeholder="No. DO" required>
                        </div>
                        <div class="col-6">
                            <select name="transporter_id" class="form-select form-select-sm" required>
                                @foreach($transporters as $tr)
                                    <option value="{{ $tr->id }}">{{ $tr->name }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-6">
                            <input type="number" step="0.01" name="allocated_qty" class="form-control form-control-sm" placeholder="Alokasi ({{ $primaryUnit }})" required>
                        </div>
                        <div class="col-6">
                            <button type="submit" class="btn btn-outline-primary btn-sm w-100">Tambah DO</button>
                        </div>
                    </form>

                    <form action="{{ route('manifests.specs.store', $manifest) }}" method="POST" class="row g-2 mb-3">
                        @csrf
                        <div class="col-5">
                            <input type="text" name="spec_label" class="form-control form-control-sm" placeholder="Tambah {{ $profile?->spec_label }}" required>
                        </div>
                        <div class="col-4">
                            <input type="text" name="nomat_code" class="form-control form-control-sm" placeholder="{{ $profile?->ref_label }}">
                        </div>
                        <div class="col-3">
                            <button type="submit" class="btn btn-outline-secondary btn-sm w-100">Tambah</button>
                        </div>
                    </form>
                @endcan

                <div class="small fw-semibold mb-1">Daftar DO:</div>
                <ul class="list-group list-group-flush small mb-0">
                    @foreach($manifest->deliveryOrders as $do)
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <span><strong>{{ $do->do_number }}</strong> &middot; {{ $do->transporter?->name }}</span>
                            <span class="badge text-bg-secondary">{{ strtoupper($do->status) }}</span>
                        </li>
                    @endforeach
                </ul>
            </div>
        </div>
    </div>
</div>

{{-- Tabel Ritase Delivery --}}
<div class="card border-0 shadow-sm">
    <div class="card-header bg-transparent border-bottom py-3">
        <h3 class="h6 fw-semibold mb-0">Riwayat Ritase Pengiriman</h3>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive pbm-table-wrapper" tabindex="0" role="region" aria-label="Riwayat ritase pengiriman">
            <table class="table table-hover align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Trip / SJ</th>
                        <th scope="col">Tanggal &amp; Shift</th>
                        <th scope="col">Nopol &amp; Vendor</th>
                        <th scope="col">Muatan</th>
                        <th scope="col">Timbangan (Netto)</th>
                        <th scope="col">Spesifikasi</th>
                        <th scope="col">Status</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($manifest->deliveries->sortByDesc('id') as $d)
                        <tr>
                            <td>
                                <div class="fw-semibold">#{{ $d->trip_sequence }} &middot; {{ $d->sj_number }}</div>
                                <small class="text-body-secondary">{{ $d->deliveryOrder?->do_number }}</small>
                            </td>
                            <td class="small">
                                <div>{{ $d->work_date?->format('d/m/Y') }}</div>
                                <span class="badge text-bg-secondary">Shift {{ $d->shift_number }}</span>
                            </td>
                            <td>
                                <div class="fw-semibold">{{ $d->truck_plate }}</div>
                                <small class="text-body-secondary">{{ $d->transporter?->name }}</small>
                            </td>
                            <td class="fw-semibold">
                                {{ number_format((float) $d->qty_delivered, 2, ',', '.') }} {{ $primaryUnit }}
                                @if($useSecondary && $d->secondary_qty !== null)
                                    <div class="small text-body-secondary fw-normal">{{ number_format((float) $d->secondary_qty, 0, ',', '.') }} {{ $secondaryUnit }}</div>
                                @endif
                            </td>
                            <td class="small">
                                @if($d->gross_weight_kg > 0)
                                    <div>{{ number_format((float) $d->net_weight_kg, 0, ',', '.') }} Kg</div>
                                    <div class="text-body-secondary">B: {{ number_format((float) $d->gross_weight_kg, 0, ',', '.') }} / T: {{ number_format((float) $d->tare_weight_kg, 0, ',', '.') }}</div>
                                @else
                                    -
                                @endif
                            </td>
                            <td>
                                @foreach($d->specifications as $sp)
                                    <span class="badge text-bg-light border text-dark">{{ $sp->spec_label }}</span>
                                @endforeach
                            </td>
                            <td><span class="badge text-bg-info">{{ strtoupper($d->status) }}</span></td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Belum ada ritase truk tercatat.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>

{{-- Modal Rekap WhatsApp --}}
<div class="modal fade" id="waRecapModal" tabindex="-1" aria-labelledby="waRecapModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="waRecapModalLabel">
                    <i class="bi bi-whatsapp text-success me-2" aria-hidden="true"></i>Generator Rekap WhatsApp
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
            </div>
            <div class="modal-body">
                <div class="row g-2 mb-3">
                    <div class="col-sm-6">
                        <label for="waFilterDate" class="form-label small mb-1">Filter Tanggal</label>
                        <select id="waFilterDate" class="form-select form-select-sm">
                            <option value="">Semua Tanggal</option>
                            @foreach($workDates as $wd)
                                <option value="{{ $wd }}">{{ \Carbon\Carbon::parse($wd)->format('d/m/Y') }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div class="col-sm-6">
                        <label for="waFilterShift" class="form-label small mb-1">Filter Shift</label>
                        <select id="waFilterShift" class="form-select form-select-sm">
                            <option value="">Semua Shift</option>
                            <option value="1">Shift 1 (SATU)</option>
                            <option value="2">Shift 2 (DUA)</option>
                            <option value="3">Shift 3 (TIGA)</option>
                        </select>
                    </div>
                </div>

                <label for="waRecapTextarea" class="form-label small fw-semibold">Preview Teks WhatsApp</label>
                <textarea id="waRecapTextarea" class="form-control font-monospace small" rows="14" readonly></textarea>
                <div id="waCopyFeedback" class="small text-success mt-2 d-none" role="status">
                    <i class="bi bi-check2-all me-1" aria-hidden="true"></i>Teks rekap WhatsApp disalin ke clipboard!
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>
                <button type="button" class="btn btn-success" id="copyWaRecapBtn">
                    <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Salin ke Clipboard
                </button>
            </div>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script>
document.addEventListener('DOMContentLoaded', () => {
    const modalEl = document.getElementById('waRecapModal');
    const dateEl = document.getElementById('waFilterDate');
    const shiftEl = document.getElementById('waFilterShift');
    const textareaEl = document.getElementById('waRecapTextarea');
    const copyBtn = document.getElementById('copyWaRecapBtn');
    const feedbackEl = document.getElementById('waCopyFeedback');
    const baseUrl = @json(route('manifests.wa-recap', $manifest));

    async function loadWaRecap() {
        const params = new URLSearchParams();
        if (dateEl.value) params.set('date', dateEl.value);
        if (shiftEl.value) params.set('shift', shiftEl.value);
        textareaEl.value = 'Memuat rekap WhatsApp...';
        feedbackEl.classList.add('d-none');

        const res = await fetch(`${baseUrl}?${params.toString()}`, {
            headers: { 'Accept': 'application/json' }
        });
        const data = await res.json();
        textareaEl.value = data.text || '';
    }

    modalEl?.addEventListener('show.bs.modal', loadWaRecap);
    dateEl?.addEventListener('change', loadWaRecap);
    shiftEl?.addEventListener('change', loadWaRecap);

    copyBtn?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(textareaEl.value);
        } catch {
            textareaEl.select();
            document.execCommand('copy');
        }
        feedbackEl.classList.remove('d-none');
    });
});
</script>
@endpush
