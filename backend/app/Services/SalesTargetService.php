<?php

namespace App\Services;

use App\Models\Order;
use App\Models\SalesTarget;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class SalesTargetService
{
    public function getMonthlyKpiBoard(int $year, int $month): array
    {
        $salesUsers = User::role('sales')
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone']);

        $targets = SalesTarget::where('year', $year)
            ->where('month', $month)
            ->get()
            ->keyBy('user_id');

        $revenues = Order::query()
            ->selectRaw('sales_id, SUM(total_amount) as actual_revenue, COUNT(*) as order_count')
            ->where('status', '!=', 'cancelled')
            ->whereYear('confirmed_at', $year)
            ->whereMonth('confirmed_at', $month)
            ->groupBy('sales_id')
            ->get()
            ->keyBy('sales_id');

        $items = $salesUsers->map(function (User $sales) use ($targets, $revenues) {
            $targetRecord = $targets->get($sales->id);
            $revRecord = $revenues->get($sales->id);

            $targetAmount = (float) ($targetRecord?->target_amount ?? 0);
            $actualRevenue = (float) ($revRecord?->actual_revenue ?? 0);
            $orderCount = (int) ($revRecord?->order_count ?? 0);
            $attainment = $targetAmount > 0 ? round(($actualRevenue / $targetAmount) * 100, 1) : 0;

            return [
                'user_id' => $sales->id,
                'name' => $sales->name,
                'email' => $sales->email,
                'phone' => $sales->phone,
                'target_id' => $targetRecord?->id,
                'target_amount' => $targetAmount,
                'actual_revenue' => $actualRevenue,
                'order_count' => $orderCount,
                'attainment_percent' => $attainment,
            ];
        })->values();

        $totalTarget = (float) $items->sum('target_amount');
        $totalActual = (float) $items->sum('actual_revenue');

        return [
            'year' => $year,
            'month' => $month,
            'summary' => [
                'total_target' => $totalTarget,
                'total_actual' => $totalActual,
                'team_attainment_percent' => $totalTarget > 0 ? round(($totalActual / $totalTarget) * 100, 1) : 0,
            ],
            'items' => $items,
        ];
    }

    public function upsertTarget(int $userId, int $year, int $month, float $targetAmount): SalesTarget
    {
        return SalesTarget::updateOrCreate(
            ['user_id' => $userId, 'year' => $year, 'month' => $month],
            ['target_amount' => $targetAmount]
        )->load('user:id,name,email');
    }

    public function bulkUpsertTargets(int $year, int $month, array $targets): void
    {
        DB::transaction(function () use ($year, $month, $targets) {
            foreach ($targets as $item) {
                SalesTarget::updateOrCreate(
                    ['user_id' => $item['user_id'], 'year' => $year, 'month' => $month],
                    ['target_amount' => $item['target_amount']]
                );
            }
        });
    }
}
