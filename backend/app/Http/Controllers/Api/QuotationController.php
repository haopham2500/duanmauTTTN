<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Quotation\SendQuotationEmailRequest;
use App\Http\Requests\Quotation\StoreQuotationRequest;
use App\Http\Requests\Quotation\UpdateQuotationRequest;
use App\Models\Quotation;
use App\Services\QuotationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class QuotationController extends Controller
{
    public function __construct(private readonly QuotationService $quotationService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Quotation::class);

        $user = $request->user();

        return response()->json([
            'quotations' => $this->quotationService->listQuotations(
                $user,
                $request->only(['status', 'opportunity_id', 'search', 'per_page'])
            ),
            'counts' => $this->quotationService->summaryCounts($user),
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        Gate::authorize('viewAny', Quotation::class);

        return response()->json(
            $this->quotationService->getDetail($request->user(), $id)
        );
    }

    public function store(StoreQuotationRequest $request): JsonResponse
    {
        Gate::authorize('create', Quotation::class);

        $quotation = $this->quotationService->createQuotation($request->user(), $request->validated());

        $message = match ($quotation->status) {
            'pending_approval' => 'Báo giá đã được lập và gửi Manager phê duyệt chiết khấu / giá sàn.',
            'approved' => 'Báo giá đã được lập và tự động phê duyệt (trong hạn mức).',
            default => 'Đã lưu bản nháp báo giá.',
        };

        return response()->json([
            'message' => $message,
            'data' => $quotation,
        ], 201);
    }

    public function update(UpdateQuotationRequest $request, int $id): JsonResponse
    {
        $quotation = $this->quotationService->updateQuotation($request->user(), $id, $request->validated());

        $message = match ($quotation->status) {
            'pending_approval' => 'Đã cập nhật báo giá và gửi Manager phê duyệt.',
            'approved' => 'Đã cập nhật và tự động phê duyệt báo giá.',
            default => 'Đã lưu bản nháp báo giá.',
        };

        return response()->json([
            'message' => $message,
            'data' => $quotation,
        ]);
    }

    public function createNewVersion(Request $request, int $id): JsonResponse
    {
        $newQuotation = $this->quotationService->createNewVersion($request->user(), $id);

        return response()->json([
            'message' => "Đã tạo phiên bản mới {$newQuotation->quote_code} (v{$newQuotation->version}).",
            'data' => $newQuotation,
        ], 201);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->quotationService->deleteQuotation($request->user(), $id);

        return response()->json([
            'message' => 'Đã xóa báo giá.',
        ]);
    }

    public function exportPdf(Request $request, int $id): Response
    {
        $pdf = $this->quotationService->generatePdf($request->user(), $id);

        return response($pdf['binary'], 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $pdf['filename'] . '"',
        ]);
    }

    public function sendEmail(SendQuotationEmailRequest $request, int $id): JsonResponse
    {
        $quotation = $this->quotationService->sendEmail($request->user(), $id, $request->validated());

        return response()->json([
            'message' => 'Đã đưa email báo giá kèm PDF vào hàng đợi (Queue) và chuyển trạng thái Đã gửi khách.',
            'data' => $quotation,
        ]);
    }
}
