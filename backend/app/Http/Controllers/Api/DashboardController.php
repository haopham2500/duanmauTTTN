<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private readonly DashboardService $dashboardService) {}

    public function overview(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAnyRole(['admin', 'manager']), 403, 'Bạn không có quyền truy cập.');

        $year = (int) $request->input('year', now()->year);
        $monthParam = $request->input('month');
        $month = ($monthParam !== null && $monthParam !== '' && $monthParam !== 'all')
            ? (int) $monthParam
            : null;

        return response()->json(
            $this->dashboardService->getOverview($year, $month)
        );
    }
}
