<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CustomerActivityController;
use App\Http\Controllers\Api\CustomerAllocationController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OpportunityController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\QuotationApprovalController;
use App\Http\Controllers\Api\QuotationController;
use App\Http\Controllers\Api\SalesTargetController;
use App\Http\Controllers\Api\TeamPipelineController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public Auth routes
Route::post('/login', [AuthController::class, 'login']);

// Protected API routes (Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Users & Roles (Admin)
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::patch('/users/{id}/toggle-active', [UserController::class, 'toggleActive']);
    Route::get('/roles', [UserController::class, 'roles']);
    Route::get('/sales-staff', [UserController::class, 'salesList']);

    // Brands (Danh mục thương hiệu)
    Route::get('/brands', [BrandController::class, 'index']);
    Route::post('/brands', [BrandController::class, 'store']);
    Route::put('/brands/{id}', [BrandController::class, 'update']);
    Route::delete('/brands/{id}', [BrandController::class, 'destroy']);

    // Products & Pricing Policy
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{id}', [ProductController::class, 'show']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::put('/products/{id}', [ProductController::class, 'update']);
    Route::delete('/products/{id}', [ProductController::class, 'destroy']);

    // Discount Approval Workflow (Manager + Admin)
    Route::get('/approvals', [QuotationApprovalController::class, 'index']);
    Route::get('/approvals/{id}', [QuotationApprovalController::class, 'show']);
    Route::post('/approvals/{id}/approve', [QuotationApprovalController::class, 'approve']);
    Route::post('/approvals/{id}/reject', [QuotationApprovalController::class, 'reject']);

    // Customer Allocation & Reassignment (Manager + Admin)
    Route::get('/customers/allocation', [CustomerAllocationController::class, 'index']);
    Route::patch('/customers/{id}/assign', [CustomerAllocationController::class, 'assign']);
    Route::post('/customers/bulk-assign', [CustomerAllocationController::class, 'bulkAssign']);

    // Sales KPI Targets (Manager + Admin)
    Route::get('/sales-targets', [SalesTargetController::class, 'index']);
    Route::post('/sales-targets/bulk', [SalesTargetController::class, 'bulkUpsert']);

    // Team Pipeline Monitoring (Manager + Admin)
    Route::get('/team-pipeline', [TeamPipelineController::class, 'index']);

    // Dashboard Analytics (Manager + Admin)
    Route::get('/dashboard/overview', [DashboardController::class, 'overview']);

    // Notifications & Scheduler trigger
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/scheduler/run-alerts', [NotificationController::class, 'runAlertsNow']);

    // =========================================================================
    // Sales Core Routes (Người A - Row-Level Policy Enforced)
    // =========================================================================
    Route::prefix('sales')->group(function () {
        // 1. Customers CRUD
        Route::get('/customers', [CustomerController::class, 'index']);
        Route::post('/customers', [CustomerController::class, 'store']);
        Route::get('/customers/{id}', [CustomerController::class, 'show']);
        Route::put('/customers/{id}', [CustomerController::class, 'update']);
        Route::delete('/customers/{id}', [CustomerController::class, 'destroy']);

        // 2. Customer Activities & Follow-ups
        Route::get('/activities/follow-ups', [CustomerActivityController::class, 'upcomingFollowUps']);
        Route::get('/customers/{customerId}/activities', [CustomerActivityController::class, 'indexByCustomer']);
        Route::post('/customers/{customerId}/activities', [CustomerActivityController::class, 'store']);
        Route::put('/activities/{id}', [CustomerActivityController::class, 'update']);
        Route::patch('/activities/{id}/toggle-complete', [CustomerActivityController::class, 'toggleComplete']);
        Route::delete('/activities/{id}', [CustomerActivityController::class, 'destroy']);

        // 3. Personal Sales Pipeline (Opportunities)
        Route::get('/opportunities', [OpportunityController::class, 'index']);
        Route::post('/opportunities', [OpportunityController::class, 'store']);
        Route::get('/opportunities/{id}', [OpportunityController::class, 'show']);
        Route::put('/opportunities/{id}', [OpportunityController::class, 'update']);
        Route::patch('/opportunities/{id}/stage', [OpportunityController::class, 'updateStage']);
        Route::delete('/opportunities/{id}', [OpportunityController::class, 'destroy']);

        // 4 & 5. Multi-Version Quotations + PDF Export + Queued Email
        Route::get('/quotations', [QuotationController::class, 'index']);
        Route::post('/quotations', [QuotationController::class, 'store']);
        Route::get('/quotations/{id}', [QuotationController::class, 'show']);
        Route::put('/quotations/{id}', [QuotationController::class, 'update']);
        Route::delete('/quotations/{id}', [QuotationController::class, 'destroy']);
        Route::post('/quotations/{id}/new-version', [QuotationController::class, 'createNewVersion']);
        Route::get('/quotations/{id}/pdf', [QuotationController::class, 'exportPdf']);
        Route::post('/quotations/{id}/send-email', [QuotationController::class, 'sendEmail']);

        // 6. Orders & Quotation-to-Order Conversion
        Route::post('/quotations/{quotationId}/convert-to-order', [OrderController::class, 'convertFromQuotation']);
        Route::get('/orders', [OrderController::class, 'index']);
        Route::get('/orders/{id}', [OrderController::class, 'show']);
        Route::patch('/orders/{id}/status', [OrderController::class, 'updateStatus']);
    });
});
