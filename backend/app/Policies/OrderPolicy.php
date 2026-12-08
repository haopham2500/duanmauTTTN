<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function view(User $user, Order $order): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $order->sales_id === (int) $user->id;
    }

    public function update(User $user, Order $order): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales') && (int) $order->sales_id === (int) $user->id;
    }
}
