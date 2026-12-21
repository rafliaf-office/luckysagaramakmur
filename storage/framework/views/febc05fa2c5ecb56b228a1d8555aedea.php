<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <script>
        try {
            const saved = localStorage.getItem('color-scheme');
            const meta = document.querySelector('meta[name="color-scheme"]');
            if (saved === 'light' || saved === 'dark') {
                meta.content = saved;
                document.documentElement.setAttribute('data-bs-theme', saved);
            } else {
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                document.documentElement.setAttribute('data-bs-theme', prefersDark ? 'dark' : 'light');
            }
        } catch {}
    </script>
    <title><?php echo $__env->yieldContent('title', 'PBM LSM Dashboard'); ?></title>
    <link id="favicon-ico" rel="icon" type="image/x-icon" href="<?php echo e(asset('favicon.ico')); ?>">
    <link id="favicon-32" rel="icon" type="image/png" sizes="32x32" href="<?php echo e(asset('favicon-32x32.png')); ?>">
    <link id="favicon-16" rel="icon" type="image/png" sizes="16x16" href="<?php echo e(asset('favicon-16x16.png')); ?>">
    <link rel="apple-touch-icon" sizes="180x180" href="<?php echo e(asset('apple-touch-icon.png')); ?>">
    <script>
        window.__syncFavicon = function (theme) {
            const isDark = theme === 'dark';
            const ico = document.getElementById('favicon-ico');
            const png32 = document.getElementById('favicon-32');
            const png16 = document.getElementById('favicon-16');
            if (ico) ico.href = isDark ? '/favicon-dark.ico' : '/favicon.ico';
            if (png32) png32.href = isDark ? '/favicon-dark-32x32.png' : '/favicon-32x32.png';
            if (png16) png16.href = isDark ? '/favicon-dark-16x16.png' : '/favicon-16x16.png';
        };
        window.__syncFavicon(document.documentElement.getAttribute('data-bs-theme'));
    </script>
    <?php echo app('Illuminate\Foundation\Vite')(['resources/js/pbm.js']); ?>
    <?php echo $__env->yieldPushContent('styles'); ?>
</head>
<body>
<?php
    $user = auth()->user();
    $role = $user?->role;
    $navLinks = [
        ['route' => 'dashboard', 'pattern' => 'dashboard', 'label' => 'Dashboard', 'icon' => 'bi-grid-1x2-fill', 'roles' => null],
        ['route' => 'voyages.index', 'pattern' => 'voyages.*', 'label' => 'Kunjungan Kapal', 'icon' => 'bi-compass-fill', 'roles' => null],
        ['route' => 'manifests.index', 'pattern' => 'manifests.*', 'label' => 'Muatan & Tally', 'icon' => 'bi-boxes', 'roles' => null],
        ['route' => 'deliveries.index', 'pattern' => 'deliveries.*', 'label' => 'Pengiriman & Gate', 'icon' => 'bi-truck', 'roles' => null],
        ['route' => 'invoices.index', 'pattern' => 'invoices.*', 'label' => 'Tagihan & Invoice', 'icon' => 'bi-receipt-cutoff', 'roles' => ['superadmin', 'admin_ops', 'finance', 'customer']],
        ['route' => 'masters.index', 'pattern' => 'masters.*', 'label' => 'Master Data & User', 'icon' => 'bi-database-fill-gear', 'roles' => ['superadmin', 'admin_ops', 'finance']],
    ];
?>

<div class="pbm-shell">
    <aside class="pbm-sidebar d-none d-lg-flex flex-column p-3 d-print-none">
        <?php echo $__env->make('pbm.partials.sidebar-content', ['navLinks' => $navLinks, 'user' => $user, 'role' => $role], array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?>
    </aside>

    <div class="offcanvas offcanvas-start d-lg-none d-print-none" tabindex="-1" id="mobileSidebar" aria-labelledby="mobileSidebarLabel">
        <div class="offcanvas-header border-bottom">
            <h5 class="offcanvas-title d-flex align-items-center gap-2" id="mobileSidebarLabel">
                <?php echo $__env->make('pbm.partials.brand-logo', ['size' => 'sm', 'decorative' => true], array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?>
                <span>PBM LSM</span>
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Tutup"></button>
        </div>
        <div class="offcanvas-body d-flex flex-column p-3">
            <?php echo $__env->make('pbm.partials.sidebar-content', ['navLinks' => $navLinks, 'user' => $user, 'role' => $role], array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?>
        </div>
    </div>

    <div class="pbm-main">
        <header class="pbm-topbar d-print-none">
            <nav class="navbar bg-body border-bottom px-3 py-2 sticky-top" aria-label="Bar atas">
                <div class="d-flex align-items-center gap-2">
                    <button
                        type="button"
                        class="btn btn-outline-secondary btn-sm d-lg-none"
                        data-bs-toggle="offcanvas"
                        data-bs-target="#mobileSidebar"
                        aria-controls="mobileSidebar"
                        aria-label="Buka menu navigasi"
                    >
                        <i class="bi bi-list fs-5" aria-hidden="true"></i>
                    </button>
                    <div class="navbar-brand d-flex align-items-center gap-2 mb-0 py-0 me-0">
                        <?php echo $__env->make('pbm.partials.brand-logo', ['size' => 'sm', 'decorative' => true], array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?>
                    </div>
                    <h1 class="h5 mb-0 fw-semibold"><?php echo $__env->yieldContent('page_title', 'Dashboard PBM'); ?></h1>
                </div>

                <div class="ms-auto d-flex align-items-center gap-2">
                    <span class="badge text-bg-primary d-none d-sm-inline-block"><?php echo e($role?->label() ?? 'User'); ?></span>
                    <button type="button" class="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2" data-theme-toggle>
                        <i class="bi bi-moon-stars-fill" aria-hidden="true"></i>
                        <span class="d-none d-sm-inline" data-theme-label>Gelap</span>
                    </button>
                </div>
            </nav>
        </header>

        <main class="flex-grow-1 py-4">
            <div class="container-fluid px-3 px-md-4">
                <?php if(session('success')): ?>
                    <div class="alert alert-success alert-dismissible fade show d-print-none" role="status">
                        <i class="bi bi-check-circle-fill me-2" aria-hidden="true"></i><?php echo e(session('success')); ?>

                        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Tutup"></button>
                    </div>
                <?php endif; ?>

                <?php if($errors->any()): ?>
                    <div class="alert alert-danger alert-dismissible fade show d-print-none" role="alert">
                        <div class="fw-semibold mb-1"><i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>Periksa input berikut:</div>
                        <ul class="mb-0 ps-3 small">
                            <?php $__currentLoopData = $errors->all(); $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $err): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                                <li><?php echo e($err); ?></li>
                            <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                        </ul>
                        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Tutup"></button>
                    </div>
                <?php endif; ?>

                <?php echo $__env->yieldContent('content'); ?>
            </div>
        </main>
    </div>
</div>

<?php echo $__env->yieldPushContent('scripts'); ?>
</body>
</html>
<?php /**PATH C:\laragon\www\pbm\resources\views/pbm/layouts/app.blade.php ENDPATH**/ ?>