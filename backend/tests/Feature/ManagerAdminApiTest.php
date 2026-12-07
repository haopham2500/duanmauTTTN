<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\CustomerActivity;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\QuotationItem;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ManagerAdminApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_admin_can_manage_users_and_sales_is_forbidden(): void
    {
        $admin = User::where('email', 'admin@sewcrm.vn')->firstOrFail();
        $sales = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();

        $this->actingAs($sales, 'sanctum')
            ->getJson('/api/users')
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/users', [
                'name' => 'Nhân viên mới',
                'email' => 'new.sales@sewcrm.vn',
                'password' => 'password123',
                'phone' => '0911222333',
                'role' => 'sales',
                'max_discount_percent' => 6.5,
                'is_active' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.email', 'new.sales@sewcrm.vn');
    }

    public function test_admin_can_crud_products_and_floor_price_validation_works(): void
    {
        $admin = User::where('email', 'admin@sewcrm.vn')->firstOrFail();
        $manager = User::where('email', 'manager@sewcrm.vn')->firstOrFail();

        // Manager can view but cannot create
        $this->actingAs($manager, 'sanctum')
            ->getJson('/api/products')
            ->assertOk();

        $this->actingAs($manager, 'sanctum')
            ->postJson('/api/products', [
                'sku' => 'TEST-01',
                'name' => 'Test Machine',
                'brand' => 'Juki',
                'category' => 'machine',
                'list_price' => 10000000,
                'floor_price' => 9000000,
                'warranty_months' => 12,
            ])
            ->assertForbidden();

        // Floor price > list price must fail validation
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/products', [
                'sku' => 'TEST-BAD',
                'name' => 'Bad Price Machine',
                'brand' => 'Juki',
                'category' => 'machine',
                'list_price' => 10000000,
                'floor_price' => 12000000,
                'warranty_months' => 12,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['floor_price']);

        // Valid product creation
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/products', [
                'sku' => 'JUKI-TEST-9999',
                'name' => 'Máy vắt sổ Juki Test 9999',
                'brand' => 'Juki',
                'category' => 'machine',
                'specifications' => ['so_chi' => '4 chỉ'],
                'list_price' => 18500000,
                'floor_price' => 16800000,
                'warranty_months' => 12,
                'is_active' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.sku', 'JUKI-TEST-9999');
    }

    public function test_manager_can_approve_and_reject_quotations(): void
    {
        Notification::fake();

        $manager = User::where('email', 'manager@sewcrm.vn')->firstOrFail();
        $pending = Quotation::where('status', 'pending_approval')->firstOrFail();

        $expectedPending = Quotation::where('status', 'pending_approval')->count();

        $this->actingAs($manager, 'sanctum')
            ->getJson('/api/approvals?status=pending_approval')
            ->assertOk()
            ->assertJsonPath('counts.pending_approval', $expectedPending);

        $this->actingAs($manager, 'sanctum')
            ->postJson("/api/approvals/{$pending->id}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        // Reject requires reason
        $opp = Opportunity::firstOrFail();
        $sales = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $product = Product::firstOrFail();

        $qReject = Quotation::create([
            'opportunity_id' => $opp->id,
            'created_by' => $sales->id,
            'quote_code' => 'BG-2026-9999',
            'version' => 1,
            'subtotal' => 10000000,
            'discount_percent' => 15,
            'discount_amount' => 1500000,
            'vat_percent' => 8,
            'total_amount' => 9180000,
            'status' => 'pending_approval',
            'valid_until' => now()->addDays(7),
        ]);
        QuotationItem::create([
            'quotation_id' => $qReject->id,
            'product_id' => $product->id,
            'quantity' => 1,
            'unit_price' => 5000000,
            'line_total' => 5000000,
        ]);

        $this->actingAs($manager, 'sanctum')
            ->postJson("/api/approvals/{$qReject->id}/reject", ['rejection_reason' => ''])
            ->assertStatus(422);

        $this->actingAs($manager, 'sanctum')
            ->postJson("/api/approvals/{$qReject->id}/reject", ['rejection_reason' => 'Chiết khấu quá sâu, dưới giá vốn'])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');
    }

    public function test_manager_can_allocate_customers_manage_kpi_pipeline_and_dashboard(): void
    {
        $manager = User::where('email', 'manager@sewcrm.vn')->firstOrFail();
        $sales1 = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $unassigned = Customer::whereNull('assigned_to')->firstOrFail();

        // Bulk assign
        $this->actingAs($manager, 'sanctum')
            ->postJson('/api/customers/bulk-assign', [
                'customer_ids' => [$unassigned->id],
                'assigned_to' => $sales1->id,
                'transfer_open_opportunities' => true,
            ])
            ->assertOk()
            ->assertJsonPath('updated_count', 1);

        // KPI upsert
        $this->actingAs($manager, 'sanctum')
            ->postJson('/api/sales-targets/bulk', [
                'year' => (int) now()->year,
                'month' => (int) now()->month,
                'targets' => [
                    ['user_id' => $sales1->id, 'target_amount' => 750000000],
                ],
            ])
            ->assertOk();

        // Team pipeline
        $this->actingAs($manager, 'sanctum')
            ->getJson('/api/team-pipeline')
            ->assertOk()
            ->assertJsonStructure(['summary' => ['total_opportunities', 'by_stage'], 'opportunities']);

        // Dashboard
        $this->actingAs($manager, 'sanctum')
            ->getJson('/api/dashboard/overview?year=' . now()->year)
            ->assertOk()
            ->assertJsonStructure([
                'kpi_cards' => ['actual_revenue', 'kpi_target', 'conversion_rate', 'pending_approvals'],
                'monthly_revenue_vs_kpi',
                'sales_ranking',
                'lost_reasons',
            ]);
    }

    public function test_daily_alert_scheduler_sends_followup_and_expires_overdue_quotations(): void
    {
        Notification::fake();

        $admin = User::where('email', 'admin@sewcrm.vn')->firstOrFail();
        $opp = Opportunity::firstOrFail();
        $sales = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();

        $overdue = Quotation::create([
            'opportunity_id' => $opp->id,
            'created_by' => $sales->id,
            'quote_code' => 'BG-2026-EXPIRED',
            'version' => 1,
            'subtotal' => 20000000,
            'discount_percent' => 0,
            'discount_amount' => 0,
            'vat_percent' => 8,
            'total_amount' => 21600000,
            'status' => 'sent',
            'valid_until' => now()->subDays(2),
        ]);

        $expectedExpired = Quotation::where('status', 'sent')
            ->whereDate('valid_until', '<', now()->toDateString())
            ->count();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/scheduler/run-alerts')
            ->assertOk()
            ->assertJsonPath('data.quotations_expired', $expectedExpired);

        $this->assertEquals('expired', $overdue->fresh()->status);
        $this->assertGreaterThanOrEqual(1, CustomerActivity::whereDate('next_follow_up_at', now()->toDateString())->count());
    }
}
