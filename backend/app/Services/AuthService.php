<?php

namespace App\Services;

use App\Models\Quotation;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpKernel\Exception\HttpException;

class AuthService
{
    public function attemptLogin(string $email, string $password): array
    {
        $user = User::with(['roles', 'permissions'])->where('email', $email)->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw new HttpException(422, 'Email hoặc mật khẩu không chính xác.');
        }

        if (! $user->is_active) {
            throw new HttpException(403, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên.');
        }

        $token = $user->createToken('spa-auth-token')->plainTextToken;

        return [
            'token' => $token,
            'user' => $this->formatUser($user),
        ];
    }

    public function getAuthenticatedProfile(User $user): array
    {
        $user->loadMissing(['roles', 'permissions']);

        return [
            'user' => $this->formatUser($user),
            'meta' => [
                'pending_approvals_count' => $user->hasAnyRole(['admin', 'manager'])
                    ? Quotation::where('status', 'pending_approval')->count()
                    : 0,
                'unread_notifications_count' => $user->unreadNotifications()->count(),
            ],
        ];
    }

    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
    }

    public function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'max_discount_percent' => (float) $user->max_discount_percent,
            'is_active' => $user->is_active,
            'roles' => $user->getRoleNames()->values()->all(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values()->all(),
        ];
    }
}
