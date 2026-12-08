<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpKernel\Exception\HttpException;

class OpportunityService
{
    public const STAGES = ['lead', 'survey', 'quoted', 'negotiation', 'won', 'lost'];

    public function listOpportunities(User $user, array $filters = []): array
    {
        $query = Opportunity::with([
            'customer:id,company_name,contact_person,contact_phone,contact_email',
            'assignedSales:id,name,email',
            'quotations' => fn ($q) => $q->select('id', 'opportunity_id', 'quote_code', 'version', 'status', 'total_amount')->latest(),
        ])->latest();

        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where('assigned_to', $user->id);
        } elseif (! empty($filters['assigned_to'])) {
            $query->where('assigned_to', (int) $filters['assigned_to']);
        }

        if (! empty($filters['stage']) && $filters['stage'] !== 'all') {
            $query->where('stage', $filters['stage']);
        }

        if (! empty($filters['customer_id'])) {
            $query->where('customer_id', (int) $filters['customer_id']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%"));
            });
        }

        /** @var Collection<int, Opportunity> $items */
        $items = $query->get();

        $summary = [];
        foreach (self::STAGES as $stage) {
            $stageItems = $items->where('stage', $stage);
            $summary[$stage] = [
                'count' => $stageItems->count(),
                'value' => round((float) $stageItems->sum('expected_value'), 2),
            ];
        }

        return [
            'opportunities' => $items,
            'summary' => $summary,
        ];
    }

    public function getOpportunityDetail(User $user, int $id): Opportunity
    {
        $opportunity = Opportunity::with([
            'customer',
            'assignedSales:id,name,email,phone',
            'quotations' => fn ($q) => $q->with(['items.product', 'order'])->orderByDesc('version')->latest(),
        ])->findOrFail($id);

        Gate::forUser($user)->authorize('view', $opportunity);

        return $opportunity;
    }

    public function createOpportunity(User $user, array $data): Opportunity
    {
        Gate::forUser($user)->authorize('create', Opportunity::class);

        $customer = Customer::findOrFail((int) $data['customer_id']);
        Gate::forUser($user)->authorize('view', $customer);

        $stage = $data['stage'] ?? 'lead';
        $lostReason = $stage === 'lost' ? trim((string) ($data['lost_reason'] ?? '')) : null;

        if ($stage === 'lost' && $lostReason === '') {
            throw new HttpException(422, 'Bắt buộc nhập lý do thất bại khi chuyển sang Trượt đơn (Lost).');
        }

        return DB::transaction(function () use ($user, $customer, $data, $stage, $lostReason) {
            $opportunity = Opportunity::create([
                'code' => $this->generateUniqueCode(),
                'title' => $data['title'],
                'customer_id' => $customer->id,
                'assigned_to' => $user->id,
                'stage' => $stage,
                'expected_value' => $data['expected_value'],
                'expected_close_date' => $data['expected_close_date'] ?? null,
                'lost_reason' => $lostReason,
            ]);

            return $opportunity->load([
                'customer:id,company_name,contact_person,contact_phone',
                'assignedSales:id,name,email',
                'quotations',
            ]);
        });
    }

    public function updateOpportunity(User $user, int $id, array $data): Opportunity
    {
        $opportunity = Opportunity::findOrFail($id);
        Gate::forUser($user)->authorize('update', $opportunity);

        $customer = Customer::findOrFail((int) $data['customer_id']);
        Gate::forUser($user)->authorize('view', $customer);

        $stage = $data['stage'];
        $lostReason = $stage === 'lost' ? trim((string) ($data['lost_reason'] ?? '')) : null;

        if ($stage === 'lost' && $lostReason === '') {
            throw new HttpException(422, 'Bắt buộc nhập lý do thất bại khi chuyển sang Trượt đơn (Lost).');
        }

        $opportunity->update([
            'title' => $data['title'],
            'customer_id' => $customer->id,
            'stage' => $stage,
            'expected_value' => $data['expected_value'],
            'expected_close_date' => $data['expected_close_date'] ?? null,
            'lost_reason' => $lostReason,
        ]);

        return $opportunity->load([
            'customer:id,company_name,contact_person,contact_phone',
            'assignedSales:id,name,email',
            'quotations',
        ]);
    }

    public function updateStage(User $user, int $id, string $stage, ?string $lostReason = null): Opportunity
    {
        $opportunity = Opportunity::findOrFail($id);
        Gate::forUser($user)->authorize('update', $opportunity);

        $cleanReason = $stage === 'lost' ? trim((string) $lostReason) : null;
        if ($stage === 'lost' && $cleanReason === '') {
            throw new HttpException(422, 'Bắt buộc nhập lý do thất bại khi chuyển cơ hội sang Trượt đơn (Lost).');
        }

        $opportunity->update([
            'stage' => $stage,
            'lost_reason' => $cleanReason,
        ]);

        return $opportunity->load([
            'customer:id,company_name,contact_person,contact_phone',
            'assignedSales:id,name,email',
            'quotations',
        ]);
    }

    public function deleteOpportunity(User $user, int $id): void
    {
        $opportunity = Opportunity::findOrFail($id);
        Gate::forUser($user)->authorize('delete', $opportunity);

        $opportunity->delete();
    }

    private function generateUniqueCode(): string
    {
        $year = now()->format('Y');
        $prefix = "OPP-{$year}-";

        $lastCode = Opportunity::withTrashed()
            ->where('code', 'like', "{$prefix}%")
            ->orderByDesc('code')
            ->value('code');

        $nextNumber = 1;
        if ($lastCode) {
            $suffix = (int) substr($lastCode, strlen($prefix));
            $nextNumber = $suffix + 1;
        }

        return $prefix . str_pad((string) $nextNumber, 4, '0', STR_PAD_LEFT);
    }
}
