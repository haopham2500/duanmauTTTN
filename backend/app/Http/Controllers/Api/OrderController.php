<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Order\UpdateOrderStatusRequest;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orderService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Order::class);

        $user = $request->user();

        return response()->json([
            'orders' => $this->orderService->listOrders(
                $user,
                $request->only(['status', 'search', 'sales_id', 'per_page'])
            ),
            'counts' => $this->orderService->summaryCounts($user),
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        Gate::authorize('viewAny', Order::class);

        return response()->json([
            'data' => $this->orderService->getOrderDetail($request->user(), $id),
        ]);
    }

    public function convertFromQuotation(Request $request, int $quotationId): JsonResponse
    {
        $order = $this->orderService->convertFromQuotation($request->user(), $quotationId);

        return response()->json([
            'message' => "Đã chốt đơn hàng {$order->order_code} thành công!",
            'data' => $order,
        ], 201);
    }

    public function updateStatus(UpdateOrderStatusRequest $request, int $id): JsonResponse
    {
        $order = $this->orderService->updateStatus(
            $request->user(),
            $id,
            $request->string('status')->toString()
        );

        return response()->json([
            'message' => 'Đã cập nhật trạng thái đơn hàng.',
            'data' => $order,
        ]);
    }
}
