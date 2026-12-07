<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\AllocateCustomerRequest;
use App\Http\Requests\Customer\BulkAllocateCustomersRequest;
use App\Services\CustomerAllocationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerAllocationController extends Controller
{
    public function __construct(private readonly CustomerAllocationService $allocationService) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAnyRole(['admin', 'manager']), 403, 'Bạn không có quyền truy cập.');

        return response()->json([
            'customers' => $this->allocationService->listCustomers(
                $request->only(['search', 'allocation', 'assigned_to', 'type', 'per_page'])
            ),
            'summary' => $this->allocationService->getSummary(),
        ]);
    }

    public function assign(AllocateCustomerRequest $request, int $id): JsonResponse
    {
        $validated = $request->validated();

        $customer = $this->allocationService->assignCustomer(
            $id,
            $validated['assigned_to'] ?? null,
            (bool) ($validated['transfer_open_opportunities'] ?? false)
        );

        return response()->json([
            'message' => 'Phân bổ khách hàng thành công.',
            'data' => $customer,
        ]);
    }

    public function bulkAssign(BulkAllocateCustomersRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $count = $this->allocationService->bulkAssign(
            $validated['customer_ids'],
            (int) $validated['assigned_to'],
            (bool) ($validated['transfer_open_opportunities'] ?? false)
        );

        return response()->json([
            'message' => "Đã điều chuyển thành công {$count} khách hàng.",
            'updated_count' => $count,
        ]);
    }
}
