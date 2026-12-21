<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\Voyage;

class VoyagePolicy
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

    public function view(User $user, Voyage $voyage): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps]);
    }

    public function update(User $user, Voyage $voyage): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps]);
    }

    public function delete(User $user, Voyage $voyage): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps]);
    }

    public function restore(User $user, Voyage $voyage): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps]);
    }

    public function forceDelete(User $user, Voyage $voyage): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps]);
    }
}
