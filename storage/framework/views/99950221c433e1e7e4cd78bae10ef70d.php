<?php $__env->startSection('title', 'Master Data & User — PBM LSM'); ?>
<?php $__env->startSection('page_title', 'Master Data Operasional & Manajemen User'); ?>

<?php $__env->startSection('content'); ?>
<div class="row g-4">
    
    <div class="col-12">
        <div class="card border-0 shadow-sm">
            <div class="card-header bg-transparent border-bottom py-3">
                <h2 class="h6 fw-semibold mb-0">Profil Muatan Dinamis (`cargo_profiles`)</h2>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th>Kode</th>
                                <th>Nama Profil</th>
                                <th>Mode</th>
                                <th>Satuan Utama</th>
                                <th>Satuan Sekunder</th>
                                <th>Weighbridge</th>
                                <th>Label Spec / Ref</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php $__currentLoopData = $cargoProfiles; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $cp): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                <tr>
                                    <td><code><?php echo e($cp->code); ?></code></td>
                                    <td class="fw-medium"><?php echo e($cp->name); ?></td>
                                    <td><span class="badge <?php echo e($cp->isBulk() ? 'text-bg-warning' : 'text-bg-info'); ?>"><?php echo e($cp->handling_mode); ?></span></td>
                                    <td><?php echo e($cp->default_primary_unit); ?></td>
                                    <td><?php echo e($cp->use_secondary_unit ? $cp->default_secondary_unit : 'Nonaktif'); ?></td>
                                    <td><span class="badge <?php echo e($cp->require_weighbridge ? 'text-bg-primary' : 'text-bg-secondary'); ?>"><?php echo e($cp->require_weighbridge ? 'Wajib' : 'Opsional'); ?></span></td>
                                    <td class="small"><?php echo e($cp->spec_label); ?> / <?php echo e($cp->ref_label); ?></td>
                                </tr>
                            <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    
    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Partners (Agen, Consignee, Transporter)</h3>
            </div>
            <div class="card-body">
                <?php if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops'])): ?>
                    <form action="<?php echo e(route('masters.partners.store')); ?>" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        <?php echo csrf_field(); ?>
                        <div class="col-4"><input type="text" name="code" class="form-control form-control-sm" placeholder="Kode" required></div>
                        <div class="col-4"><input type="text" name="name" class="form-control form-control-sm" placeholder="Nama PT" required></div>
                        <div class="col-4">
                            <select name="partner_type" class="form-select form-select-sm" required>
                                <?php $__currentLoopData = ['shipping_line', 'agent', 'consignee', 'shipper', 'transporter']; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $pt): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <option value="<?php echo e($pt); ?>"><?php echo e($pt); ?></option>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </select>
                        </div>
                        <div class="col-12"><button type="submit" class="btn btn-primary btn-sm">Tambah Partner</button></div>
                    </form>
                <?php endif; ?>
                <ul class="list-group list-group-flush small">
                    <?php $__currentLoopData = $partners; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $p): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <span><strong><?php echo e($p->name); ?></strong> (<code><?php echo e($p->code); ?></code>)</span>
                            <span class="badge text-bg-secondary"><?php echo e($p->partner_type); ?></span>
                        </li>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                </ul>
            </div>
        </div>
    </div>

    <div class="col-lg-6">
        <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-3">
                <h3 class="h6 fw-semibold mb-0">Data Kapal (`vessels`)</h3>
            </div>
            <div class="card-body">
                <?php if(auth()->user()?->hasAnyRole(['superadmin', 'admin_ops'])): ?>
                    <form action="<?php echo e(route('masters.vessels.store')); ?>" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        <?php echo csrf_field(); ?>
                        <div class="col-4"><input type="text" name="imo_number" class="form-control form-control-sm" placeholder="IMO"></div>
                        <div class="col-4"><input type="text" name="vessel_name" class="form-control form-control-sm" placeholder="Nama Kapal" required></div>
                        <div class="col-4"><input type="text" name="vessel_type" class="form-control form-control-sm" placeholder="Tipe Kapal"></div>
                        <div class="col-12"><button type="submit" class="btn btn-primary btn-sm">Tambah Kapal</button></div>
                    </form>
                <?php endif; ?>
                <ul class="list-group list-group-flush small">
                    <?php $__currentLoopData = $vessels; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $v): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                        <li class="list-group-item px-0 d-flex justify-content-between">
                            <span><strong><?php echo e($v->vessel_name); ?></strong> (<?php echo e($v->vessel_type ?: '-'); ?>)</span>
                            <span class="text-body-secondary">IMO: <?php echo e($v->imo_number ?: '-'); ?></span>
                        </li>
                    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                </ul>
            </div>
        </div>
    </div>

    
    <?php if(auth()->user()?->hasAnyRole(['superadmin'])): ?>
        <div class="col-12">
            <div class="card border-0 shadow-sm">
                <div class="card-header bg-transparent border-bottom py-3">
                    <h3 class="h6 fw-semibold mb-0">Manajemen Pengguna &amp; Role RBAC (Superadmin)</h3>
                </div>
                <div class="card-body">
                    <form action="<?php echo e(route('masters.users.store')); ?>" method="POST" class="row g-2 mb-3 pb-3 border-bottom">
                        <?php echo csrf_field(); ?>
                        <div class="col-md-3"><input type="text" name="name" class="form-control form-control-sm" placeholder="Nama" required></div>
                        <div class="col-md-3"><input type="email" name="email" class="form-control form-control-sm" placeholder="Email" required></div>
                        <div class="col-md-2"><input type="password" name="password" class="form-control form-control-sm" placeholder="Sandi (min 8)" required></div>
                        <div class="col-md-2">
                            <select name="role" class="form-select form-select-sm" required>
                                <?php $__currentLoopData = $roles; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $r): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <option value="<?php echo e($r->value); ?>"><?php echo e($r->label()); ?></option>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </select>
                        </div>
                        <div class="col-md-2"><button type="submit" class="btn btn-primary btn-sm w-100">Tambah User</button></div>
                    </form>

                    <div class="table-responsive">
                        <table class="table table-sm align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>Nama</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th class="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php $__currentLoopData = $users; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $u): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                    <tr>
                                        <td class="fw-medium"><?php echo e($u->name); ?></td>
                                        <td><code><?php echo e($u->email); ?></code></td>
                                        <td><span class="badge text-bg-primary"><?php echo e($u->role?->label()); ?></span></td>
                                        <td><span class="badge <?php echo e($u->is_active ? 'text-bg-success' : 'text-bg-danger'); ?>"><?php echo e($u->is_active ? 'Aktif' : 'Nonaktif'); ?></span></td>
                                        <td class="text-end">
                                            <?php if(auth()->id() !== $u->id): ?>
                                                <form action="<?php echo e(route('masters.users.toggle', $u)); ?>" method="POST">
                                                    <?php echo csrf_field(); ?>
                                                    <?php echo method_field('PATCH'); ?>
                                                    <button type="submit" class="btn btn-sm <?php echo e($u->is_active ? 'btn-outline-danger' : 'btn-outline-success'); ?>">
                                                        <?php echo e($u->is_active ? 'Nonaktifkan' : 'Aktifkan'); ?>

                                                    </button>
                                                </form>
                                            <?php endif; ?>
                                        </td>
                                    </tr>
                                <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    <?php endif; ?>
</div>
<?php $__env->stopSection(); ?>

<?php echo $__env->make('pbm.layouts.app', array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?><?php /**PATH C:\laragon\www\pbm\resources\views/pbm/masters/index.blade.php ENDPATH**/ ?>