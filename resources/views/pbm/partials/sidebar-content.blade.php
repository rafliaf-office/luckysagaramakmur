<div class="d-flex align-items-center gap-2 px-2 pb-3 mb-3 border-bottom">
    @include('pbm.partials.brand-logo', ['size' => 'md'])
    <div class="min-w-0">
        <div class="fw-bold lh-sm text-truncate">PBM LSM</div>
        <small class="text-body-secondary text-truncate d-block">Stevedoring System</small>
    </div>
</div>

<nav aria-label="Navigasi utama" class="flex-grow-1 overflow-auto">
    <ul class="list-unstyled d-flex flex-column gap-1 mb-0">
        @foreach($navLinks as $item)
            @if($item['roles'] === null || $user?->hasAnyRole($item['roles']))
                @php $isActive = request()->routeIs($item['pattern']); @endphp
                <li>
                    <a
                        href="{{ route($item['route']) }}"
                        class="pbm-nav-link {{ $isActive ? 'active' : '' }}"
                        @if($isActive) aria-current="page" @endif
                    >
                        <i class="bi {{ $item['icon'] }}" aria-hidden="true"></i>
                        <span>{{ $item['label'] }}</span>
                    </a>
                </li>
            @endif
        @endforeach
        <li class="mt-2 pt-2 border-top">
            <a
                href="{{ route('profile.password') }}"
                class="pbm-nav-link {{ request()->routeIs('profile.password') ? 'active' : '' }}"
                @if(request()->routeIs('profile.password')) aria-current="page" @endif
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
            {{ strtoupper(substr((string) ($user?->name ?? 'U'), 0, 2)) }}
        </span>
        <div class="small lh-sm text-truncate">
            <div class="fw-semibold text-truncate">{{ $user?->name }}</div>
            <div class="text-body-secondary text-truncate">{{ $role?->label() }}</div>
        </div>
    </div>

    <form action="{{ route('logout') }}" method="POST">
        @csrf
        <button type="submit" class="btn btn-outline-danger btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
            <span>Keluar</span>
        </button>
    </form>
</div>
