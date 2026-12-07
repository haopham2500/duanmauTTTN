<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class UserController extends Controller
{
    public function __construct(private readonly UserService $userService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        return response()->json(
            $this->userService->listUsers($request->only(['search', 'role', 'is_active', 'per_page']))
        );
    }

    public function salesList(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasAnyRole(['admin', 'manager']), 403, 'Bạn không có quyền truy cập.');

        return response()->json([
            'data' => $this->userService->listActiveSales(),
        ]);
    }

    public function roles(): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        return response()->json([
            'data' => $this->userService->listRolesWithPermissions(),
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        Gate::authorize('create', User::class);

        $user = $this->userService->createUser($request->validated());

        return response()->json([
            'message' => 'Tạo tài khoản nhân sự thành công.',
            'data' => $user,
        ], 201);
    }

    public function update(UpdateUserRequest $request, int $id): JsonResponse
    {
        Gate::authorize('update', User::class);

        $user = $this->userService->updateUser($id, $request->validated(), $request->user());

        return response()->json([
            'message' => 'Cập nhật nhân sự thành công.',
            'data' => $user,
        ]);
    }

    public function toggleActive(Request $request, int $id): JsonResponse
    {
        Gate::authorize('update', User::class);

        $user = $this->userService->toggleActive($id, $request->user());

        return response()->json([
            'message' => $user->is_active ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.',
            'data' => $user,
        ]);
    }
}
