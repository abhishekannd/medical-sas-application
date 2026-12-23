<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdminInvoiceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BuyerOrderController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\SellerMedicineController;
use App\Http\Controllers\Api\SellerOrderController;
use Illuminate\Support\Facades\Route;

// Public health & catalog metadata
Route::get('/health', fn () => response()->json([
    'status' => 'ok',
    'platform' => 'SS Pharma B2B Ordering Platform API',
    'timestamp' => now()->toIso8601String(),
]));

Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

Route::get('/catalog/meta', [CatalogController::class, 'meta']);
Route::get('/catalog/medicines', [CatalogController::class, 'index']);
Route::get('/catalog/medicines/{id}', [CatalogController::class, 'show']);

// Authenticated routes (Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // In-app notifications for all authenticated roles
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    // Buyer Portal (Capability Matrix: Order Placement ONLY for Buyers)
    Route::middleware('role:buyer')->prefix('buyer')->group(function () {
        Route::get('/cart', [CartController::class, 'show']);
        Route::post('/cart/items', [CartController::class, 'addItem']);
        Route::put('/cart/items/{itemId}', [CartController::class, 'updateItem']);
        Route::delete('/cart/items/{itemId}', [CartController::class, 'removeItem']);
        Route::delete('/cart/clear', [CartController::class, 'clear']);

        Route::post('/checkout', [BuyerOrderController::class, 'checkout']);
        Route::get('/orders', [BuyerOrderController::class, 'index']);
        Route::get('/orders/{id}', [BuyerOrderController::class, 'show']);
        Route::get('/invoices', [BuyerOrderController::class, 'invoices']);
        Route::get('/invoices/{id}', [BuyerOrderController::class, 'showInvoice']);
    });

    // Seller (Distributor) Portal (Capability Matrix: Inventory, Stock Updates, Dispatch ONLY for Sellers)
    Route::middleware('role:seller')->prefix('seller')->group(function () {
        Route::get('/dashboard', [SellerMedicineController::class, 'dashboard']);

        Route::get('/medicines', [SellerMedicineController::class, 'index']);
        Route::post('/medicines', [SellerMedicineController::class, 'store']);
        Route::put('/medicines/{id}', [SellerMedicineController::class, 'update']);
        Route::patch('/medicines/{id}/stock', [SellerMedicineController::class, 'updateStock']);
        Route::delete('/medicines/{id}', [SellerMedicineController::class, 'destroy']);

        Route::get('/sub-orders', [SellerOrderController::class, 'index']);
        Route::get('/sub-orders/{id}', [SellerOrderController::class, 'show']);
        Route::patch('/sub-orders/{id}/status', [SellerOrderController::class, 'updateStatus']);
    });

    // SS Pharma Admin Portal (Capability Matrix: Final Consolidated Billing, Oversight, Analytics ONLY for Admin)
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminController::class, 'dashboard']);

        Route::get('/users', [AdminController::class, 'users']);
        Route::patch('/users/{id}/status', [AdminController::class, 'updateUserStatus']);

        Route::get('/orders', [AdminController::class, 'orders']);
        Route::patch('/sub-orders/{subOrderId}/receive', [AdminController::class, 'receiveSubOrder']);
        Route::patch('/orders/{orderId}/logistics', [AdminController::class, 'updateOrderLogistics']);

        Route::get('/inventory', [AdminController::class, 'inventory']);

        Route::get('/invoices', [AdminInvoiceController::class, 'index']);
        Route::get('/invoices/{id}', [AdminInvoiceController::class, 'show']);
        Route::post('/orders/{orderId}/generate-invoice', [AdminInvoiceController::class, 'generate']);
        Route::post('/invoices/{invoiceId}/payments', [AdminInvoiceController::class, 'recordPayment']);

        Route::get('/notifications', [NotificationController::class, 'adminLog']);

        Route::get('/settings', [AdminController::class, 'settings']);
        Route::put('/settings', [AdminController::class, 'updateSettings']);
    });
});
