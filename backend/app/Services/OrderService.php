<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpKernel\Exception\HttpException;

class OrderService
{
    public function listOrders(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = Order::with([
            'quotation:id,quote_code,version,opportunity_id,discount_percent,vat_percent,subtotal,total_amount',
            'quotation.opportunity:id,code,title,stage',
            'quotation.items.product:id,sku,name,brand',
            'customer:id,company_name,contact_person,contact_phone',
            'sales:id,name,email',
        ])->latest('confirmed_at');

        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where('sales_id', $user->id);
        } elseif (! empty($filters['sales_id'])) {
            $query->where('sales_id', (int) $filters['sales_id']);
        }

        if (! empty($filters['status']) && $filters['status'] !== 'all') {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('order_code', 'like', "%{$search}%")
                    ->orWhereHas('quotation', fn ($qq) => $qq->where('quote_code', 'like', "%{$search}%"))
                    ->orWhereHas('customer', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%"));
            });
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function getOrderDetail(User $user, int $id): Order
    {
        $order = Order::with([
            'quotation.items.product',
            'quotation.opportunity',
            'customer',
            'sales:id,name,email,phone',
        ])->findOrFail($id);

        Gate::forUser($user)->authorize('view', $order);

        return $order;
    }

    public function convertFromQuotation(User $user, int $quotationId): Order
    {
        return DB::transaction(function () use ($user, $quotationId) {
            $quotation = Quotation::with(['opportunity.customer', 'order'])
                ->lockForUpdate()
                ->findOrFail($quotationId);

            if (! Gate::forUser($user)->allows('view', $quotation)) {
                throw new HttpException(403, 'Bạn không có quyền chốt đơn từ báo giá này.');
            }

            if (! Gate::forUser($user)->allows('convertToOrder', $quotation)) {
                throw new HttpException(422, 'Chỉ có thể chuyển báo giá sang đơn hàng khi trạng thái là Đã phê duyệt (approved) hoặc Đã gửi (sent).');
            }

            if ($quotation->order !== null) {
                throw new HttpException(422, 'Báo giá này đã được chuyển đổi thành đơn hàng trước đó.');
            }

            $opportunity = $quotation->opportunity;
            if (! $opportunity || ! $opportunity->customer_id) {
                throw new HttpException(422, 'Báo giá không liên kết với cơ hội hoặc khách hàng hợp lệ.');
            }

            $order = Order::create([
                'order_code' => $this->generateUniqueCode(),
                'quotation_id' => $quotation->id,
                'customer_id' => $opportunity->customer_id,
                'sales_id' => $opportunity->assigned_to ?: $user->id,
                'total_amount' => $quotation->total_amount,
                'status' => 'confirmed',
                'confirmed_at' => now(),
            ]);

            $quotation->update([
                'status' => 'accepted',
            ]);

            $opportunity->update([
                'stage' => 'won',
                'lost_reason' => null,
            ]);

            return $order->load([
                'quotation.items.product',
                'quotation.opportunity',
                'customer',
                'sales:id,name,email',
            ]);
        });
    }

    public function updateStatus(User $user, int $id, string $status): Order
    {
        $order = Order::findOrFail($id);
        Gate::forUser($user)->authorize('update', $order);

        $order->update(['status' => $status]);

        return $order->load([
            'quotation.items.product',
            'quotation.opportunity',
            'customer',
            'sales:id,name,email',
        ]);
    }

    public function summaryCounts(User $user): array
    {
        $query = Order::query();
        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where('sales_id', $user->id);
        }

        $rows = $query
            ->selectRaw('status, COUNT(*) as total, COALESCE(SUM(total_amount), 0) as revenue')
            ->groupBy('status')
            ->get()
            ->keyBy('status');

        $totalOrders = 0;
        $totalRevenue = 0.0;
        foreach (['confirmed', 'delivering', 'completed', 'cancelled'] as $st) {
            $totalOrders += (int) ($rows[$st]->total ?? 0);
            if ($st !== 'cancelled') {
                $totalRevenue += (float) ($rows[$st]->revenue ?? 0);
            }
        }

        return [
            'all' => $totalOrders,
            'confirmed' => (int) ($rows['confirmed']->total ?? 0),
            'delivering' => (int) ($rows['delivering']->total ?? 0),
            'completed' => (int) ($rows['completed']->total ?? 0),
            'cancelled' => (int) ($rows['cancelled']->total ?? 0),
            'total_revenue' => round($totalRevenue, 2),
        ];
    }

    private function generateUniqueCode(): string
    {
        $year = now()->format('Y');
        $prefix = "ORD-{$year}-";

        $lastCode = Order::query()
            ->where('order_code', 'like', "{$prefix}%")
            ->orderByDesc('order_code')
            ->value('order_code');

        $nextNumber = 1;
        if ($lastCode) {
            $suffix = (int) substr($lastCode, strlen($prefix));
            $nextNumber = $suffix + 1;
        }

        return $prefix . str_pad((string) $nextNumber, 4, '0', STR_PAD_LEFT);
    }
}
