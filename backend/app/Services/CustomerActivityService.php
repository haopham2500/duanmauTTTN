<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\CustomerActivity;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Gate;

class CustomerActivityService
{
    public function listByCustomer(User $user, int $customerId): Collection
    {
        $customer = Customer::findOrFail($customerId);
        Gate::forUser($user)->authorize('view', $customer);

        return CustomerActivity::with(['user:id,name,email'])
            ->where('customer_id', $customer->id)
            ->latest()
            ->get();
    }

    public function listUpcomingFollowUps(User $user, int $limit = 15): Collection
    {
        $query = CustomerActivity::with([
            'customer:id,company_name,contact_person,contact_phone,assigned_to',
            'user:id,name,email',
        ])
            ->where('is_completed', false)
            ->whereNotNull('next_follow_up_at')
            ->orderBy('next_follow_up_at');

        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                    ->orWhereHas('customer', fn ($cq) => $cq->where('assigned_to', $user->id));
            });
        }

        return $query->limit($limit)->get();
    }

    public function createActivity(User $user, int $customerId, array $data): CustomerActivity
    {
        $customer = Customer::findOrFail($customerId);
        Gate::forUser($user)->authorize('view', $customer);

        $activity = CustomerActivity::create([
            'customer_id' => $customer->id,
            'user_id' => $user->id,
            'activity_type' => $data['activity_type'],
            'notes' => $data['notes'],
            'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
            'is_completed' => (bool) ($data['is_completed'] ?? false),
        ]);

        return $activity->load(['user:id,name,email', 'customer:id,company_name']);
    }

    public function updateActivity(User $user, int $id, array $data): CustomerActivity
    {
        $activity = CustomerActivity::with('customer')->findOrFail($id);
        Gate::forUser($user)->authorize('update', $activity);

        $activity->update([
            'activity_type' => $data['activity_type'],
            'notes' => $data['notes'],
            'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
            'is_completed' => array_key_exists('is_completed', $data)
                ? (bool) $data['is_completed']
                : $activity->is_completed,
        ]);

        return $activity->load(['user:id,name,email', 'customer:id,company_name']);
    }

    public function toggleComplete(User $user, int $id): CustomerActivity
    {
        $activity = CustomerActivity::with('customer')->findOrFail($id);
        Gate::forUser($user)->authorize('update', $activity);

        $activity->update([
            'is_completed' => ! $activity->is_completed,
        ]);

        return $activity->load(['user:id,name,email', 'customer:id,company_name']);
    }

    public function deleteActivity(User $user, int $id): void
    {
        $activity = CustomerActivity::with('customer')->findOrFail($id);
        Gate::forUser($user)->authorize('delete', $activity);

        $activity->delete();
    }
}
