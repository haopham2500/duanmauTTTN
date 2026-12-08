<?php

namespace Tests\Feature;

use App\Mail\QuotationMail;
use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\User;
use App\Notifications\DiscountApprovalRequestedNotification;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class SalesCoreApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_sales_can_crud_own_customers_and_cannot_access_other_sales_customers(): void
    {
        $sales1 = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $sales2 = User::where('email', 'sales2@sewcrm.vn')->firstOrFail();

        $createRes = $this->actingAs($sales1, 'sanctum')
            ->postJson('/api/sales/customers', [
                'company_name' => 'Xưởng May Thiên Phát',
                'tax_code' => '0319876543',
                'address' => 'Quận 12, TP.HCM',
                'factory_scale' => '80-120 máy',
                'contact_person' => 'Anh Hoàng',
                'contact_phone' => '0909123456',
                'contact_email' => 'hoang@thienphat.vn',
                'type' => 'potential',
            ])
            ->assertCreated();

        $customerId = $createRes->json('data.id');
        $this->assertEquals($sales1->id, $createRes->json('data.assigned_to'));

        $this->actingAs($sales1, 'sanctum')
            ->putJson("/api/sales/customers/{$customerId}", [
                'company_name' => 'Xưởng May Thiên Phát (Updated)',
                'tax_code' => '0319876543',
                'address' => 'Quận 12, TP.HCM',
                'factory_scale' => '150 máy',
                'contact_person' => 'Anh Hoàng',
                'contact_phone' => '0909123456',
                'contact_email' => 'hoang@thienphat.vn',
                'type' => 'loyal',
            ])
            ->assertOk()
            ->assertJsonPath('data.type', 'loyal');

        $this->actingAs($sales2, 'sanctum')
            ->getJson("/api/sales/customers/{$customerId}")
            ->assertForbidden();

        $this->actingAs($sales2, 'sanctum')
            ->deleteJson("/api/sales/customers/{$customerId}")
            ->assertForbidden();

        $this->actingAs($sales1, 'sanctum')
            ->deleteJson("/api/sales/customers/{$customerId}")
            ->assertOk();

        $this->assertSoftDeleted('customers', ['id' => $customerId]);
    }

    public function test_sales_can_crud_customer_activities_and_toggle_complete(): void
    {
        $sales1 = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $customer = Customer::where('assigned_to', $sales1->id)->firstOrFail();

        $createRes = $this->actingAs($sales1, 'sanctum')
            ->postJson("/api/sales/customers/{$customer->id}/activities", [
                'activity_type' => 'site_survey',
                'notes' => 'Khảo sát dây chuyền may áo sơ mi 40 máy Juki.',
                'next_follow_up_at' => now()->addDays(2)->format('Y-m-d H:i:s'),
                'is_completed' => false,
            ])
            ->assertCreated();

        $activityId = $createRes->json('data.id');

        $this->actingAs($sales1, 'sanctum')
            ->patchJson("/api/sales/activities/{$activityId}/toggle-complete")
            ->assertOk()
            ->assertJsonPath('data.is_completed', true);

        $this->actingAs($sales1, 'sanctum')
            ->getJson("/api/sales/customers/{$customer->id}/activities")
            ->assertOk();

        $this->actingAs($sales1, 'sanctum')
            ->deleteJson("/api/sales/activities/{$activityId}")
            ->assertOk();
    }

    public function test_sales_pipeline_requires_lost_reason_when_moving_to_lost(): void
    {
        $sales1 = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $customer = Customer::where('assigned_to', $sales1->id)->firstOrFail();

        $createRes = $this->actingAs($sales1, 'sanctum')
            ->postJson('/api/sales/opportunities', [
                'title' => 'Cung cấp 30 máy 1 kim Juki DDL-9000C',
                'customer_id' => $customer->id,
                'stage' => 'lead',
                'expected_value' => 450000000,
                'expected_close_date' => now()->addDays(20)->toDateString(),
            ])
            ->assertCreated();

        $oppId = $createRes->json('data.id');

        $this->actingAs($sales1, 'sanctum')
            ->patchJson("/api/sales/opportunities/{$oppId}/stage", [
                'stage' => 'lost',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['lost_reason']);

        $this->actingAs($sales1, 'sanctum')
            ->patchJson("/api/sales/opportunities/{$oppId}/stage", [
                'stage' => 'lost',
                'lost_reason' => 'Khách chọn máy cũ giá rẻ hơn',
            ])
            ->assertOk()
            ->assertJsonPath('data.stage', 'lost')
            ->assertJsonPath('data.lost_reason', 'Khách chọn máy cũ giá rẻ hơn');
    }

    public function test_quotation_backend_calculation_approval_trigger_and_versioning(): void
    {
        Notification::fake();

        $sales1 = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $manager = User::where('email', 'manager@sewcrm.vn')->firstOrFail();
        $opp = Opportunity::where('assigned_to', $sales1->id)->firstOrFail();
        $product = Product::where('is_active', true)->firstOrFail();

        $withinPrice = max((float) $product->list_price, (float) $product->floor_price + 500000);
        $autoRes = $this->actingAs($sales1, 'sanctum')
            ->postJson('/api/sales/quotations', [
                'opportunity_id' => $opp->id,
                'discount_percent' => 3.0,
                'vat_percent' => 10.0,
                'valid_until' => now()->addDays(15)->toDateString(),
                'terms_and_conditions' => 'Giao hàng trong 7 ngày, bảo hành 12 tháng.',
                'submit' => true,
                'items' => [
                    [
                        'product_id' => $product->id,
                        'quantity' => 2,
                        'unit_price' => $withinPrice,
                    ],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'approved');

        $expectedSubtotal = round($withinPrice * 2, 2);
        $expectedDiscount = round($expectedSubtotal * 0.03, 2);
        $expectedTotal = round(($expectedSubtotal - $expectedDiscount) * 1.10, 2);

        $this->assertEquals($expectedSubtotal, (float) $autoRes->json('data.subtotal'));
        $this->assertEquals($expectedDiscount, (float) $autoRes->json('data.discount_amount'));
        $this->assertEquals($expectedTotal, (float) $autoRes->json('data.total_amount'));

        $pendingRes = $this->actingAs($sales1, 'sanctum')
            ->postJson('/api/sales/quotations', [
                'opportunity_id' => $opp->id,
                'discount_percent' => (float) $sales1->max_discount_percent + 5.0,
                'vat_percent' => 10.0,
                'valid_until' => now()->addDays(15)->toDateString(),
                'submit' => true,
                'items' => [
                    [
                        'product_id' => $product->id,
                        'quantity' => 1,
                        'unit_price' => $withinPrice,
                    ],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending_approval');

        Notification::assertSentTo($manager, DiscountApprovalRequestedNotification::class);

        $pendingId = $pendingRes->json('data.id');

        $this->actingAs($sales1, 'sanctum')
            ->get("/api/sales/quotations/{$pendingId}/pdf")
            ->assertForbidden();

        $this->actingAs($sales1, 'sanctum')
            ->postJson("/api/sales/quotations/{$pendingId}/send-email", [
                'recipient_email' => 'customer@example.com',
            ])
            ->assertForbidden();

        Mail::fake();
        $approvedId = $autoRes->json('data.id');

        $pdfRes = $this->actingAs($sales1, 'sanctum')
            ->get("/api/sales/quotations/{$approvedId}/pdf")
            ->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $pdfRes->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF-', $pdfRes->getContent());

        $this->actingAs($sales1, 'sanctum')
            ->postJson("/api/sales/quotations/{$approvedId}/send-email", [
                'recipient_email' => 'buyer@factory.vn',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'sent');

        Mail::assertQueued(QuotationMail::class);

        $v2Res = $this->actingAs($sales1, 'sanctum')
            ->postJson("/api/sales/quotations/{$approvedId}/new-version")
            ->assertCreated()
            ->assertJsonPath('data.version', 2)
            ->assertJsonPath('data.status', 'draft');

        $this->assertEquals($autoRes->json('data.quote_code'), $v2Res->json('data.quote_code'));

        $this->actingAs($sales1, 'sanctum')
            ->putJson("/api/sales/quotations/{$approvedId}", [
                'discount_percent' => 1,
                'vat_percent' => 10,
                'valid_until' => now()->addDays(15)->toDateString(),
                'items' => [
                    [
                        'product_id' => $product->id,
                        'quantity' => 1,
                        'unit_price' => $withinPrice,
                    ],
                ],
            ])
            ->assertUnprocessable();
    }

    public function test_convert_quotation_to_order_updates_quotation_and_opportunity(): void
    {
        $sales1 = User::where('email', 'sales1@sewcrm.vn')->firstOrFail();
        $opp = Opportunity::where('assigned_to', $sales1->id)
            ->whereNotIn('stage', ['won', 'lost'])
            ->firstOrFail();
        $product = Product::where('is_active', true)->firstOrFail();
        $price = max((float) $product->list_price, (float) $product->floor_price + 100000);

        $quoteRes = $this->actingAs($sales1, 'sanctum')
            ->postJson('/api/sales/quotations', [
                'opportunity_id' => $opp->id,
                'discount_percent' => 2.0,
                'vat_percent' => 8.0,
                'valid_until' => now()->addDays(10)->toDateString(),
                'submit' => true,
                'items' => [
                    [
                        'product_id' => $product->id,
                        'quantity' => 5,
                        'unit_price' => $price,
                    ],
                ],
            ])
            ->assertCreated();

        $quotationId = $quoteRes->json('data.id');

        $orderRes = $this->actingAs($sales1, 'sanctum')
            ->postJson("/api/sales/quotations/{$quotationId}/convert-to-order")
            ->assertCreated()
            ->assertJsonPath('data.status', 'confirmed');

        $orderId = $orderRes->json('data.id');

        $this->assertDatabaseHas('quotations', [
            'id' => $quotationId,
            'status' => 'accepted',
        ]);

        $this->assertDatabaseHas('opportunities', [
            'id' => $opp->id,
            'stage' => 'won',
        ]);

        $this->actingAs($sales1, 'sanctum')
            ->patchJson("/api/sales/orders/{$orderId}/status", [
                'status' => 'delivering',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'delivering');
    }
}
