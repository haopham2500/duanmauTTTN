<?php

namespace Database\Seeders;

use App\Models\Brand;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BrandSeeder extends Seeder
{
    public function run(): void
    {
        $brands = [
            ['Juki', 'Nhật Bản', 'Thương hiệu máy may công nghiệp hàng đầu thế giới, bền bỉ, độ chính xác cao.'],
            ['Jack', 'Trung Quốc', 'Máy may điện tử thông minh, tối ưu chi phí, phổ biến tại các xưởng may Việt Nam.'],
            ['Siruba', 'Đài Loan', 'Chuyên dòng máy vắt sổ, máy trần đè (kansai) công nghiệp tốc độ cao.'],
            ['Brother', 'Nhật Bản', 'Nổi tiếng với dòng máy 1 kim Nexio, máy thùa khuy, máy lập trình cao cấp.'],
            ['KM', 'Nhật Bản', 'Thương hiệu chuyên máy cắt vải đứng công nghiệp chính xác, công suất lớn.'],
            ['Hikari', 'Trung Quốc', 'Máy may điện tử thiết kế hiện đại, tiết kiệm điện năng.'],
            ['Bruce', 'Trung Quốc', 'Dòng máy may liền trục tầm trung cho xưởng may gia công.'],
            ['Pegasus', 'Nhật Bản', 'Chuyên máy vắt sổ và máy viền công nghiệp chất lượng cao.'],
            ['Kansai Special', 'Nhật Bản', 'Chuyên máy kansai nhiều kim, máy đánh bông, máy may lưng thun.'],
            ['Typical', 'Trung Quốc', 'Máy may công nghiệp truyền thống, dễ sửa chữa, phụ tùng phổ biến.'],
            ['Zoje', 'Trung Quốc', 'Đa dạng dòng máy 1 kim, 2 kim, máy lập trình cho ngành da giày & may mặc.'],
            ['Maqi', 'Trung Quốc', 'Máy may công nghiệp điện tử tốc độ cao, giá thành cạnh tranh.'],
            ['Yamato', 'Nhật Bản', 'Máy vắt sổ và máy trần đè chuyên dụng cho hàng dệt kim xuất khẩu.'],
            ['Sunstar', 'Hàn Quốc', 'Máy may công nghiệp và máy thêu vi tính chất lượng cao.'],
            ['Durkopp Adler', 'Đức', 'Dòng máy may chuyên dụng hạng nặng cho veston, sofa, nội thất ô tô.'],
            ['Pfaff', 'Đức', 'Máy may công nghiệp cao cấp cho ngành thời trang và kỹ thuật.'],
            ['Eastman', 'Mỹ', 'Thiết bị trải vải và máy cắt vải tự động công nghiệp.'],
            ['Hashima', 'Nhật Bản', 'Chuyên máy ép keo, máy kiểm kim, thiết bị hoàn thiện sản phẩm may mặc.'],
            ['Shingling', 'Đài Loan', 'Máy cắt vòng, máy cắt đầu bàn cho xưởng cắt công nghiệp.'],
            ['Kingtex', 'Đài Loan', 'Máy vắt sổ và máy trần đè độ ổn định cao.'],
        ];

        foreach ($brands as [$name, $country, $desc]) {
            Brand::updateOrCreate(
                ['slug' => Str::slug($name)],
                [
                    'name' => $name,
                    'origin_country' => $country,
                    'description' => $desc,
                    'is_active' => true,
                ]
            );
        }
    }
}
