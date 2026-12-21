@props([
    'size' => 'md',
    'decorative' => false,
    'class' => '',
])

@php
    $sizes = [
        'sm' => 'width: 2.25rem; height: 1.85rem;',
        'md' => 'width: 2.75rem; height: 2.25rem;',
        'lg' => 'width: 5.5rem; height: 4.5rem;',
    ];
    $style = $sizes[$size] ?? $sizes['md'];
@endphp

<span class="d-inline-flex align-items-center justify-content-center flex-shrink-0 {{ $class }}" style="{{ $style }}">
    <img
        src="{{ asset('images/logo.png') }}"
        alt="{{ $decorative ? '' : 'Logo PBM LSM' }}"
        @if($decorative) aria-hidden="true" @endif
        class="brand-logo-light w-100 h-100 object-fit-contain"
    >
    <img
        src="{{ asset('images/logo-dark.png') }}"
        alt="{{ $decorative ? '' : 'Logo PBM LSM' }}"
        @if($decorative) aria-hidden="true" @endif
        class="brand-logo-dark w-100 h-100 object-fit-contain"
    >
</span>
