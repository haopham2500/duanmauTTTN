<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Quotation\RejectQuotationRequest;
use App\Models\Quotation;
use App\Services\QuotationApprovalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class QuotationApprovalController extends Controller
{
    public function __construct(private readonly QuotationApprovalService $approvalService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewApprovalQueue', Quotation::class);

        return response()->json([
            'quotations' => $this->approvalService->listQuotations(
                $request->only(['status', 'search', 'per_page'])
            ),
            'counts' => $this->approvalService->countByStatus(),
        ]);
    }

    public function show(int $id): JsonResponse
    {
        Gate::authorize('viewApprovalQueue', Quotation::class);

        return response()->json([
            'data' => $this->approvalService->getDetail($id),
        ]);
    }

    public function approve(Request $request, int $id): JsonResponse
    {
        Gate::authorize('approve', Quotation::class);

        $quotation = $this->approvalService->approve($id, $request->user());

        return response()->json([
            'message' => 'Đã phê duyệt báo giá thành công.',
            'data' => $quotation,
        ]);
    }

    public function reject(RejectQuotationRequest $request, int $id): JsonResponse
    {
        Gate::authorize('approve', Quotation::class);

        $quotation = $this->approvalService->reject(
            $id,
            $request->user(),
            $request->string('rejection_reason')->toString()
        );

        return response()->json([
            'message' => 'Đã từ chối báo giá và gửi thông báo cho Sales.',
            'data' => $quotation,
        ]);
    }
}
