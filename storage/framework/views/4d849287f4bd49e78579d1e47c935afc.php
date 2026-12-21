<?php $__env->startSection('title', $manifest->commodity_name . ' — PBM LSM'); ?>
<?php $__env->startSection('page_title', 'Operasional Muatan: ' . $manifest->commodity_name); ?>

<?php $__env->startSection('content'); ?>
<?php
    $isBulk = $profile?->isBulk() ?? false;
    $useSecondary = (bool) ($profile?->use_secondary_unit ?? false);
    $requireWeighbridge = (bool) ($profile?->require_weighbridge ?? false);
    $primaryUnit = $manifest->unit_type ?: ($profile?->default_primary_unit ?? 'UNIT');
    $secondaryUnit = $manifest->secondary_unit_type ?: ($profile?->default_secondary_unit ?? '');
    $doTransporters = $manifest->deliveryOrders->mapWithKeys(fn ($do) => [$do->id => $do->transporter_id]);
    $firstDoId = $manifest->deliveryOrders->first()?->id;
    $firstTransporterId = $manifest->deliveryOrders->first()?->transporter_id ?? $transporters->first()?->id;
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <div class="small text-body-secondary">
        Kapal: <strong><?php echo e($manifest->voyage?->vessel?->vessel_name); ?></strong> (<?php echo e($manifest->voyage?->voyage_number); ?>) &middot;
        Consignee: <strong><?php echo e($manifest->consignee?->name); ?></strong> &middot;
        Profil: <span class="badge <?php echo e($isBulk ? 'text-bg-warning' : 'text-bg-info'); ?>"><?php echo e($profile?->code); ?></span>
    </div>
    <div class="d-flex gap-2">
        <button type="button" class="btn btn-success btn-sm" data-bs-toggle="modal" data-bs-target="#waRecapModal" id="openWaRecapBtn">
            <i class="bi bi-whatsapp me-1" aria-hidden="true"></i>Rekap WA
        </button>
        <a href="<?php echo e(route('voyages.show', $manifest->voyage_id)); ?>" class="btn btn-outline-secondary btn-sm">Kembali ke Kapal</a>
    </div>
</div>


<?php if($isBulk && $shrinkage['is_alert']): ?>
    <div class="alert alert-danger d-flex align-items-center gap-2 shadow-sm" role="alert">
        <i class="bi bi-exclamation-octagon-fill fs-4 flex-shrink-0" aria-hidden="true"></i>
        <div>
            <strong>Shrinkage Alert (&gt; 0,5%):</strong>
            Realisasi curah <strong><?php echo e(number_format($shrinkage['realized_mt'], 3, ',', '.')); ?> MT</strong> vs Target B/L <strong><?php echo e(number_format($shrinkage['target_mt'], 3, ',', '.')); ?> MT</strong>.
            Susut tercatat <strong><?php echo e(number_format($shrinkage['diff_mt'], 3, ',', '.')); ?> MT (<?php echo e(number_format($shrinkage['shrinkage_pct'], 2, ',', '.')); ?>%)</strong>.
        </div>
    </div>
<?php endif; ?>


