<!doctype html>
<html lang="<?php echo e(str_replace('_', '-', app()->getLocale())); ?>">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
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
    <title><?php echo e(config('app.name', 'PBM Dashboard')); ?></title>
    <link id="favicon-ico" rel="icon" type="image/x-icon" href="<?php echo e(asset('favicon.ico')); ?>" />
    <link id="favicon-32" rel="icon" type="image/png" sizes="32x32" href="<?php echo e(asset('favicon-32x32.png')); ?>" />
    <link id="favicon-16" rel="icon" type="image/png" sizes="16x16" href="<?php echo e(asset('favicon-16x16.png')); ?>" />
    <link rel="apple-touch-icon" sizes="180x180" href="<?php echo e(asset('apple-touch-icon.png')); ?>" />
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
    <?php echo app('Illuminate\Foundation\Vite')->reactRefresh(); ?>
    <?php echo app('Illuminate\Foundation\Vite')(['resources/js/app.jsx']); ?>
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>
<?php /**PATH C:\laragon\www\pbm\resources\views/app.blade.php ENDPATH**/ ?>