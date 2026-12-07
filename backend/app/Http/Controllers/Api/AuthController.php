<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function __construct(private readonly AuthService $authService) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->authService->attemptLogin(
            $request->string('email')->toString(),
            $request->string('password')->toString()
        );

        return response()->json([
            'message' => 'Đăng nhập thành công.',
            ...$result,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(
            $this->authService->getAuthenticatedProfile($request->user())
        );
    }

    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return response()->json([
            'message' => 'Đăng xuất thành công.',
        ]);
    }
}
