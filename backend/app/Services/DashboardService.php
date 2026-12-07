<?php

namespace App\Services;

use App\Models\Opportunity;
use App\Models\Order;
use App\Models\Quotation;
use App\Models\SalesTarget;
use App\Models\User;

class DashboardService
{
    public function getOverview(int $year, ?int $month = null): array
    {
        // 1. Revenue & KPI summary
        $orderQuery = Order::where('status', '!=', 'cancelled')->whereYear('confirmed_at', $year);
        $targetAmountQuery = SalesTarget::where('year', $year);

        if ($month !== null) {
            $orderQuery->whereMonth('confirmed_at', $month);
            $targetAmountQuery->where('month', $month);
        }

        $actualRevenue = (float) $orderQuery->sum('total_amount');
        $ordersCount = (int) $orderQuery->count();
        $kpiTarget = (float) $targetAmountQuery->sum('target_amount');
        $kpiAttainment = $kpiTarget > 0 ? round(($actualRevenue / $kpiTarget) * 100, 1) : 0;

        // 2. Conversion Rate (Opportunities)
        $oppQuery = Opportunity::whereYear('created_at', $year);
        if ($month !== null) {
            $oppQuery->whereMonth('created_at', $month);
        }
        $totalOpps = (int) (clone $oppQuery)->count();
        $wonOpps = (int) (clone $oppQuery)->where('stage', 'won')->count();
        $lostOpps = (int) (clone $oppQuery)->where('stage', 'lost')->count();
        $conversionRate = $totalOpps > 0 ? round(($wonOpps / $totalOpps) * 100, 1) : 0;

        $pendingApprovals = Quotation::where('status', 'pending_approval')->count();

        // 3. Monthly Revenue vs KPI Chart (12 months of $year — driver-agnostic)
        $yearOrders = Order::query()
            ->where('status', '!=', 'cancelled')
            ->whereYear('confirmed_at', $year)
            ->get(['confirmed_at', 'total_amount']);

        $monthlyOrders = [];
        foreach ($yearOrders as $ord) {
            $m = (int) $ord->confirmed_at->format('n');
            $monthlyOrders[$m] = ($monthlyOrders[$m] ?? 0) + (float) $ord->total_amount;
        }

        $monthlyTargets = SalesTarget::query()
            ->selectRaw('month as m, SUM(target_amount) as target')
            ->where('year', $year)
            ->groupBy('month')
            ->pluck('target', 'm');

        $monthlyChart = [];
        for ($m = 1; $m <= 12; $m++) {
            $monthlyChart[] = [
                'month' => "T{$m}",
                'month_number' => $m,
                'revenue' => (float) ($monthlyOrders[$m] ?? 0),
                'target' => (float) ($monthlyTargets[$m] ?? 0),
            ];
        }

        // 4. Sales Ranking Leaderboard (active sales + any inactive sales with orders in period)
        $salesOrders = Order::query()
            ->selectRaw('sales_id, SUM(total_amount) as revenue, COUNT(*) as won_orders')
            ->where('status', '!=', 'cancelled')
            ->whereYear('confirmed_at', $year)
            ->when($month !== null, fn ($q) => $q->whereMonth('confirmed_at', $month))
            ->groupBy('sales_id')
            ->get()
            ->keyBy('sales_id');

        $salesUsers = User::role('sales')
            ->where(function ($q) use ($salesOrders) {
                $q->where('is_active', true)
                    ->orWhereIn('id', $salesOrders->keys()->all());
            })
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        $salesTargets = SalesTarget::query()
            ->selectRaw('user_id, SUM(target_amount) as target')
            ->where('year', $year)
            ->when($month !== null, fn ($q) => $q->where('month', $month))
            ->groupBy('user_id')
            ->pluck('target', 'user_id');

        $salesOpps = Opportunity::query()
            ->selectRaw("assigned_to, COUNT(*) as total_opps, SUM(CASE WHEN stage = 'won' THEN 1 ELSE 0 END) as won_opps")
            ->whereYear('created_at', $year)
            ->when($month !== null, fn ($q) => $q->whereMonth('created_at', $month))
            ->groupBy('assigned_to')
            ->get()
            ->keyBy('assigned_to');

        $ranking = $salesUsers->map(function (User $u) use ($salesOrders, $salesTargets, $salesOpps) {
            $rev = (float) ($salesOrders->get($u->id)?->revenue ?? 0);
            $wonOrders = (int) ($salesOrders->get($u->id)?->won_orders ?? 0);
            $target = (float) ($salesTargets[$u->id] ?? 0);
            $totalO = (int) ($salesOpps->get($u->id)?->total_opps ?? 0);
            $wonO = (int) ($salesOpps->get($u->id)?->won_opps ?? 0);

            return [
                'user_id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'revenue' => $rev,
                'target' => $target,
                'kpi_percent' => $target > 0 ? round(($rev / $target) * 100, 1) : 0,
                'won_orders' => $wonOrders,
                'conversion_rate' => $totalO > 0 ? round(($wonO / $totalO) * 100, 1) : 0,
            ];
        })->sortByDesc('revenue')->values();

        // 5. Lost Reasons Breakdown
        $lostReasons = Opportunity::query()
            ->selectRaw("COALESCE(NULLIF(TRIM(lost_reason), ''), 'Không ghi rõ lý do') as reason, COUNT(*) as count, SUM(expected_value) as lost_value")
            ->where('stage', 'lost')
            ->whereYear('created_at', $year)
            ->when($month !== null, fn ($q) => $q->whereMonth('created_at', $month))
            ->groupByRaw("COALESCE(NULLIF(TRIM(lost_reason), ''), 'Không ghi rõ lý do')")
            ->orderByDesc('count')
            ->get()
            ->map(fn ($r) => [
                'reason' => $r->reason,
                'count' => (int) $r->count,
                'lost_value' => (float) $r->lost_value,
            ]);

        return [
            'period' => ['year' => $year, 'month' => $month],
            'kpi_cards' => [
                'actual_revenue' => $actualRevenue,
                'kpi_target' => $kpiTarget,
                'kpi_attainment_percent' => $kpiAttainment,
                'orders_count' => $ordersCount,
                'conversion_rate' => $conversionRate,
                'total_opportunities' => $totalOpps,
                'won_opportunities' => $wonOpps,
                'lost_opportunities' => $lostOpps,
                'pending_approvals' => $pendingApprovals,
            ],
            'monthly_revenue_vs_kpi' => $monthlyChart,
            'sales_ranking' => $ranking,
            'lost_reasons' => $lostReasons,
        ];
    }
}
