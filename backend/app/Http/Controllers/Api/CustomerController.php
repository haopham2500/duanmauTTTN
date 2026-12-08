<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreCustomerRequest;
use App\Http\Requests\Customer\UpdateCustomerRequest;
use App\Models\Customer;
use App\Services\CustomerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class CustomerController extends Controller
{
    public function __construct(private readonly CustomerService $customerService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Customer::class);

        $user = $request->user();

        return response()->json([
            'customers' => $this->customerService->listCustomers(
                $user,
                $request->only(['search', 'type', 'assigned_to', 'per_page'])
            ),
            'counts' => $this->customerService->summaryCounts($user),
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        Gate::authorize('viewAny', Customer::class);

        return response()->json([
            'data' => $this->customerService->getCustomerDetail($request->user(), $id),
        ]);
    }

    public function store(StoreCustomerRequest $request): JsonResponse
    {
        Gate::authorize('create', Customer::class);

        $customer = $this->customerService->createCustomer($request->user(), $request->validated());

        return response()->json([
            'message' => 'Tạo hồ sơ khách hàng thành công.',
            'data' => $customer,
        ], 201);
    }

    public function update(UpdateCustomerRequest $request, int $id): JsonResponse
    {
        $customer = $this->customerService->updateCustomer($request->user(), $id, $request->validated());

        return response()->json([
            'message' => 'Cập nhật hồ sơ khách hàng thành công.',
            'data' => $customer,
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->customerService->deleteCustomer($request->user(), $id);

        return response()->json([
            'message' => 'Đã xóa hồ sơ khách hàng.',
        ]);
    }
}
