<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            // User & Role Management (Admin)
            'users.view',
            'users.manage',
            // Product & Pricing Policy (Admin manages, Manager/Sales view)
            'products.view',
            'products.manage',
            // Customers & Allocation
            'customers.view_all',
            'customers.view_own',
            'customers.manage',
            'customers.allocate',
            // Opportunities / Pipeline
            'opportunities.view_all',
            'opportunities.view_own',
            'opportunities.manage',
            // Quotations & Discount Approval
            'quotations.view_all',
            'quotations.view_own',
            'quotations.manage',
            'quotations.approve',
            // Orders
            'orders.view_all',
            'orders.view_own',
            'orders.manage',
            // KPI & Reports
            'kpi.manage',
            'dashboard.view',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        $admin = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        $admin->syncPermissions($permissions);

        $manager = Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);
        $manager->syncPermissions([
            'products.view',
            'customers.view_all',
            'customers.allocate',
            'opportunities.view_all',
            'quotations.view_all',
            'quotations.approve',
            'orders.view_all',
            'kpi.manage',
            'dashboard.view',
        ]);

        $sales = Role::firstOrCreate(['name' => 'sales', 'guard_name' => 'web']);
        $sales->syncPermissions([
            'products.view',
            'customers.view_own',
            'customers.manage',
            'opportunities.view_own',
            'opportunities.manage',
            'quotations.view_own',
            'quotations.manage',
            'orders.view_own',
            'orders.manage',
        ]);
    }
}
