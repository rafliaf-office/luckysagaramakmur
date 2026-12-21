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
    <title>Masuk — PBM LSM Dashboard</title>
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
</head>
<body class="min-vh-100 d-flex flex-column justify-content-center py-4">
<div class="position-fixed top-0 end-0 p-3">
    <button type="button" class="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2" data-theme-toggle>
        <i class="bi bi-moon-stars-fill" aria-hidden="true"></i>
        <span class="d-none d-sm-inline" data-theme-label>Gelap</span>
    </button>
</div>

<div class="container" x-data="{ email: '<?php echo e(old('email', '')); ?>', password: '', showPassword: false }">
    <div class="row justify-content-center">
        <div class="col-12 col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div class="text-center mb-4">
                <?php echo $__env->make('pbm.partials.brand-logo', ['size' => 'lg', 'class' => 'mb-3'], array_diff_key(get_defined_vars(), ['__data' => 1, '__path' => 1]))->render(); ?>
                <h1 class="h4 fw-bold mb-1">PBM LSM Dashboard</h1>
                <p class="text-body-secondary small mb-0">Sistem Operasional Perusahaan Bongkar Muat</p>
            </div>

            <div class="card border-0 shadow-sm">
                <div class="card-body p-4">
                    <?php if($errors->any()): ?>
                        <div class="alert alert-danger py-2 small" role="alert">
                            <i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i><?php echo e($errors->first()); ?>

                        </div>
                    <?php endif; ?>

                    <form action="<?php echo e(route('login.attempt')); ?>" method="POST">
                        <?php echo csrf_field(); ?>
                        <div class="mb-3">
                            <label for="email" class="form-label fw-medium">Email</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autocomplete="username"
                                spellcheck="false"
                                enterkeyhint="next"
                                required
                                class="form-control pbm-input"
                                placeholder="nama@pbm.test"
                                x-model="email"
                            >
                        </div>

                        <div class="mb-3">
                            <label for="current-password" class="form-label fw-medium">Kata Sandi</label>
                            <div class="input-group">
                                <input
                                    id="current-password"
                                    name="password"
                                    :type="showPassword ? 'text' : 'password'"
                                    autocomplete="current-password"
                                    enterkeyhint="done"
                                    required
                                    class="form-control pbm-input"
                                    placeholder="Masukkan kata sandi"
                                    x-model="password"
                                >
                                <button
                                    type="button"
                                    class="btn btn-outline-secondary"
                                    :aria-pressed="showPassword.toString()"
                                    @click="showPassword = !showPassword"
                                    aria-label="Tampilkan atau sembunyikan kata sandi"
                                >
                                    <i class="bi" :class="showPassword ? 'bi-eye-slash' : 'bi-eye'" aria-hidden="true"></i>
                                </button>
                            </div>
                        </div>

                        <div class="form-check mb-4">
                            <input class="form-check-input" type="checkbox" id="remember" name="remember" value="1">
                            <label class="form-check-label" for="remember">Ingat saya</label>
                        </div>

                        <button type="submit" class="btn btn-primary w-100 fw-semibold">Masuk</button>
                    </form>
                </div>
            </div>

            <div class="card border-0 bg-body-secondary mt-3">
                <div class="card-body py-3 px-3 small">
                    <div class="fw-semibold mb-2 d-flex justify-content-between align-items-center">
                        <span>Akun Pengujian 7 Role PBM</span>
                        <code>password123</code>
                    </div>
                    <div class="d-flex flex-wrap gap-1">
                        <?php $__currentLoopData = [
                            ['superadmin@pbm.test', 'Superadmin', 'danger'],
                            ['admin@pbm.test', 'Admin Ops', 'primary'],
                            ['tally@pbm.test', 'Tally', 'info'],
                            ['doc@pbm.test', 'Doc Officer', 'warning'],
                            ['security@pbm.test', 'Security', 'secondary'],
                            ['finance@pbm.test', 'Finance', 'success'],
                            ['customer@pbm.test', 'Customer', 'dark'],
                        ]; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as [$demoEmail, $demoLabel, $badgeColor]): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
                            <button
                                type="button"
                                class="btn btn-outline-secondary btn-sm py-1 px-2"
                                @click="email = '<?php echo e($demoEmail); ?>'; password = 'password123'"
                            >
                                <span class="badge text-bg-<?php echo e($badgeColor); ?>"><?php echo e($demoLabel); ?></span>
                            </button>
                        <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
</body>
</html>
<?php /**PATH C:\laragon\www\pbm\resources\views/pbm/auth/login.blade.php ENDPATH**/ ?>