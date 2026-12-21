<?php $__env->startSection('title', 'Muatan & Tally — PBM LSM'); ?>
<?php $__env->startSection('page_title', 'Daftar Manifest Muatan & Tally'); ?>

<?php $__env->startSection('content'); ?>
<div class="d-flex flex-wrap gap-2 mb-3">
    <a href="<?php echo e(route('manifests.index')); ?>" class="btn btn-sm <?php echo e(!request('handling_mode') ? 'btn-primary' : 'btn-outline-secondary'); ?>">Semua Profil</a>
    <a href="<?php echo e(route('manifests.index', ['handling_mode' => 'packaged_default'])); ?>" class="btn btn-sm <?php echo e(request('handling_mode') === 'packaged_default' ? 'btn-primary' : 'btn-outline-secondary'); ?>">Kargo Kemasan (Packaged)</a>
    <a href="<?php echo e(route('manifests.index', ['handling_mode' => 'bulk'])); ?>" class="btn btn-sm <?php echo e(request('handling_mode') === 'bulk' ? 'btn-primary' : 'btn-outline-secondary'); ?>">Jalur Curah (Bulk)</a>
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
                    <?php $__empty_1 = true; $__currentLoopData = $manifests; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $m): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); $__empty_1 = false; ?>
                        <?php
                            $isBulk = $m->cargoProfile?->isBulk() ?? false;
                            $delivered = $m->deliveredPrimaryQty();
                            $balance = max(0, (float) $m->manifest_qty - $delivered);
                            $shrink = $isBulk ? $m->shrinkageStats() : null;
                        ?>
                        <tr>
                            <td>
                                <div class="fw-semibold"><?php echo e($m->voyage?->vessel?->vessel_name); ?></div>
                                <small class="text-body-secondary"><?php echo e($m->voyage?->voyage_number); ?></small>
                            </td>
                            <td>
                                <div class="fw-medium"><?php echo e($m->commodity_name); ?></div>
                                <small class="text-body-secondary"><?php echo e($m->bl_number); ?> &middot; <?php echo e($m->consignee?->name); ?></small>
                            </td>
                            <td>
                                <span class="badge <?php echo e($isBulk ? 'text-bg-warning' : 'text-bg-info'); ?>"><?php echo e($m->cargoProfile?->code); ?></span>
                            </td>
                            <td><?php echo e(number_format((float) $m->manifest_qty, 0, ',', '.')); ?> <?php echo e($m->unit_type); ?></td>
                            <td>
                                <?php if($isBulk && $shrink): ?>
                                    <?php echo e(number_format($shrink['realized_mt'], 3, ',', '.')); ?> MT
                                <?php else: ?>
                                    <?php echo e(number_format($delivered, 0, ',', '.')); ?> <?php echo e($m->unit_type); ?>

                                <?php endif; ?>
                            </td>
                            <td>
                                <?php if($isBulk && $shrink): ?>
                                    <?php if($shrink['is_alert']): ?>
                                        <span class="badge text-bg-danger">Susut <?php echo e(number_format($shrink['shrinkage_pct'], 2, ',', '.')); ?>%</span>
                                    <?php else: ?>
                                        <span class="badge text-bg-success">Susut <?php echo e(number_format($shrink['shrinkage_pct'], 2, ',', '.')); ?>%</span>
                                    <?php endif; ?>
                                <?php else: ?>
                                    <span class="fw-semibold"><?php echo e(number_format($balance, 0, ',', '.')); ?> <?php echo e($m->unit_type); ?></span>
                                <?php endif; ?>
                            </td>
                            <td class="text-end">
                                <a href="<?php echo e(route('manifests.show', $m)); ?>" class="btn btn-sm btn-primary">Operasional &amp; WA</a>
                            </td>
                        </tr>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); if ($__empty_1): ?>
                        <tr><td colspan="7" class="text-center text-body-secondary py-4">Belum ada manifest.</td></tr>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
    <?php if($manifests->hasPages()): ?>
        <div class="card-footer bg-transparent"><?php echo e($manifests->links()); ?></div>
    <?php endif; ?>
</div>
<?php $__env->stopSection(); ?>

<?php echo $__env->make('pbm.layouts.app', array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?><?php /**PATH C:\laragon\www\pbm\resources\views/pbm/manifests/index.blade.php ENDPATH**/ ?>