<?php $__env->startSection('title', 'Tagihan & Invoice — PBM LSM'); ?>
<?php $__env->startSection('page_title', 'Billing: Proforma, Invoice & Pembayaran'); ?>

<?php $__env->startSection('content'); ?>
<?php if (app(\Illuminate\Contracts\Auth\Access\Gate::class)->check('create', App\Models\Invoice::class)): ?>
<div class="card border-0 shadow-sm mb-4">
    <div class="card-body">
        <form action="<?php echo e(route('invoices.from-voyage')); ?>" method="POST" class="row g-2 align-items-end">
            <?php echo csrf_field(); ?>
            <div class="col-md-4">
                <label for="inv_voyage_id" class="form-label small fw-medium mb-1">Pilih Kunjungan Kapal</label>
                <select id="inv_voyage_id" name="voyage_id" class="form-select form-select-sm" required>
                    <?php $__currentLoopData = $voyages; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $v): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                        <option value="<?php echo e($v->id); ?>"><?php echo e($v->vessel?->vessel_name); ?> — <?php echo e($v->voyage_number); ?></option>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                </select>
            </div>
            <div class="col-md-4">
                <label for="inv_partner_id" class="form-label small fw-medium mb-1">Tagih Kepada (Partner)</label>
                <select id="inv_partner_id" name="bill_to_partner_id" class="form-select form-select-sm" required>
                    <?php $__currentLoopData = $partners; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $p): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                        <option value="<?php echo e($p->id); ?>"><?php echo e($p->name); ?> (<?php echo e($p->partner_type); ?>)</option>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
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
<?php endif; ?>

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
                    <?php $__empty_1 = true; $__currentLoopData = $invoices; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $inv): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); $__empty_1 = false; ?>
                        <?php
                            $stMap = [
                                'draft_proforma' => 'secondary',
                                'waiting_approval' => 'warning',
                                'issued' => 'primary',
                                'partial_paid' => 'info',
                                'paid' => 'success',
                                'overdue' => 'danger',
                                'void' => 'dark',
                            ];
                        ?>
                        <tr>
                            <td>
                                <div class="fw-semibold"><?php echo e($inv->invoice_number ?: $inv->proforma_number); ?></div>
                                <small class="text-body-secondary"><?php echo e($inv->proforma_number); ?></small>
                            </td>
                            <td class="small">
                                <div class="fw-medium"><?php echo e($inv->billToPartner?->name); ?></div>
                                <div class="text-body-secondary"><?php echo e($inv->voyage?->vessel?->vessel_name); ?> (<?php echo e($inv->voyage?->voyage_number); ?>)</div>
                            </td>
                            <td class="text-end">Rp <?php echo e(number_format((float) $inv->subtotal_amount, 0, ',', '.')); ?></td>
                            <td class="text-end fw-semibold">Rp <?php echo e(number_format((float) $inv->grand_total, 0, ',', '.')); ?></td>
                            <td class="text-end text-primary fw-semibold">Rp <?php echo e(number_format((float) $inv->net_receivable, 0, ',', '.')); ?></td>
                            <td class="text-end">Rp <?php echo e(number_format((float) $inv->paid_amount, 0, ',', '.')); ?></td>
                            <td><span class="badge text-bg-<?php echo e($stMap[$inv->status] ?? 'secondary'); ?>"><?php echo e(strtoupper($inv->status)); ?></span></td>
                            <td class="text-end">
                                <a href="<?php echo e(route('invoices.show', $inv)); ?>" class="btn btn-sm btn-outline-primary">Detail / Cetak</a>
                            </td>
                        </tr>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); if ($__empty_1): ?>
                        <tr><td colspan="8" class="text-center text-body-secondary py-4">Belum ada proforma atau invoice.</td></tr>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
    <?php if($invoices->hasPages()): ?>
        <div class="card-footer bg-transparent"><?php echo e($invoices->links()); ?></div>
    <?php endif; ?>
</div>
<?php $__env->stopSection(); ?>

<?php echo $__env->make('pbm.layouts.app', array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?><?php /**PATH C:\laragon\www\pbm\resources\views/pbm/invoices/index.blade.php ENDPATH**/ ?>