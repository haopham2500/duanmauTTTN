<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SalesTarget\UpsertSalesTargetRequest;
use App\Services\SalesTargetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalesTargetController extends Controller
{
    public function __construct(private readonly SalesTargetService $salesTargetService) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAnyRole(['admin', 'manager']), 403, 'Bạn không có quyền truy cập.');

        $year = (int) $request->input('year', now()->year);
        $month = (int) $request->input('month', now()->month);

        return response()->json(
            $this->salesTargetService->getMonthlyKpiBoard($year, $month)
        );
    }

    public function bulkUpsert(UpsertSalesTargetRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $this->salesTargetService->bulkUpsertTargets(
            (int) $validated['year'],
            (int) $validated['month'],
            $validated['targets']
        );

        return response()->json([
            'message' => 'Lưu chỉ tiêu KPI thành công.',
            'data' => $this->salesTargetService->getMonthlyKpiBoard(
                (int) $validated['year'],
                (int) $validated['month']
            ),
        ]);
    }
}
