<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TeamPipelineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeamPipelineController extends Controller
{
    public function __construct(private readonly TeamPipelineService $pipelineService) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAnyRole(['admin', 'manager']), 403, 'Bạn không có quyền truy cập.');

        return response()->json(
            $this->pipelineService->getTeamPipeline(
                $request->only(['assigned_to', 'stage', 'search', 'from_date', 'to_date'])
            )
        );
    }
}
