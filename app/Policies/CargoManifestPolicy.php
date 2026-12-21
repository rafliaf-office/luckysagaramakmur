<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\CargoManifest;
use App\Models\User;

class CargoManifestPolicy
{
    public function before(User $user): ?bool
    {
        if ($user->role === UserRole::Superadmin) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, CargoManifest $manifest): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::DocOfficer]);
    }

    public function update(User $user, CargoManifest $manifest): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::DocOfficer]);
    }

    public function recordTally(User $user, CargoManifest $manifest): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::Tally]);
    }

    public function delete(User $user, CargoManifest $manifest): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::DocOfficer]);
    }
}