<div class="row g-3 mb-4">
    <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="text-body-secondary small mb-1">Target Manifest</div>
                <div class="fs-3 fw-bold"><?php echo e(number_format((float) $manifest->manifest_qty, 0, ',', '.')); ?> <?php echo e($primaryUnit); ?></div>
                <?php if($useSecondary && $manifest->manifest_secondary_qty): ?>
                    <div class="small text-body-secondary"><?php echo e(number_format((float) $manifest->manifest_secondary_qty, 0, ',', '.')); ?> <?php echo e($secondaryUnit); ?></div>
                <?php elseif($manifest->manifest_weight_mt > 0): ?>
                    <div class="small text-body-secondary"><?php echo e(number_format((float) $manifest->manifest_weight_mt, 3, ',', '.')); ?> MT</div>
                <?php endif; ?>
            </div>
        </div>
    </div>

    <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="text-body-secondary small mb-1">Total Delivered</div>
                <div class="fs-3 fw-bold text-primary"><?php echo e(number_format($deliveredPrimary, 0, ',', '.')); ?> <?php echo e($primaryUnit); ?></div>
                <?php if($useSecondary): ?>
                    <div class="small text-body-secondary"><?php echo e(number_format($deliveredSecondary, 0, ',', '.')); ?> <?php echo e($secondaryUnit); ?></div>
                <?php elseif($isBulk): ?>
                    <div class="small text-body-secondary">Tally Dermaga: <?php echo e(number_format($shrinkage['tally_mt'], 3, ',', '.')); ?> MT</div>
                <?php endif; ?>
            </div>
        </div>
    </div>

    <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
                <div class="text-body-secondary small mb-1">Balance (Sisa)</div>
                <div class="fs-3 fw-bold <?php echo e($balancePrimary > 0 ? 'text-warning' : 'text-success'); ?>">
                    <?php echo e(number_format($balancePrimary, 0, ',', '.')); ?> <?php echo e($primaryUnit); ?>

                </div>
                <?php if($isBulk): ?>
                    <div class="small <?php echo e($shrinkage['is_alert'] ? 'text-danger fw-semibold' : 'text-body-secondary'); ?>">
                        Selisih Susut: <?php echo e(number_format($shrinkage['shrinkage_pct'], 2, ',', '.')); ?>%
                    </div>
                <?php else: ?>
                    <div class="small text-body-secondary"><?php echo e($profile?->ref_label); ?>: <?php echo e($manifest->reference_numbers ?: $manifest->bl_number); ?></div>
                <?php endif; ?>
            </div>
        </div>
    </div>
</div>


