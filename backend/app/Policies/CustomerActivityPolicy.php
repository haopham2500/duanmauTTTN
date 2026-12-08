<?php

namespace App\Policies;

use App\Models\CustomerActivity;
use App\Models\User;

class CustomerActivityPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function view(User $user, CustomerActivity $activity): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales')
            && ((int) $activity->user_id === (int) $user->id
                || (int) ($activity->customer?->assigned_to) === (int) $user->id);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function update(User $user, CustomerActivity $activity): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales')
            && ((int) $activity->user_id === (int) $user->id
                || (int) ($activity->customer?->assigned_to) === (int) $user->id);
    }

    public function delete(User $user, CustomerActivity $activity): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales')
            && ((int) $activity->user_id === (int) $user->id
                || (int) ($activity->customer?->assigned_to) === (int) $user->id);
    }
}
