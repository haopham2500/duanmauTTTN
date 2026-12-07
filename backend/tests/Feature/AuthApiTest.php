<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_login_fetch_me_and_logout(): void
    {
        $this->seed(RolePermissionSeeder::class);

        $admin = User::factory()->create([
            'email' => 'admin@sewcrm.vn',
            'password' => Hash::make('password123'),
            'is_active' => true,
            'max_discount_percent' => 20.00,
        ]);
        $admin->assignRole('admin');

        $login = $this->postJson('/api/login', [
            'email' => 'admin@sewcrm.vn',
            'password' => 'password123',
        ]);

        $login->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'roles', 'permissions']]);

        $token = $login->json('token');

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'admin@sewcrm.vn')
            ->assertJsonPath('user.roles.0', 'admin');

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();
    }

    public function test_inactive_user_cannot_login(): void
    {
        User::factory()->create([
            'email' => 'locked@sewcrm.vn',
            'password' => Hash::make('password123'),
            'is_active' => false,
        ]);

        $this->postJson('/api/login', [
            'email' => 'locked@sewcrm.vn',
            'password' => 'password123',
        ])->assertStatus(403);
    }
}
