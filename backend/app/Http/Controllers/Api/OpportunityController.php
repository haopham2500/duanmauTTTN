<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Opportunity\StoreOpportunityRequest;
use App\Http\Requests\Opportunity\UpdateOpportunityRequest;
use App\Http\Requests\Opportunity\UpdateOpportunityStageRequest;
use App\Models\Opportunity;
use App\Services\OpportunityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class OpportunityController extends Controller
{
    public function __construct(private readonly OpportunityService $opportunityService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Opportunity::class);

        return response()->json(
            $this->opportunityService->listOpportunities(
                $request->user(),
                $request->only(['search', 'stage', 'customer_id', 'assigned_to'])
            )
        );
    }

    public function show(Request $request, int $id): JsonResponse
    {
        Gate::authorize('viewAny', Opportunity::class);

        return response()->json([
            'data' => $this->opportunityService->getOpportunityDetail($request->user(), $id),
        ]);
    }

    public function store(StoreOpportunityRequest $request): JsonResponse
    {
        Gate::authorize('create', Opportunity::class);

        $opportunity = $this->opportunityService->createOpportunity($request->user(), $request->validated());

        return response()->json([
            'message' => 'Tạo cơ hội bán hàng thành công.',
            'data' => $opportunity,
        ], 201);
    }

    public function update(UpdateOpportunityRequest $request, int $id): JsonResponse
    {
        $opportunity = $this->opportunityService->updateOpportunity($request->user(), $id, $request->validated());

        return response()->json([
            'message' => 'Cập nhật cơ hội bán hàng thành công.',
            'data' => $opportunity,
        ]);
    }

    public function updateStage(UpdateOpportunityStageRequest $request, int $id): JsonResponse
    {
        $validated = $request->validated();

        $opportunity = $this->opportunityService->updateStage(
            $request->user(),
            $id,
            $validated['stage'],
            $validated['lost_reason'] ?? null
        );

        return response()->json([
            'message' => 'Đã cập nhật giai đoạn cơ hội bán hàng.',
            'data' => $opportunity,
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->opportunityService->deleteOpportunity($request->user(), $id);

        return response()->json([
            'message' => 'Đã xóa cơ hội bán hàng.',
        ]);
    }
}
