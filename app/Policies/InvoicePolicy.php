<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Invoice;
use App\Models\User;

class InvoicePolicy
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
        return $user->hasAnyRole([UserRole::Finance, UserRole::AdminOps, UserRole::Customer]);
    }

    public function view(User $user, Invoice $invoice): bool
    {
        return $user->hasAnyRole([UserRole::Finance, UserRole::AdminOps, UserRole::Customer]);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole([UserRole::Finance]);
    }

    public function update(User $user, Invoice $invoice): bool
    {
        return $user->hasAnyRole([UserRole::Finance]);
    }

    public function approve(User $user, Invoice $invoice): bool
    {
        return $user->hasAnyRole([UserRole::Finance]);
    }

    public function delete(User $user, Invoice $invoice): bool
    {
        return $user->hasAnyRole([UserRole::Finance]);
    }
}
