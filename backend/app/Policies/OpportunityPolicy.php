<?php

namespace App\Policies;

use App\Models\Opportunity;
use App\Models\User;

class OpportunityPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function view(User $user, Opportunity $opportunity): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $opportunity->assigned_to === (int) $user->id;
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function update(User $user, Opportunity $opportunity): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $opportunity->assigned_to === (int) $user->id;
    }

    public function delete(User $user, Opportunity $opportunity): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $opportunity->assigned_to === (int) $user->id;
    }
}
