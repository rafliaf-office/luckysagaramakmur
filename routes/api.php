<?php

declare(strict_types=1);

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DeliveryController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\ManifestController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\RbacController;
use App\Http\Controllers\Api\VesselController;
use App\Http\Controllers\Api\VoyageController;
use App\Http\Middleware\LogUserActivity;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function (): void {
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('api.auth.login');

    Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout'])->name('api.auth.logout');
        Route::get('/me', [AuthController::class, 'me'])->name('api.auth.me');
        Route::put('/change-password', [AuthController::class, 'changePassword'])->name('api.auth.change-password');
    });
});

Route::middleware(['auth:sanctum', 'active', LogUserActivity::class])->group(function (): void {
    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);

    // Vessels (Per-Kapal -> Detail Per-Voyage Schema)
    Route::get('/vessels', [VesselController::class, 'index']);
    Route::get('/vessels/{vessel}', [VesselController::class, 'show']);
    Route::put('/vessels/{vessel}', [VesselController::class, 'update'])->middleware('role:superadmin,admin_ops');
    Route::delete('/vessels/{vessel}', [VesselController::class, 'destroy'])->middleware('role:superadmin,admin_ops');

    // Voyages & Port Documents
    Route::get('/voyages', [VoyageController::class, 'index']);
    Route::post('/voyages', [VoyageController::class, 'store'])->middleware('role:superadmin,admin_ops');
    Route::get('/voyages/{voyage}', [VoyageController::class, 'show']);
    Route::put('/voyages/{voyage}', [VoyageController::class, 'update'])->middleware('role:superadmin,admin_ops');
    Route::delete('/voyages/{voyage}', [VoyageController::class, 'destroy'])->middleware('role:superadmin,admin_ops');
    Route::post('/voyages/{voyageId}/restore', [VoyageController::class, 'restore'])->middleware('role:superadmin,admin_ops');
    Route::delete('/voyages/{voyageId}/force', [VoyageController::class, 'forceDestroy'])->middleware('role:superadmin,admin_ops');
    Route::patch('/voyages/{voyage}/status', [VoyageController::class, 'updateStatus'])
        ->middleware('role:superadmin,admin_ops');
    Route::post('/voyage-documents/{voyageDocument}', [VoyageController::class, 'updateDocument'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::post('/voyages/{voyage}/sof', [VoyageController::class, 'storeSof'])
        ->middleware('role:superadmin,admin_ops,tally,doc_officer');
    Route::post('/voyages/{voyage}/equipment', [VoyageController::class, 'storeEquipment'])
        ->middleware('role:superadmin,admin_ops,tally');

    // Manifests & Dynamic Operations
    Route::get('/manifests', [ManifestController::class, 'index']);
    Route::post('/voyages/{voyage}/manifests', [ManifestController::class, 'store'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::get('/manifests/{manifest}', [ManifestController::class, 'show']);
    Route::put('/manifests/{manifest}', [ManifestController::class, 'update'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::delete('/manifests/{manifest}', [ManifestController::class, 'destroy'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::post('/manifests/{manifest}/delivery-orders', [ManifestController::class, 'storeDeliveryOrder'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::put('/manifests/{manifest}/delivery-orders/{deliveryOrder}', [ManifestController::class, 'updateDeliveryOrder'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::delete('/manifests/{manifest}/delivery-orders/{deliveryOrder}', [ManifestController::class, 'destroyDeliveryOrder'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::post('/manifests/{manifest}/specifications', [ManifestController::class, 'storeSpecification'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::put('/manifests/{manifest}/specifications/{specification}', [ManifestController::class, 'updateSpecification'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::delete('/manifests/{manifest}/specifications/{specification}', [ManifestController::class, 'destroySpecification'])
        ->middleware('role:superadmin,admin_ops,doc_officer');
    Route::post('/manifests/{manifest}/units', [ManifestController::class, 'storeUnit'])
        ->middleware('role:superadmin,admin_ops,tally');

    // Deliveries, Bulk Tally, Gate Control, & WhatsApp Recap
    Route::get('/deliveries', [DeliveryController::class, 'index'])
        ->middleware('role:superadmin,admin_ops,tally,security');
    Route::get('/deliveries/{delivery}', [DeliveryController::class, 'show'])
        ->middleware('role:superadmin,admin_ops,tally,doc_officer,security,customer');
    Route::post('/manifests/{manifest}/deliveries', [DeliveryController::class, 'store'])
        ->middleware('role:superadmin,admin_ops,tally');
    Route::put('/deliveries/{delivery}', [DeliveryController::class, 'update'])
        ->middleware('role:superadmin,admin_ops,tally');
    Route::post('/manifests/{manifest}/deliveries/import-text', [DeliveryController::class, 'importText'])
        ->middleware('role:superadmin,admin_ops,tally');
    Route::patch('/deliveries/{delivery}/gate', [DeliveryController::class, 'updateGate'])
        ->middleware('role:superadmin,admin_ops,tally,security');
    Route::delete('/deliveries/{delivery}', [DeliveryController::class, 'destroy'])
        ->middleware('role:superadmin,admin_ops,tally');
    Route::delete('/manifests/{manifest}/deliveries', [DeliveryController::class, 'destroyAllByManifest'])
        ->middleware('role:superadmin,admin_ops,tally');
    Route::post('/manifests/{manifest}/bulk-tally', [DeliveryController::class, 'storeBulkTally'])
        ->middleware('role:superadmin,admin_ops,tally');
    Route::get('/manifests/{manifest}/wa-recap', [DeliveryController::class, 'waRecap']);

    // Billing & Invoices
    Route::middleware('role:superadmin,admin_ops,finance,customer')->group(function (): void {
        Route::get('/invoices', [InvoiceController::class, 'index']);
        Route::get('/invoices/{invoice}', [InvoiceController::class, 'show']);
    });
    Route::middleware('role:superadmin,finance')->group(function (): void {
        Route::post('/invoices/from-voyage', [InvoiceController::class, 'storeFromVoyage']);
        Route::post('/invoices/{invoice}/items', [InvoiceController::class, 'storeItem']);
        Route::post('/invoices/{invoice}/issue', [InvoiceController::class, 'issue']);
        Route::post('/invoices/{invoice}/payments', [InvoiceController::class, 'storePayment']);
        Route::delete('/invoices/{invoice}', [InvoiceController::class, 'destroy']);
    });

    // Master Data & Superadmin Users
    Route::middleware('role:superadmin,admin_ops,finance')->group(function (): void {
        Route::get('/masters', [MasterDataController::class, 'index']);
        Route::get('/masters/terminals/{terminal}', [MasterDataController::class, 'showTerminal']);
    });
    Route::middleware('role:superadmin,admin_ops')->group(function (): void {
        Route::post('/masters/partners', [MasterDataController::class, 'storePartner']);
        Route::post('/masters/vessels', [MasterDataController::class, 'storeVessel']);
        Route::post('/masters/cargo-profiles', [MasterDataController::class, 'storeCargoProfile']);
        Route::put('/masters/cargo-profiles/{cargoProfile}', [MasterDataController::class, 'updateCargoProfile']);
        Route::delete('/masters/cargo-profiles/{cargoProfile}', [MasterDataController::class, 'destroyCargoProfile']);
        Route::post('/masters/terminals', [MasterDataController::class, 'storeTerminal']);
        Route::put('/masters/terminals/{terminal}', [MasterDataController::class, 'updateTerminal']);
        Route::delete('/masters/terminals/{terminal}', [MasterDataController::class, 'destroyTerminal']);
        Route::post('/masters/vessel-types', [MasterDataController::class, 'storeVesselType']);
        Route::put('/masters/vessel-types/{vesselType}', [MasterDataController::class, 'updateVesselType']);
        Route::delete('/masters/vessel-types/{vesselType}', [MasterDataController::class, 'destroyVesselType']);
        Route::post('/masters/truck-vendors', [MasterDataController::class, 'storeTruckVendor']);
        Route::put('/masters/truck-vendors/{truckVendor}', [MasterDataController::class, 'updateTruckVendor']);
        Route::delete('/masters/truck-vendors/{truckVendor}', [MasterDataController::class, 'destroyTruckVendor']);
        Route::post('/masters/consignees', [MasterDataController::class, 'storeConsignee']);
        Route::put('/masters/consignees/{consignee}', [MasterDataController::class, 'updateConsignee']);
        Route::delete('/masters/consignees/{consignee}', [MasterDataController::class, 'destroyConsignee']);
    });
    Route::middleware('role:superadmin')->prefix('admin')->group(function (): void {
        Route::get('/users', [RbacController::class, 'users']);
        Route::post('/users', [MasterDataController::class, 'storeUser']);
        Route::patch('/users/{user}/toggle-active', [RbacController::class, 'toggleUserActive']);
    });
});
