<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpKernel\Exception\HttpException;

class UserService
{
    public function listUsers(array $filters = []): LengthAwarePaginator
    {
        $query = User::with('roles')->latest();

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (! empty($filters['role'])) {
            $query->role($filters['role']);
        }

        if (isset($filters['is_active']) && $filters['is_active'] !== '') {
            $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function listActiveSales(): Collection
    {
        return User::role('sales')
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone', 'max_discount_percent']);
    }

    public function listRolesWithPermissions(): Collection
    {
        return Role::with('permissions')->orderBy('id')->get()->map(fn (Role $role) => [
            'id' => $role->id,
            'name' => $role->name,
            'permissions' => $role->permissions->pluck('name')->values()->all(),
        ]);
    }

    public function createUser(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'phone' => $data['phone'] ?? null,
                'max_discount_percent' => $data['max_discount_percent'] ?? 5.00,
                'is_active' => $data['is_active'] ?? true,
            ]);

            $user->syncRoles([$data['role']]);

            return $user->load('roles');
        });
    }

    public function updateUser(int $id, array $data, User $actor): User
    {
        return DB::transaction(function () use ($id, $data, $actor) {
            $user = User::findOrFail($id);

            if ($user->id === $actor->id && isset($data['is_active']) && ! $data['is_active']) {
                throw new HttpException(422, 'Không thể tự khóa tài khoản đang đăng nhập.');
            }

            $payload = [
                'name' => $data['name'] ?? $user->name,
                'email' => $data['email'] ?? $user->email,
                'phone' => array_key_exists('phone', $data) ? $data['phone'] : $user->phone,
                'max_discount_percent' => $data['max_discount_percent'] ?? $user->max_discount_percent,
                'is_active' => array_key_exists('is_active', $data) ? $data['is_active'] : $user->is_active,
            ];

            if (! empty($data['password'])) {
                $payload['password'] = Hash::make($data['password']);
            }

            $user->update($payload);

            if (! empty($data['role'])) {
                if ($user->id === $actor->id && $data['role'] !== 'admin') {
                    throw new HttpException(422, 'Không thể tự hạ quyền Admin của chính mình.');
                }
                $user->syncRoles([$data['role']]);
            }

            if (! $user->is_active) {
                $user->tokens()->delete();
            }

            return $user->load('roles');
        });
    }

    public function toggleActive(int $id, User $actor): User
    {
        $user = User::findOrFail($id);

        if ($user->id === $actor->id) {
            throw new HttpException(422, 'Không thể tự khóa tài khoản đang đăng nhập.');
        }

        $user->update(['is_active' => ! $user->is_active]);

        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        return $user->load('roles');
    }
}
