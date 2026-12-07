<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class CustomerAllocationService
{
    public function listCustomers(array $filters = []): LengthAwarePaginator
    {
        $query = Customer::with('assignedSales:id,name,email,phone')
            ->withCount(['opportunities', 'orders'])
            ->latest();

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('company_name', 'like', "%{$search}%")
                    ->orWhere('tax_code', 'like', "%{$search}%")
                    ->orWhere('contact_person', 'like', "%{$search}%")
                    ->orWhere('contact_phone', 'like', "%{$search}%");
            });
        }

        if (($filters['allocation'] ?? '') === 'unassigned') {
            $query->whereNull('assigned_to');
        } elseif (($filters['allocation'] ?? '') === 'assigned') {
            $query->whereNotNull('assigned_to');
        }

        if (! empty($filters['assigned_to'])) {
            $query->where('assigned_to', (int) $filters['assigned_to']);
        }

        if (! empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function getSummary(): array
    {
        $total = Customer::count();
        $unassigned = Customer::whereNull('assigned_to')->count();

        return [
            'total' => $total,
            'unassigned' => $unassigned,
            'assigned' => $total - $unassigned,
        ];
    }

    public function assignCustomer(int $customerId, ?int $salesUserId, bool $transferOpenOpportunities = false): Customer
    {
        return DB::transaction(function () use ($customerId, $salesUserId, $transferOpenOpportunities) {
            $customer = Customer::findOrFail($customerId);

            if ($salesUserId !== null) {
                $this->ensureValidActiveSales($salesUserId);
            }

            $customer->update(['assigned_to' => $salesUserId]);

            if ($transferOpenOpportunities && $salesUserId !== null) {
                Opportunity::where('customer_id', $customer->id)
                    ->whereNotIn('stage', ['won', 'lost'])
                    ->update(['assigned_to' => $salesUserId]);
            }

            return $customer->load('assignedSales:id,name,email,phone');
        });
    }

    public function bulkAssign(array $customerIds, int $salesUserId, bool $transferOpenOpportunities = false): int
    {
        return DB::transaction(function () use ($customerIds, $salesUserId, $transferOpenOpportunities) {
            $this->ensureValidActiveSales($salesUserId);

            $updated = Customer::whereIn('id', $customerIds)
                ->update(['assigned_to' => $salesUserId]);

            if ($transferOpenOpportunities) {
                Opportunity::whereIn('customer_id', $customerIds)
                    ->whereNotIn('stage', ['won', 'lost'])
                    ->update(['assigned_to' => $salesUserId]);
            }

            return $updated;
        });
    }

    private function ensureValidActiveSales(int $salesUserId): User
    {
        $sales = User::findOrFail($salesUserId);

        if (! $sales->is_active) {
            throw new HttpException(422, 'Nhân viên được chọn hiện đang bị khóa tài khoản.');
        }

        if (! $sales->hasAnyRole(['sales', 'manager'])) {
            throw new HttpException(422, 'Chỉ có thể phân bổ khách hàng cho nhân viên Sales hoặc Manager.');
        }

        return $sales;
    }
}
