<?php

namespace App\Policies;

use App\Models\Quotation;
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

    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function view(User $user, Quotation $quotation): bool
    {
        return $this->ownsQuotation($user, $quotation);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'sales']);
    }

    public function update(User $user, Quotation $quotation): bool
    {
        return $this->ownsQuotation($user, $quotation);
    }

    public function delete(User $user, Quotation $quotation): bool
    {
        return $this->ownsQuotation($user, $quotation);
    }

    public function createVersion(User $user, Quotation $quotation): bool
    {
        return $this->ownsQuotation($user, $quotation);
    }

    public function exportPdf(User $user, Quotation $quotation): bool
    {
        if (! $this->ownsQuotation($user, $quotation)) {
            return false;
        }

        return in_array($quotation->status, ['approved', 'sent'], true);
    }

    public function sendEmail(User $user, Quotation $quotation): bool
    {
        if (! $this->ownsQuotation($user, $quotation)) {
            return false;
        }

        return in_array($quotation->status, ['approved', 'sent'], true);
    }

    public function convertToOrder(User $user, Quotation $quotation): bool
    {
        if (! $this->ownsQuotation($user, $quotation)) {
            return false;
        }

        return in_array($quotation->status, ['approved', 'sent'], true);
    }

    private function ownsQuotation(User $user, Quotation $quotation): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        return $user->hasRole('sales')
            && ((int) $quotation->created_by === (int) $user->id
                || (int) ($quotation->opportunity?->assigned_to) === (int) $user->id);
    }
}
