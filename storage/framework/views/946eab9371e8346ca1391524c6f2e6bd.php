<?php $__env->startSection('title', 'Pengiriman & Gate — PBM LSM'); ?>
<?php $__env->startSection('page_title', 'Pengiriman Ritase Truk & Gate Control'); ?>

<?php $__env->startSection('content'); ?>
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <form method="GET" action="<?php echo e(route('deliveries.index')); ?>" class="d-flex flex-wrap gap-2">
        <input type="search" name="q" value="<?php echo e(request('q')); ?>" class="form-control form-control-sm" placeholder="Cari nopol / SJ / sopir..." style="width: 230px;">
        <select name="status" class="form-select form-select-sm" style="width: 160px;">
            <option value="">Semua Status</option>
            <?php $__currentLoopData = ['loading', 'in_transit', 'delivered', 'dispute']; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $st): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                <option value="<?php echo e($st); ?>" <?php if(request('status') === $st): echo 'selected'; endif; ?>><?php echo e(strtoupper($st)); ?></option>
            <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
        </select>
        <button type="submit" class="btn btn-outline-secondary btn-sm">Filter</button>
    </form>
    <a href="<?php echo e(route('manifests.index')); ?>" class="btn btn-primary btn-sm">Input Ritase di Manifest</a>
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
                    <?php $__empty_1 = true; $__currentLoopData = $deliveries; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $d): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); $__empty_1 = false; ?>
                        <?php $manifest = $d->deliveryOrder?->manifest; ?>
                        <tr>
                            <td>
                                <div class="fw-semibold"><?php echo e($d->sj_number); ?></div>
                                <small class="text-body-secondary font-monospace"><?php echo e(substr((string) $d->qr_token, 0, 8)); ?></small>
                            </td>
                            <td class="small">
                                <div class="fw-medium"><?php echo e($manifest?->commodity_name); ?></div>
                                <div class="text-body-secondary"><?php echo e($manifest?->voyage?->vessel?->vessel_name); ?></div>
                            </td>
                            <td>
                                <div class="fw-semibold"><?php echo e($d->truck_plate); ?></div>
                                <small class="text-body-secondary"><?php echo e($d->transporter?->name); ?></small>
                            </td>
                            <td class="small">
                                <div><?php echo e($d->work_date?->format('d/m/Y')); ?></div>
                                <span class="badge text-bg-secondary">Shift <?php echo e($d->shift_number); ?></span>
                            </td>
                            <td class="small">
                                <div class="fw-semibold"><?php echo e(number_format((float) $d->qty_delivered, 2, ',', '.')); ?> <?php echo e($manifest?->unit_type); ?></div>
                                <?php if($d->gross_weight_kg > 0): ?>
                                    <div class="text-body-secondary">Netto: <?php echo e(number_format((float) $d->net_weight_kg, 0, ',', '.')); ?> Kg</div>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php
                                    $stMap = ['loading' => 'warning', 'in_transit' => 'info', 'delivered' => 'success', 'dispute' => 'danger'];
                                ?>
                                <span class="badge text-bg-<?php echo e($stMap[$d->status] ?? 'secondary'); ?>"><?php echo e(strtoupper($d->status)); ?></span>
                                <?php if($d->pod_receiver_name): ?>
                                    <div class="small text-body-secondary">POD: <?php echo e($d->pod_receiver_name); ?></div>
                                <?php endif; ?>
                            </td>
                            <td class="text-end">
                                <?php if (app(\Illuminate\Contracts\Auth\Access\Gate::class)->check('gateAction', $d)): ?>
                                    <div class="d-inline-flex flex-wrap gap-1 justify-content-end">
                                        <?php if($d->status === 'loading'): ?>
                                            <form action="<?php echo e(route('deliveries.gate', $d)); ?>" method="POST">
                                                <?php echo csrf_field(); ?>
                                                <?php echo method_field('PATCH'); ?>
                                                <input type="hidden" name="action" value="gate_out">
                                                <button type="submit" class="btn btn-sm btn-outline-primary">Gate Out</button>
                                            </form>
                                        <?php elseif($d->status === 'in_transit'): ?>
                                            <form action="<?php echo e(route('deliveries.gate', $d)); ?>" method="POST" class="d-inline-flex gap-1">
                                                <?php echo csrf_field(); ?>
                                                <?php echo method_field('PATCH'); ?>
                                                <input type="hidden" name="action" value="delivered">
                                                <input type="text" name="pod_receiver_name" placeholder="Penerima POD" class="form-control form-control-sm" style="width: 120px;">
                                                <button type="submit" class="btn btn-sm btn-success">POD Selesai</button>
                                            </form>
                                        <?php endif; ?>
                                    </div>
                                <?php endif; ?>
                            </td>
                        </tr>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); if ($__empty_1): ?>
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Belum ada data pengiriman.</td></tr>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
    <?php if($deliveries->hasPages()): ?>
        <div class="card-footer bg-transparent"><?php echo e($deliveries->links()); ?></div>
    <?php endif; ?>
</div>
<?php $__env->stopSection(); ?>

<?php echo $__env->make('pbm.layouts.app', array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?><?php /**PATH C:\laragon\www\pbm\resources\views/pbm/deliveries/index.blade.php ENDPATH**/ ?>