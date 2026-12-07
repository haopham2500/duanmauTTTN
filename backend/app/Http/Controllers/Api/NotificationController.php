<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AlertSchedulerService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(
        private readonly NotificationService $notificationService,
        private readonly AlertSchedulerService $alertSchedulerService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $onlyUnread = filter_var($request->input('unread_only', false), FILTER_VALIDATE_BOOLEAN);

        return response()->json(
            $this->notificationService->listForUser($request->user(), $onlyUnread)
        );
    }

    public function markRead(Request $request, string $id): JsonResponse
    {
        $this->notificationService->markAsRead($request->user(), $id);

        return response()->json(['message' => 'Đã đánh dấu đã đọc.']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $this->notificationService->markAllAsRead($request->user());

        return response()->json(['message' => 'Đã đánh dấu tất cả thông báo là đã đọc.']);
    }

    public function runAlertsNow(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAnyRole(['admin', 'manager']), 403, 'Chỉ Admin/Manager mới có thể chạy quét cảnh báo.');

        $result = $this->alertSchedulerService->runDailyAlerts();

        return response()->json([
            'message' => 'Đã chạy quét cảnh báo hệ thống thành công.',
            'data' => $result,
        ]);
    }
}
