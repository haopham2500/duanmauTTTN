<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\CustomerAllocationController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\QuotationApprovalController;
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
});
