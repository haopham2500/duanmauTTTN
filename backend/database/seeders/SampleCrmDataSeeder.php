<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\CustomerActivity;
use App\Models\Opportunity;
use App\Models\Order;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\QuotationItem;
use App\Models\SalesTarget;
use App\Models\User;
use Illuminate\Database\Seeder;

class SampleCrmDataSeeder extends Seeder
{
    public function run(): void
    {
        $managers = User::role('manager')->orderBy('id')->get();
        $salesStaff = User::role('sales')->where('is_active', true)->orderBy('id')->get();
        $products = Product::orderBy('id')->get();

        if ($salesStaff->isEmpty() || $products->isEmpty()) {
            return;
        }

        $primaryManager = $managers->first();

        // 1. Seed 20 Customers (16 assigned, 4 unassigned for allocation demo)
        $customerSeed = [
            ['Công ty TNHH May Mặc Hưng Thịnh', '0312456789', 'KCN Tân Bình, TP.HCM', '100-200 máy', 'Nguyễn Văn Hùng', '0912345678', 'hung@hungthinh.vn', 'loyal'],
            ['Xưởng May Gia Công Bình Dương Phát', '3701987654', 'Thuận An, Bình Dương', '50-100 máy', 'Lê Mỹ Linh', '0987654321', 'linh@bdphat.vn', 'potential'],
            ['Công ty CP Thời Trang An Phước Đồng Nai', '3602555111', 'KCN Amata, Biên Hòa', '200+ máy', 'Trần Thanh Tùng', '0909888777', 'tung@anphuocdn.vn', 'loyal'],
            ['Công ty TNHH Dệt May Sài Gòn Xanh', '0314111222', 'KCN Vĩnh Lộc, Bình Chánh', '100-200 máy', 'Phạm Thị Lan', '0903111222', 'lan@sgxanh.vn', 'loyal'],
            ['Xưởng May Jeans Hoàng Long', '0315222333', 'Quận Tân Phú, TP.HCM', '50-100 máy', 'Đỗ Hoàng Long', '0903222333', 'long@jeanshl.vn', 'potential'],
            ['Công ty TNHH May Xuất Khẩu Long An', '1101333444', 'Bến Lức, Long An', '200+ máy', 'Vũ Đức Mạnh', '0913333444', 'manh@maylongan.vn', 'loyal'],
            ['Xưởng May Đồng Phục Đại Việt', '0316444555', 'Gò Vấp, TP.HCM', '30-50 máy', 'Ngô Quốc Dũng', '0914444555', 'dung@daivietuniform.vn', 'potential'],
            ['Công ty CP May Mặc Việt Tiến Phát', '3702555666', 'Dĩ An, Bình Dương', '100-200 máy', 'Huỳnh Thị Thu', '0915555666', 'thu@viettienphat.vn', 'loyal'],
            ['Xưởng May Áo Khoác Thành Công', '3603666777', 'Trảng Bom, Đồng Nai', '50-100 máy', 'Lý Thành Công', '0916666777', 'cong@aokhoactc.vn', 'potential'],
            ['Công ty TNHH Thời Trang Trẻ Em Bông Sen', '0317777888', 'Quận 7, TP.HCM', '50-100 máy', 'Trịnh Thị Hoa', '0917777888', 'hoa@bongsenkids.vn', 'loyal'],
            ['Xưởng May Balo Túi Xách Á Châu', '0318888999', 'Bình Tân, TP.HCM', '30-50 máy', 'Bùi Văn Hải', '0918888999', 'hai@baloachau.vn', 'potential'],
            ['Công ty TNHH May Mặc Tây Ninh Star', '3901999111', 'KCN Trảng Bàng, Tây Ninh', '200+ máy', 'Nguyễn Quốc Cường', '0919999111', 'cuong@tnstar.vn', 'loyal'],
            ['Xưởng May Đồ Thể Thao ProFit', '0319123456', 'Thủ Đức, TP.HCM', '50-100 máy', 'Đào Minh Khoa', '0921123456', 'khoa@profitwear.vn', 'potential'],
            ['Công ty CP Dệt May Miền Đông', '3703234567', 'Bến Cát, Bình Dương', '200+ máy', 'Lâm Thị Ngọc', '0922234567', 'ngoc@miendongtex.vn', 'loyal'],
            ['Xưởng May Sơ Mi Cao Cấp Phúc An', '0311345678', 'Hóc Môn, TP.HCM', '30-50 máy', 'Phan Văn Phúc', '0923345678', 'phuc@somiphucan.vn', 'new'],
            ['Công ty TNHH May Gia Công Kiên Giang', '1701456789', 'Rạch Giá, Kiên Giang', '50-100 máy', 'Trương Minh Tâm', '0924456789', 'tam@maykg.vn', 'potential'],
            // 4 Unassigned customers
            ['Xưởng May Xuất Khẩu Minh Tâm', '0318999000', 'Quận 12, TP.HCM', '30-50 máy', 'Võ Thị Mai', '0933222111', 'mai@minhtamsew.vn', 'new'],
            ['Xưởng May Đầm Váy Phương Nam', '0318999001', 'Quận 6, TP.HCM', '20-30 máy', 'Nguyễn Thị Phương', '0933222112', 'phuong@damvaypn.vn', 'new'],
            ['Công ty TNHH May Mặc Hòa Bình New', '3704999002', 'Tân Uyên, Bình Dương', '50-100 máy', 'Lê Văn Hòa', '0933222113', 'hoa@hoabinhnew.vn', 'new'],
            ['Xưởng May Bảo Hộ Lao Động An Toàn', '3604999003', 'Long Thành, Đồng Nai', '30-50 máy', 'Đặng Văn An', '0933222114', 'an@baohoantoan.vn', 'new'],
        ];

        $customers = [];
        foreach ($customerSeed as $idx => $c) {
            $assignedTo = $idx < 16 ? $salesStaff[$idx % $salesStaff->count()]->id : null;
            $customers[] = Customer::updateOrCreate(
                ['tax_code' => $c[1]],
                [
                    'company_name' => $c[0],
                    'address' => $c[2],
                    'factory_scale' => $c[3],
                    'contact_person' => $c[4],
                    'contact_phone' => $c[5],
                    'contact_email' => $c[6],
                    'type' => $c[7],
                    'assigned_to' => $assignedTo,
                ]
            );
        }

        // 2. Seed 20 Customer Activities (including 5 due today & incomplete for Scheduler)
        $activityTypes = ['call', 'zalo', 'meeting', 'email', 'site_survey'];
        $activityNotes = [
            'Khảo sát chuyền may mới tại phân xưởng 2, khách cần 20 máy 1 kim điện tử.',
            'Gọi điện tư vấn dòng máy vắt sổ Siruba 747K và chính sách bảo hành 12 tháng.',
            'Gửi catalogue máy cắt vải đứng KM 10 inch qua Zalo cho chủ xưởng.',
            'Gặp trực tiếp giám đốc xưởng chốt phương án lắp đặt motor Servo tiết kiệm điện.',
            'Gửi email báo giá sơ bộ kèm tiến độ giao hàng trong 7 ngày.',
        ];

        for ($i = 0; $i < 20; $i++) {
            $cust = $customers[$i];
            $sales = $salesStaff[$i % $salesStaff->count()];
            $isDueToday = $i < 5;
            CustomerActivity::create([
                'customer_id' => $cust->id,
                'user_id' => $sales->id,
                'activity_type' => $activityTypes[$i % count($activityTypes)],
                'notes' => $activityNotes[$i % count($activityNotes)],
                'next_follow_up_at' => $isDueToday
                    ? now()->setTime(9 + $i, 0)
                    : now()->addDays(($i % 7) + 1),
                'is_completed' => $i >= 14,
            ]);
        }

        // 3. Seed 28 Opportunities (20 won -> 20 orders, plus 8 across lead/survey/quoted/negotiation/lost)
        $year = (int) now()->year;
        $lostReasons = [
            'Giá cao hơn đối thủ 10%',
            'Khách hoãn kế hoạch mở rộng xưởng',
            'Thời gian giao hàng chưa đáp ứng tiến độ',
            'Khách chọn mua máy cũ tân trang',
        ];

        $wonOpportunities = [];
        $currentMonth = (int) now()->month;
        $currentDay = (int) now()->day;

        for ($i = 1; $i <= 20; $i++) {
            $cust = $customers[($i - 1) % 16];
            $sales = $salesStaff[($i - 1) % $salesStaff->count()];

            // First 8 orders fall in the current month so /kpi (current month) has rich live revenue
            if ($i <= 8) {
                $day = max(1, min($currentDay, $i));
                $dealDate = now()->setDate($year, $currentMonth, $day)->setTime(10, 0);
            } else {
                // Remaining 12 orders spread across other months of the year
                $month = (($i - 9) % 11) + 1;
                if ($month >= $currentMonth && $currentMonth < 12) {
                    $month++;
                }
                $dealDate = now()->setDate($year, $month, min(25, 5 + $i))->setTime(10, 0);
                if ($dealDate->isFuture()) {
                    $dealDate = now()->setDate($year, max(1, $currentMonth - 1), min(25, 5 + $i))->setTime(10, 0);
                }
            }

            $p1 = $products[($i - 1) % 14];
            $p2 = $products[14 + (($i - 1) % 6)];
            $qty1 = 4 + (($i - 1) % 8);
            $qty2 = 5 + (($i - 1) % 10);
            $line1 = $qty1 * (float) $p1->list_price;
            $line2 = $qty2 * (float) $p2->list_price;
            $subtotal = $line1 + $line2;
            $discountPct = (float) (($i - 1) % 5);
            $discountAmt = round($subtotal * ($discountPct / 100), 2);
            $vatPct = 8.00;
            $total = round(($subtotal - $discountAmt) * (1 + $vatPct / 100), 2);

            $oppCreatedAt = $dealDate->copy()->startOfMonth()->addHours(9);

            $opp = Opportunity::create([
                'code' => sprintf('OPP-%d-%04d', $year, $i),
                'title' => "Cung cấp thiết bị chuyền may đợt {$i} - {$cust->company_name}",
                'customer_id' => $cust->id,
                'assigned_to' => $sales->id,
                'stage' => 'won',
                'expected_value' => $total,
                'expected_close_date' => $dealDate->toDateString(),
                'created_at' => $oppCreatedAt,
                'updated_at' => $dealDate,
            ]);

            $wonOpportunities[] = [
                'opp' => $opp,
                'sales' => $sales,
                'cust' => $cust,
                'date' => $dealDate,
                'p1' => $p1,
                'p2' => $p2,
                'qty1' => $qty1,
                'qty2' => $qty2,
                'line1' => $line1,
                'line2' => $line2,
                'subtotal' => $subtotal,
                'discountPct' => $discountPct,
                'discountAmt' => $discountAmt,
                'vatPct' => $vatPct,
                'total' => $total,
            ];
        }

        // 8 additional opportunities in active & lost stages (total 28 opportunities)
        $extraStages = [
            ['stage' => 'negotiation', 'title' => 'Trang bị 15 máy Jack A4F & 5 máy vắt sổ Siruba', 'value' => 226000000, 'lost_reason' => null],
            ['stage' => 'negotiation', 'title' => 'Nâng cấp 12 máy Juki DDL-9000C xưởng Bình Dương', 'value' => 294000000, 'lost_reason' => null],
            ['stage' => 'quoted', 'title' => 'Báo giá máy thùa khuy Brother HE-800C + đính bọ', 'value' => 186000000, 'lost_reason' => null],
            ['stage' => 'quoted', 'title' => 'Cung cấp 20 máy kansai Jack W4-D', 'value' => 330000000, 'lost_reason' => null],
            ['stage' => 'survey', 'title' => 'Khảo sát hệ thống máy cắt đứng KM cho xưởng mới', 'value' => 95000000, 'lost_reason' => null],
            ['stage' => 'lead', 'title' => 'Nhu cầu mua mới 25 máy may 1 kim Hikari', 'value' => 230000000, 'lost_reason' => null],
            ['stage' => 'lost', 'title' => 'Mở rộng xưởng cắt 4 máy cắt đứng KM', 'value' => 52800000, 'lost_reason' => $lostReasons[0]],
            ['stage' => 'lost', 'title' => 'Đầu tư 10 máy trần đè Siruba F007K', 'value' => 238000000, 'lost_reason' => $lostReasons[1]],
            ['stage' => 'lost', 'title' => 'Thay mới 15 máy 1 kim cơ Juki DDL-8700', 'value' => 172500000, 'lost_reason' => $lostReasons[0]],
            ['stage' => 'lost', 'title' => 'Cung cấp phụ tùng motor Servo 50 bộ', 'value' => 92500000, 'lost_reason' => $lostReasons[2]],
        ];

        $extraOpps = [];
        foreach ($extraStages as $idx => $e) {
            $num = 21 + $idx;
            $cust = $customers[$idx % 16];
            $sales = $salesStaff[$idx % $salesStaff->count()];
            $extraOpps[] = Opportunity::create([
                'code' => sprintf('OPP-%d-%04d', $year, $num),
                'title' => $e['title'],
                'customer_id' => $cust->id,
                'assigned_to' => $sales->id,
                'stage' => $e['stage'],
                'expected_value' => $e['value'],
                'expected_close_date' => now()->addDays(10 + $idx)->toDateString(),
                'lost_reason' => $e['lost_reason'],
            ]);
        }

        // 4. Seed 20 Accepted Quotations + 20 Orders + 40 Quotation Items (100% synced with Opportunity expected_value)
        $orderStatuses = ['completed', 'completed', 'completed', 'delivering', 'confirmed'];
        foreach ($wonOpportunities as $idx => $entry) {
            $num = $idx + 1;
            $opp = $entry['opp'];
            $sales = $entry['sales'];
            $cust = $entry['cust'];
            $dealDate = $entry['date'];

            $quotation = Quotation::create([
                'opportunity_id' => $opp->id,
                'created_by' => $sales->id,
                'quote_code' => sprintf('BG-%d-%04d', $year, $num),
                'version' => 1,
                'subtotal' => $entry['subtotal'],
                'discount_percent' => $entry['discountPct'],
                'discount_amount' => $entry['discountAmt'],
                'vat_percent' => $entry['vatPct'],
                'total_amount' => $entry['total'],
                'status' => 'accepted',
                'approved_by' => $primaryManager?->id,
                'approved_at' => $dealDate->copy()->subHours(4),
                'valid_until' => $dealDate->copy()->addDays(15)->toDateString(),
                'terms_and_conditions' => 'Giao hàng miễn phí nội thành. Bảo hành chính hãng theo tiêu chuẩn nhà sản xuất.',
                'created_at' => $dealDate->copy()->subHours(6),
                'updated_at' => $dealDate,
            ]);

            QuotationItem::create([
                'quotation_id' => $quotation->id,
                'product_id' => $entry['p1']->id,
                'quantity' => $entry['qty1'],
                'unit_price' => $entry['p1']->list_price,
                'line_total' => $entry['line1'],
                'note' => 'Kèm bàn chân tiêu chuẩn',
            ]);

            QuotationItem::create([
                'quotation_id' => $quotation->id,
                'product_id' => $entry['p2']->id,
                'quantity' => $entry['qty2'],
                'unit_price' => $entry['p2']->list_price,
                'line_total' => $entry['line2'],
            ]);

            Order::create([
                'order_code' => sprintf('ORD-%d-%04d', $year, $num),
                'quotation_id' => $quotation->id,
                'customer_id' => $cust->id,
                'sales_id' => $sales->id,
                'total_amount' => $entry['total'],
                'status' => $orderStatuses[$idx % count($orderStatuses)],
                'confirmed_at' => $dealDate,
                'created_at' => $dealDate,
                'updated_at' => $dealDate,
            ]);
        }

        // 5. Seed 6 extra Quotations for Manager Approval Queue & Scheduler (4 pending_approval, 1 rejected, 1 sent overdue)
        $extraQuoteSpecs = [
            ['opp_idx' => 0, 'status' => 'pending_approval', 'discount' => 8.5, 'below_floor' => false, 'valid_days' => 14, 'reason' => null],
            ['opp_idx' => 1, 'status' => 'pending_approval', 'discount' => 6.0, 'below_floor' => true, 'valid_days' => 10, 'reason' => null],
            ['opp_idx' => 2, 'status' => 'pending_approval', 'discount' => 11.0, 'below_floor' => true, 'valid_days' => 12, 'reason' => null],
            ['opp_idx' => 3, 'status' => 'pending_approval', 'discount' => 9.0, 'below_floor' => false, 'valid_days' => 7, 'reason' => null],
            ['opp_idx' => 4, 'status' => 'rejected', 'discount' => 14.0, 'below_floor' => true, 'valid_days' => 10, 'reason' => 'Chiết khấu vượt biên lợi nhuận, đề nghị giữ tối đa 6%.'],
            ['opp_idx' => 5, 'status' => 'sent', 'discount' => 3.0, 'below_floor' => false, 'valid_days' => -3, 'reason' => null],
        ];

        foreach ($extraQuoteSpecs as $idx => $spec) {
            $opp = $extraOpps[$spec['opp_idx']];
            $p = $products[($idx + 2) % 14];
            $qty = 8 + $idx;
            $unitPrice = $spec['below_floor'] ? ((float) $p->floor_price - 500000) : (float) $p->list_price;
            $subtotal = $qty * $unitPrice;
            $discountAmt = round($subtotal * ($spec['discount'] / 100), 2);
            $total = round(($subtotal - $discountAmt) * 1.08, 2);

            $q = Quotation::create([
                'opportunity_id' => $opp->id,
                'created_by' => $opp->assigned_to,
                'quote_code' => sprintf('BG-%d-%04d', $year, 21 + $idx),
                'version' => 1,
                'subtotal' => $subtotal,
                'discount_percent' => $spec['discount'],
                'discount_amount' => $discountAmt,
                'vat_percent' => 8.00,
                'total_amount' => $total,
                'status' => $spec['status'],
                'approved_by' => $spec['status'] === 'rejected' ? $primaryManager?->id : null,
                'approved_at' => $spec['status'] === 'rejected' ? now()->subDay() : null,
                'rejection_reason' => $spec['reason'],
                'valid_until' => now()->addDays($spec['valid_days'])->toDateString(),
                'terms_and_conditions' => 'Đặt cọc 30%, thanh toán 70% khi bàn giao nghiệm thu.',
            ]);

            QuotationItem::create([
                'quotation_id' => $q->id,
                'product_id' => $p->id,
                'quantity' => $qty,
                'unit_price' => $unitPrice,
                'line_total' => $subtotal,
                'note' => $spec['below_floor'] ? 'Khách đề nghị giá ưu đãi đặc biệt' : null,
            ]);
        }

        // 6. Seed 24+ Sales Targets (KPI for all 14 active sales in current month + 10 targets in previous/other months)
        $currentMonth = (int) now()->month;
        foreach ($salesStaff as $idx => $sales) {
            SalesTarget::updateOrCreate(
                ['user_id' => $sales->id, 'year' => $year, 'month' => $currentMonth],
                ['target_amount' => 300000000 + (($idx % 5) * 50000000)]
            );
        }

        // Also seed monthly KPI across the year for top 5 sales so 12-month Dashboard chart looks rich
        for ($m = 1; $m <= 12; $m++) {
            if ($m === $currentMonth) {
                continue;
            }
            $sales = $salesStaff[$m % $salesStaff->count()];
            SalesTarget::updateOrCreate(
                ['user_id' => $sales->id, 'year' => $year, 'month' => $m],
                ['target_amount' => 400000000 + (($m % 4) * 50000000)]
            );
        }
    }
}
