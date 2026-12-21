<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\VoyageDocument;

class VoyageDocumentPolicy
{
    public function before(User $user): ?bool
    {
        if ($user->role === UserRole::Superadmin) {
            return true;
        }

        return null;
    }

    public function update(User $user, VoyageDocument $document): bool
    {
        return $user->hasAnyRole([UserRole::DocOfficer, UserRole::AdminOps]);
    }

    public function verify(User $user, VoyageDocument $document): bool
    {
        return $user->hasAnyRole([UserRole::DocOfficer]);
    }
}
