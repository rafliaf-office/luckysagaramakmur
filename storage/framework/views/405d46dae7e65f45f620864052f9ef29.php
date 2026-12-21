<?php $attributes ??= new \Illuminate\View\ComponentAttributeBag;

$__newAttributes = [];
$__propNames = \Illuminate\View\ComponentAttributeBag::extractPropNames(([
    'size' => 'md',
    'decorative' => false,
    'class' => '',
]));

foreach ($attributes->all() as $__key => $__value) {
    if (in_array($__key, $__propNames)) {
        $$__key = $$__key ?? $__value;
    } else {
        $__newAttributes[$__key] = $__value;
    }
}

$attributes = new \Illuminate\View\ComponentAttributeBag($__newAttributes);

unset($__propNames);
unset($__newAttributes);

foreach (array_filter(([
    'size' => 'md',
    'decorative' => false,
    'class' => '',
]), 'is_string', ARRAY_FILTER_USE_KEY) as $__key => $__value) {
    $$__key = $$__key ?? $__value;
}

$__defined_vars = get_defined_vars();

foreach ($attributes->all() as $__key => $__value) {
    if (array_key_exists($__key, $__defined_vars)) unset($$__key);
}

unset($__defined_vars, $__key, $__value); ?>

<?php
    $sizes = [
        'sm' => 'width: 2.25rem; height: 1.85rem;',
        'md' => 'width: 2.75rem; height: 2.25rem;',
        'lg' => 'width: 5.5rem; height: 4.5rem;',
    ];
    $style = $sizes[$size] ?? $sizes['md'];
?>

<span class="d-inline-flex align-items-center justify-content-center flex-shrink-0 <?php echo e($class); ?>" style="<?php echo e($style); ?>">
    <img
        src="<?php echo e(asset('images/logo.png')); ?>"
        alt="<?php echo e($decorative ? '' : 'Logo PBM LSM'); ?>"
        <?php if($decorative): ?> aria-hidden="true" <?php endif; ?>
        class="brand-logo-light w-100 h-100 object-fit-contain"
    >
    <img
        src="<?php echo e(asset('images/logo-dark.png')); ?>"
        alt="<?php echo e($decorative ? '' : 'Logo PBM LSM'); ?>"
        <?php if($decorative): ?> aria-hidden="true" <?php endif; ?>
        class="brand-logo-dark w-100 h-100 object-fit-contain"
    >
</span>
<?php /**PATH C:\laragon\www\pbm\resources\views/pbm/partials/brand-logo.blade.php ENDPATH**/ ?>