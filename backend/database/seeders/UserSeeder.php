<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password123');

        $users = [
            // 2 Admins
            ['name' => 'Hoàng Hào (Admin)', 'email' => 'admin@sewcrm.vn', 'phone' => '0901000001', 'max_discount_percent' => 20.00, 'is_active' => true, 'role' => 'admin'],
            ['name' => 'Võ Thành Trung (Admin)', 'email' => 'admin2@sewcrm.vn', 'phone' => '0901000002', 'max_discount_percent' => 20.00, 'is_active' => true, 'role' => 'admin'],

            // 3 Managers
            ['name' => 'Nguyễn Minh Quân (Manager)', 'email' => 'manager@sewcrm.vn', 'phone' => '0901000003', 'max_discount_percent' => 15.00, 'is_active' => true, 'role' => 'manager'],
            ['name' => 'Đặng Thị Kim Oanh (Manager)', 'email' => 'manager2@sewcrm.vn', 'phone' => '0901000004', 'max_discount_percent' => 15.00, 'is_active' => true, 'role' => 'manager'],
            ['name' => 'Huỳnh Tấn Phát (Manager)', 'email' => 'manager3@sewcrm.vn', 'phone' => '0901000005', 'max_discount_percent' => 12.00, 'is_active' => true, 'role' => 'manager'],

            // 15 Sales Staff (total = 20 users)
            ['name' => 'Trần Quốc Bảo', 'email' => 'sales1@sewcrm.vn', 'phone' => '0901000006', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Lê Thị Thu Hà', 'email' => 'sales2@sewcrm.vn', 'phone' => '0901000007', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Phạm Đức Anh', 'email' => 'sales3@sewcrm.vn', 'phone' => '0901000008', 'max_discount_percent' => 7.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Nguyễn Hoàng Nam', 'email' => 'sales4@sewcrm.vn', 'phone' => '0901000009', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Bùi Ngọc Trâm', 'email' => 'sales5@sewcrm.vn', 'phone' => '0901000010', 'max_discount_percent' => 6.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Đỗ Văn Khánh', 'email' => 'sales6@sewcrm.vn', 'phone' => '0901000011', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Ngô Thị Phương Thảo', 'email' => 'sales7@sewcrm.vn', 'phone' => '0901000012', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Lý Minh Tuấn', 'email' => 'sales8@sewcrm.vn', 'phone' => '0901000013', 'max_discount_percent' => 8.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Dương Gia Huy', 'email' => 'sales9@sewcrm.vn', 'phone' => '0901000014', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Trương Thị Bích Ngọc', 'email' => 'sales10@sewcrm.vn', 'phone' => '0901000015', 'max_discount_percent' => 6.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Phan Quốc Việt', 'email' => 'sales11@sewcrm.vn', 'phone' => '0901000016', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Mai Thanh Sơn', 'email' => 'sales12@sewcrm.vn', 'phone' => '0901000017', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Tô Thị Hải Yến', 'email' => 'sales13@sewcrm.vn', 'phone' => '0901000018', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
            ['name' => 'Lương Văn Đạt', 'email' => 'sales14@sewcrm.vn', 'phone' => '0901000019', 'max_discount_percent' => 5.00, 'is_active' => false, 'role' => 'sales'],
            ['name' => 'Cao Minh Trí', 'email' => 'sales15@sewcrm.vn', 'phone' => '0901000020', 'max_discount_percent' => 5.00, 'is_active' => true, 'role' => 'sales'],
        ];

        foreach ($users as $data) {
            $role = $data['role'];
            unset($data['role']);

            $user = User::updateOrCreate(
                ['email' => $data['email']],
                [...$data, 'password' => $password]
            );

            $user->syncRoles([$role]);
        }
    }
}