<div class="row g-4 mb-4">
    <div class="col-lg-7">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h2 class="h6 fw-semibold mb-0">
                    <?php if($isBulk): ?>
                        <i class="bi bi-speedometer me-1" aria-hidden="true"></i>Input Ritase Timbangan Curah (Bruto - Tara = Netto)
                    <?php else: ?>
                        <i class="bi bi-truck me-1" aria-hidden="true"></i>Input Cepat Ritase Pengiriman (<?php echo e($profile?->name); ?>)
                    <?php endif; ?>
                </h2>
            </div>
            <div class="card-body"
                 x-data="{
                     doMap: <?php echo e(Js::from($doTransporters)); ?>,
                     selectedDo: '<?php echo e($firstDoId); ?>',
                     transporterId: '<?php echo e($firstTransporterId); ?>',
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
                         <?php if($isBulk): ?>
                             this.qtyDelivered = (this.netKg / 1000).toFixed(3);
                         <?php endif; ?>
                     }
                 }">
                <?php if($manifest->deliveryOrders->isEmpty()): ?>
                    <div class="alert alert-warning small mb-0">
                        Belum ada Delivery Order (DO) untuk manifest ini. Buat DO terlebih dahulu di panel sebelah kanan.
                    </div>
                <?php elseif(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops', 'tally'])): ?>
                    <form action="<?php echo e(route('manifests.deliveries.store', $manifest)); ?>" method="POST" class="row g-3">
                        <?php echo csrf_field(); ?>
                        <div class="col-md-6">
                            <label for="delivery_order_id" class="form-label small fw-medium">Delivery Order (DO)</label>
                            <select id="delivery_order_id" name="delivery_order_id" x-model="selectedDo" @change="syncVendor()" class="form-select form-select-sm" required>
                                <?php $__currentLoopData = $manifest->deliveryOrders; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $do): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <option value="<?php echo e($do->id); ?>"><?php echo e($do->do_number); ?> (<?php echo e($do->transporter?->name); ?>)</option>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </select>
                        </div>

                        <div class="col-md-6">
                            <label for="transporter_id" class="form-label small fw-medium">Vendor Truk (Default DO)</label>
                            <select id="transporter_id" name="transporter_id" x-model="transporterId" class="form-select form-select-sm" required>
                                <?php $__currentLoopData = $transporters; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $tr): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <option value="<?php echo e($tr->id); ?>"><?php echo e($tr->name); ?></option>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </select>
                        </div>

                        <div class="col-md-4">
                            <label for="work_date" class="form-label small fw-medium">Tanggal Kerja</label>
                            <input id="work_date" type="date" name="work_date" value="<?php echo e(now('Asia/Jakarta')->format('Y-m-d')); ?>" class="form-control form-control-sm" required>
                        </div>

                        <div class="col-md-4">
                            <label class="form-label small fw-medium d-block">Shift</label>
                            <div class="btn-group btn-group-sm w-100" role="group" aria-label="Pilih shift kerja">
                                <?php $__currentLoopData = ['1', '2', '3']; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $sh): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <input type="radio" class="btn-check" name="shift_number" id="shift-<?php echo e($sh); ?>" value="<?php echo e($sh); ?>" <?php if($sh === '1'): echo 'checked'; endif; ?>>
                                    <label class="btn btn-outline-primary" for="shift-<?php echo e($sh); ?>">Shift <?php echo e($sh); ?></label>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </div>
                        </div>

                        <div class="col-md-4">
                            <label for="truck_plate" class="form-label small fw-medium">Nopol Truk</label>
                            <select id="truck_plate" name="truck_plate" class="form-select form-select-sm js-tom-select" data-create="true" data-placeholder="Ketik / pilih nopol..." required>
                                <option value="">Pilih atau ketik nopol...</option>
                                <?php $__currentLoopData = $truckPlates; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $plate): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <option value="<?php echo e($plate); ?>"><?php echo e($plate); ?></option>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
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

                        <?php if($isBulk || $requireWeighbridge): ?>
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
                        <?php endif; ?>

                        <div class="col-md-6">
                            <label for="qty_delivered" class="form-label small fw-medium">Qty Utama (<?php echo e($primaryUnit); ?>)</label>
                            <div class="input-group input-group-sm">
                                <input id="qty_delivered" type="number" step="0.001" min="0.01" name="qty_delivered" x-model="qtyDelivered" class="form-control" required>
                                <span class="input-group-text fw-semibold"><?php echo e($primaryUnit); ?></span>
                            </div>
                        </div>

                        <?php if($useSecondary): ?>
                            <div class="col-md-6">
                                <label for="secondary_qty" class="form-label small fw-medium">Qty Sekunder (<?php echo e($secondaryUnit); ?>)</label>
                                <div class="input-group input-group-sm">
                                    <input id="secondary_qty" type="number" step="0.01" min="0" name="secondary_qty" class="form-control">
                                    <span class="input-group-text fw-semibold"><?php echo e($secondaryUnit); ?></span>
                                </div>
                            </div>
                        <?php endif; ?>

                        <?php if($manifest->specifications->isNotEmpty()): ?>
                            <div class="col-12">
                                <label class="form-label small fw-medium d-block">
                                    Multi-Pilih <?php echo e($profile?->spec_label ?? 'Spesifikasi'); ?>

                                </label>
                                <div class="d-flex flex-wrap gap-2">
                                    <?php $__currentLoopData = $manifest->specifications; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $spec): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                        <input type="checkbox" class="btn-check" name="specification_ids[]" value="<?php echo e($spec->id); ?>" id="spec-btn-<?php echo e($spec->id); ?>" autocomplete="off">
                                        <label class="btn btn-outline-primary btn-sm" for="spec-btn-<?php echo e($spec->id); ?>">
                                            <?php echo e($spec->spec_label); ?>

                                        </label>
                                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                                </div>
                            </div>
                        <?php endif; ?>

                        <div class="col-12">
                            <button type="submit" class="btn btn-primary fw-semibold">
                                <i class="bi bi-save2 me-1" aria-hidden="true"></i>Simpan Ritase Pengiriman
                            </button>
                        </div>
                    </form>
                <?php else: ?>
                    <p class="text-body-secondary small mb-0">Role Anda hanya memiliki akses lihat pada formulir input ritase.</p>
                <?php endif; ?>
            </div>
        </div>
    </div>

    
    <div class="col-lg-5">
        <?php if($isBulk): ?>
            <div class="card border-0 shadow-sm mb-4">
                <div class="card-header bg-transparent border-bottom py-3">
                    <h3 class="h6 fw-semibold mb-0">Tally Curah Per Shift &amp; Palka</h3>
                </div>
                <div class="card-body">
                    <?php if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops', 'tally'])): ?>
                        <form action="<?php echo e(route('manifests.bulk-tally.store', $manifest)); ?>" method="POST" class="row g-2 mb-3">
                            <?php echo csrf_field(); ?>
                            <div class="col-6">
                                <input type="date" name="work_date" value="<?php echo e(now('Asia/Jakarta')->format('Y-m-d')); ?>" class="form-control form-control-sm" required>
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
                    <?php endif; ?>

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
                                <?php $__empty_1 = true; $__currentLoopData = $manifest->bulkTallyLogs; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $log): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); $__empty_1 = false; ?>
                                    <tr>
                                        <td class="small"><?php echo e($log->work_date?->format('d/m')); ?> S<?php echo e($log->shift_number); ?></td>
                                        <td class="small"><?php echo e($log->hatch_number ?: '-'); ?> &middot; <code><?php echo e($log->measurement_method); ?></code></td>
                                        <td class="text-end fw-semibold"><?php echo e(number_format((float) $log->weight_mt, 3, ',', '.')); ?></td>
                                    </tr>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); if ($__empty_1): ?>
                                    <tr><td colspan="3" class="text-body-secondary small text-center">Belum ada log curah.</td></tr>
                                <?php endif; ?>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        <?php endif; ?>

        <div class="card border-0 shadow-sm">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Delivery Order (DO) &amp; <?php echo e($profile?->spec_label ?? 'Spesifikasi'); ?></h3>
            </div>
            <div class="card-body">
                <?php if (app(\Illuminate\Contracts\Auth\Access\Gate::class)->check('create', App\Models\CargoManifest::class)): ?>
                    <form action="<?php echo e(route('manifests.do.store', $manifest)); ?>" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        <?php echo csrf_field(); ?>
                        <div class="col-6">
                            <input type="text" name="do_number" class="form-control form-control-sm" placeholder="No. DO" required>
                        </div>
                        <div class="col-6">
                            <select name="transporter_id" class="form-select form-select-sm" required>
                                <?php $__currentLoopData = $transporters; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $tr): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <option value="<?php echo e($tr->id); ?>"><?php echo e($tr->name); ?></option>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </select>
                        </div>
                        <div class="col-6">
                            <input type="number" step="0.01" name="allocated_qty" class="form-control form-control-sm" placeholder="Alokasi (<?php echo e($primaryUnit); ?>)" required>
                        </div>
                        <div class="col-6">
                            <button type="submit" class="btn btn-outline-primary btn-sm w-100">Tambah DO</button>
                        </div>
                    </form>

                    <form action="<?php echo e(route('manifests.specs.store', $manifest)); ?>" method="POST" class="row g-2 mb-3">
                        <?php echo csrf_field(); ?>
                        <div class="col-5">
                            <input type="text" name="spec_label" class="form-control form-control-sm" placeholder="Tambah <?php echo e($profile?->spec_label); ?>" required>
                        </div>
                        <div class="col-4">
                            <input type="text" name="nomat_code" class="form-control form-control-sm" placeholder="<?php echo e($profile?->ref_label); ?>">
                        </div>
                        <div class="col-3">
                            <button type="submit" class="btn btn-outline-secondary btn-sm w-100">Tambah</button>
                        </div>
                    </form>
                <?php endif; ?>

                <div class="small fw-semibold mb-1">Daftar DO:</div>
                <ul class="list-group list-group-flush small mb-0">
                    <?php $__currentLoopData = $manifest->deliveryOrders; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $do): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <span><strong><?php echo e($do->do_number); ?></strong> &middot; <?php echo e($do->transporter?->name); ?></span>
                            <span class="badge text-bg-secondary"><?php echo e(strtoupper($do->status)); ?></span>
                        </li>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                </ul>
            </div>
        </div>
    </div>
