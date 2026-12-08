<?php

namespace App\Policies;

use App\Models\Customer;
use App\Models\User;

class CustomerPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function view(User $user, Customer $customer): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $customer->assigned_to === (int) $user->id;
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function update(User $user, Customer $customer): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $customer->assigned_to === (int) $user->id;
    }

    public function delete(User $user, Customer $customer): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $customer->assigned_to === (int) $user->id;
    }
}
