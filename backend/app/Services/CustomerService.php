<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class CustomerService
{
    public function listCustomers(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = Customer::query()
            ->with(['assignedSales:id,name,email,phone'])
            ->withCount([
                'activities',
                'opportunities',
                'orders',
                'activities as pending_follow_ups_count' => fn ($q) => $q
                    ->where('is_completed', false)
                    ->whereNotNull('next_follow_up_at'),
            ])
            ->latest();

        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where('assigned_to', $user->id);
        } elseif (! empty($filters['assigned_to'])) {
            $query->where('assigned_to', (int) $filters['assigned_to']);
        }

        if (! empty($filters['type']) && $filters['type'] !== 'all') {
            $query->where('type', $filters['type']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('company_name', 'like', "%{$search}%")
                    ->orWhere('tax_code', 'like', "%{$search}%")
                    ->orWhere('contact_person', 'like', "%{$search}%")
                    ->orWhere('contact_phone', 'like', "%{$search}%")
                    ->orWhere('contact_email', 'like', "%{$search}%");
            });
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function getCustomerDetail(User $user, int $id): Customer
    {
        $customer = Customer::with([
            'assignedSales:id,name,email,phone',
            'activities' => fn ($q) => $q->with('user:id,name,email')->latest(),
            'opportunities' => fn ($q) => $q->with('quotations')->latest(),
            'orders' => fn ($q) => $q->with('quotation:id,quote_code,version')->latest(),
        ])->findOrFail($id);

        Gate::forUser($user)->authorize('view', $customer);

        return $customer;
    }

    public function createCustomer(User $user, array $data): Customer
    {
        Gate::forUser($user)->authorize('create', Customer::class);

        $customer = Customer::create([
            'company_name' => $data['company_name'],
            'tax_code' => $data['tax_code'] ?? null,
            'address' => $data['address'] ?? null,
            'factory_scale' => $data['factory_scale'] ?? null,
            'contact_person' => $data['contact_person'],
            'contact_phone' => $data['contact_phone'],
            'contact_email' => $data['contact_email'] ?? null,
            'type' => $data['type'] ?? 'new',
            'assigned_to' => $user->id,
        ]);

        return $customer->load('assignedSales:id,name,email,phone');
    }

    public function updateCustomer(User $user, int $id, array $data): Customer
    {
        $customer = Customer::findOrFail($id);

        Gate::forUser($user)->authorize('update', $customer);

        $customer->update([
            'company_name' => $data['company_name'],
            'tax_code' => $data['tax_code'] ?? null,
            'address' => $data['address'] ?? null,
            'factory_scale' => $data['factory_scale'] ?? null,
            'contact_person' => $data['contact_person'],
            'contact_phone' => $data['contact_phone'],
            'contact_email' => $data['contact_email'] ?? null,
            'type' => $data['type'],
        ]);

        return $customer->load('assignedSales:id,name,email,phone');
    }

    public function deleteCustomer(User $user, int $id): void
    {
        $customer = Customer::findOrFail($id);

        Gate::forUser($user)->authorize('delete', $customer);

        $customer->delete();
    }

    public function summaryCounts(User $user): array
    {
        $query = Customer::query();
        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where('assigned_to', $user->id);
        }

        $counts = $query
            ->selectRaw('type, COUNT(*) as total')
            ->groupBy('type')
            ->pluck('total', 'type');

        return [
            'all' => (int) $counts->sum(),
            'new' => (int) ($counts['new'] ?? 0),
            'potential' => (int) ($counts['potential'] ?? 0),
            'loyal' => (int) ($counts['loyal'] ?? 0),
        ];
    }
}