</div>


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
                    <?php $__empty_1 = true; $__currentLoopData = $manifest->deliveries->sortByDesc('id'); $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $d): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); $__empty_1 = false; ?>
                        <tr>
                            <td>
                                <div class="fw-semibold">#<?php echo e($d->trip_sequence); ?> &middot; <?php echo e($d->sj_number); ?></div>
                                <small class="text-body-secondary"><?php echo e($d->deliveryOrder?->do_number); ?></small>
                            </td>
                            <td class="small">
                                <div><?php echo e($d->work_date?->format('d/m/Y')); ?></div>
                                <span class="badge text-bg-secondary">Shift <?php echo e($d->shift_number); ?></span>
                            </td>
                            <td>
                                <div class="fw-semibold"><?php echo e($d->truck_plate); ?></div>
                                <small class="text-body-secondary"><?php echo e($d->transporter?->name); ?></small>
                            </td>
                            <td class="fw-semibold">
                                <?php echo e(number_format((float) $d->qty_delivered, 2, ',', '.')); ?> <?php echo e($primaryUnit); ?>

                                <?php if($useSecondary && $d->secondary_qty !== null): ?>
                                    <div class="small text-body-secondary fw-normal"><?php echo e(number_format((float) $d->secondary_qty, 0, ',', '.')); ?> <?php echo e($secondaryUnit); ?></div>
                                <?php endif; ?>
                            </td>
                            <td class="small">
                                <?php if($d->gross_weight_kg > 0): ?>
                                    <div><?php echo e(number_format((float) $d->net_weight_kg, 0, ',', '.')); ?> Kg</div>
                                    <div class="text-body-secondary">B: <?php echo e(number_format((float) $d->gross_weight_kg, 0, ',', '.')); ?> / T: <?php echo e(number_format((float) $d->tare_weight_kg, 0, ',', '.')); ?></div>
                                <?php else: ?>
                                    -
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php $__currentLoopData = $d->specifications; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $sp): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <span class="badge text-bg-light border text-dark"><?php echo e($sp->spec_label); ?></span>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </td>
                            <td><span class="badge text-bg-info"><?php echo e(strtoupper($d->status)); ?></span></td>
                        </tr>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); if ($__empty_1): ?>
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Belum ada ritase truk tercatat.</td></tr>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>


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
                            <?php $__currentLoopData = $workDates; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $wd): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                <option value="<?php echo e($wd); ?>"><?php echo e(\Carbon\Carbon::parse($wd)->format('d/m/Y')); ?></option>
                            <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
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
<?php $__env->stopSection(); ?>

<?php $__env->startPush('scripts'); ?>
<script>
document.addEventListener('DOMContentLoaded', () => {
    const modalEl = document.getElementById('waRecapModal');
    const dateEl = document.getElementById('waFilterDate');
    const shiftEl = document.getElementById('waFilterShift');
    const textareaEl = document.getElementById('waRecapTextarea');
    const copyBtn = document.getElementById('copyWaRecapBtn');
    const feedbackEl = document.getElementById('waCopyFeedback');
    const baseUrl = <?php echo json_encode(route('manifests.wa-recap', $manifest), 512) ?>;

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
<?php $__env->stopPush(); ?>

<?php echo $__env->make('pbm.layouts.app', array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?><?php /**PATH C:\laragon\www\pbm\resources\views/pbm/manifests/show.blade.php ENDPATH**/ ?>