<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Delivery;
use App\Models\User;

class DeliveryPolicy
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
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::Tally, UserRole::Security]);
    }

    public function view(User $user, Delivery $delivery): bool
    {
        return $user->hasAnyRole([
            UserRole::AdminOps,
            UserRole::Tally,
            UserRole::DocOfficer,
            UserRole::Security,
            UserRole::Customer,
        ]);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::Tally]);
    }

    public function gateAction(User $user, Delivery $delivery): bool
    {
        return $user->hasAnyRole([UserRole::Security, UserRole::AdminOps, UserRole::Tally]);
    }

    public function delete(User $user, Delivery $delivery): bool
    {
        return $user->hasAnyRole([UserRole::AdminOps, UserRole::Tally]);
    }
}
