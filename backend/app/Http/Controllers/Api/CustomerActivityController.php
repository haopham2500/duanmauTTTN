<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerActivity\StoreCustomerActivityRequest;
use App\Http\Requests\CustomerActivity\UpdateCustomerActivityRequest;
use App\Models\CustomerActivity;
use App\Services\CustomerActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class CustomerActivityController extends Controller
{
    public function __construct(private readonly CustomerActivityService $activityService) {}

    public function indexByCustomer(Request $request, int $customerId): JsonResponse
    {
        Gate::authorize('viewAny', CustomerActivity::class);

        return response()->json([
            'data' => $this->activityService->listByCustomer($request->user(), $customerId),
        ]);
    }

    public function upcomingFollowUps(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', CustomerActivity::class);

        return response()->json([
            'data' => $this->activityService->listUpcomingFollowUps(
                $request->user(),
                (int) $request->input('limit', 15)
            ),
        ]);
    }

    public function store(StoreCustomerActivityRequest $request, int $customerId): JsonResponse
    {
        Gate::authorize('create', CustomerActivity::class);

        $activity = $this->activityService->createActivity(
            $request->user(),
            $customerId,
            $request->validated()
        );

        return response()->json([
            'message' => 'Đã ghi nhận lịch sử tương tác.',
            'data' => $activity,
        ], 201);
    }

    public function update(UpdateCustomerActivityRequest $request, int $id): JsonResponse
    {
        $activity = $this->activityService->updateActivity(
            $request->user(),
            $id,
            $request->validated()
        );

        return response()->json([
            'message' => 'Cập nhật tương tác thành công.',
            'data' => $activity,
        ]);
    }

    public function toggleComplete(Request $request, int $id): JsonResponse
    {
        $activity = $this->activityService->toggleComplete($request->user(), $id);

        return response()->json([
            'message' => $activity->is_completed
                ? 'Đã đánh dấu hoàn thành lịch chăm sóc.'
                : 'Đã mở lại lịch chăm sóc.',
            'data' => $activity,
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->activityService->deleteActivity($request->user(), $id);

        return response()->json([
            'message' => 'Đã xóa lịch sử tương tác.',
        ]);
    }
}
