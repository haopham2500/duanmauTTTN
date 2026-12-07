<?php

namespace App\Services;

use App\Models\Quotation;
use App\Models\User;
use App\Notifications\QuotationApprovalResultNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class QuotationApprovalService
{
    public function listQuotations(array $filters = []): LengthAwarePaginator
    {
        $query = Quotation::with([
            'opportunity.customer',
            'creator',
            'approver',
            'items.product',
        ])->latest();

        $status = $filters['status'] ?? 'pending_approval';
        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('quote_code', 'like', "%{$search}%")
                    ->orWhereHas('opportunity.customer', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%"))
                    ->orWhereHas('creator', fn ($uq) => $uq->where('name', 'like', "%{$search}%"));
            });
        }

        $paginator = $query->paginate((int) ($filters['per_page'] ?? 15));

        $paginator->getCollection()->transform(fn (Quotation $q) => $this->attachApprovalFlags($q));

        return $paginator;
    }

    public function getDetail(int $id): Quotation
    {
        $quotation = Quotation::with([
            'opportunity.customer',
            'creator',
            'approver',
            'items.product',
        ])->findOrFail($id);

        return $this->attachApprovalFlags($quotation);
    }

    public function approve(int $id, User $manager): Quotation
    {
        return DB::transaction(function () use ($id, $manager) {
            $quotation = Quotation::with(['creator', 'opportunity.customer'])->findOrFail($id);

            if ($quotation->status !== 'pending_approval') {
                throw new HttpException(422, 'Chỉ có thể phê duyệt báo giá đang ở trạng thái chờ duyệt.');
            }

            $quotation->update([
                'status' => 'approved',
                'approved_by' => $manager->id,
                'approved_at' => now(),
                'rejection_reason' => null,
            ]);

            if ($quotation->creator) {
                $quotation->creator->notify(new QuotationApprovalResultNotification($quotation, true, $manager->name));
            }

            return $this->attachApprovalFlags($quotation->load(['opportunity.customer', 'creator', 'approver', 'items.product']));
        });
    }

    public function reject(int $id, User $manager, string $reason): Quotation
    {
        return DB::transaction(function () use ($id, $manager, $reason) {
            $quotation = Quotation::with(['creator', 'opportunity.customer'])->findOrFail($id);

            if ($quotation->status !== 'pending_approval') {
                throw new HttpException(422, 'Chỉ có thể từ chối báo giá đang ở trạng thái chờ duyệt.');
            }

            $quotation->update([
                'status' => 'rejected',
                'approved_by' => $manager->id,
                'approved_at' => now(),
                'rejection_reason' => $reason,
            ]);

            if ($quotation->creator) {
                $quotation->creator->notify(new QuotationApprovalResultNotification($quotation, false, $manager->name));
            }

            return $this->attachApprovalFlags($quotation->load(['opportunity.customer', 'creator', 'approver', 'items.product']));
        });
    }

    public function countByStatus(): array
    {
        $counts = Quotation::query()
            ->selectRaw('status, COUNT(*) as total')
            ->whereIn('status', ['pending_approval', 'approved', 'rejected'])
            ->groupBy('status')
            ->pluck('total', 'status');

        return [
            'pending_approval' => (int) ($counts['pending_approval'] ?? 0),
            'approved' => (int) ($counts['approved'] ?? 0),
            'rejected' => (int) ($counts['rejected'] ?? 0),
        ];
    }

    private function attachApprovalFlags(Quotation $quotation): Quotation
    {
        $maxDiscount = (float) ($quotation->creator?->max_discount_percent ?? 5.00);
        $exceedsDiscount = (float) $quotation->discount_percent > $maxDiscount;

        $belowFloorItems = [];
        foreach ($quotation->items as $item) {
            $floorPrice = (float) ($item->product?->floor_price ?? 0);
            $isBelowFloor = $floorPrice > 0 && (float) $item->unit_price < $floorPrice;
            $item->setAttribute('is_below_floor', $isBelowFloor);
            if ($isBelowFloor) {
                $belowFloorItems[] = $item->product?->name ?? "SP #{$item->product_id}";
            }
        }

        $quotation->setAttribute('approval_flags', [
            'creator_max_discount' => $maxDiscount,
            'exceeds_discount_limit' => $exceedsDiscount,
            'has_below_floor_price' => count($belowFloorItems) > 0,
            'below_floor_products' => $belowFloorItems,
        ]);

        return $quotation;
    }
}
