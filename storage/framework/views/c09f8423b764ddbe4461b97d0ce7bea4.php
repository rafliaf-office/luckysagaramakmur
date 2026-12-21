<div class="d-flex align-items-center gap-2 px-2 pb-3 mb-3 border-bottom">
    <?php echo $__env->make('pbm.partials.brand-logo', ['size' => 'md'], array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?>
    <div class="min-w-0">
        <div class="fw-bold lh-sm text-truncate">PBM LSM</div>
        <small class="text-body-secondary text-truncate d-block">Stevedoring System</small>
    </div>
</div>

<nav aria-label="Navigasi utama" class="flex-grow-1 overflow-auto">
    <ul class="list-unstyled d-flex flex-column gap-1 mb-0">
        <?php $__currentLoopData = $navLinks; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $item): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
            <?php if($item['roles'] === null || $user?->hasAnyRole($item['roles'])): ?>
                <?php $isActive = request()->routeIs($item['pattern']); ?>
                <li>
                    <a
                        href="<?php echo e(route($item['route'])); ?>"
                        class="pbm-nav-link <?php echo e($isActive ? 'active' : ''); ?>"
                        <?php if($isActive): ?> aria-current="page" <?php endif; ?>
                    >
                        <i class="bi <?php echo e($item['icon']); ?>" aria-hidden="true"></i>
                        <span><?php echo e($item['label']); ?></span>
                    </a>
                </li>
            <?php endif; ?>
        <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
        <li class="mt-2 pt-2 border-top">
            <a
                href="<?php echo e(route('profile.password')); ?>"
                class="pbm-nav-link <?php echo e(request()->routeIs('profile.password') ? 'active' : ''); ?>"
                <?php if(request()->routeIs('profile.password')): ?> aria-current="page" <?php endif; ?>
            >
                <i class="bi bi-key-fill" aria-hidden="true"></i>
                <span>Ganti Kata Sandi</span>
            </a>
        </li>
    </ul>
</nav>

<div class="pt-3 mt-3 border-top">
    <div class="d-flex align-items-center gap-2 px-2 mb-3">
        <span class="rounded-circle bg-secondary-subtle text-body d-inline-flex align-items-center justify-content-center fw-semibold flex-shrink-0" style="width: 2.25rem; height: 2.25rem;">
            <?php echo e(strtoupper(substr((string) ($user?->name ?? 'U'), 0, 2))); ?>

        </span>
        <div class="small lh-sm text-truncate">
            <div class="fw-semibold text-truncate"><?php echo e($user?->name); ?></div>
            <div class="text-body-secondary text-truncate"><?php echo e($role?->label()); ?></div>
        </div>
    </div>

    <form action="<?php echo e(route('logout')); ?>" method="POST">
        <?php echo csrf_field(); ?>
        <button type="submit" class="btn btn-outline-danger btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
            <span>Keluar</span>
        </button>
    </form>
</div>
<?php /**PATH C:\laragon\www\pbm\resources\views/pbm/partials/sidebar-content.blade.php ENDPATH**/ ?>