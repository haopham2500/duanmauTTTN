<?php

namespace App\Policies;

use App\Models\User;

class QuotationPolicy
{
    public function viewApprovalQueue(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager']);
    }

    public function approve(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager']);
    }
}
