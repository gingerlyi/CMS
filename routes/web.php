<?php

use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\ShowcaseController;
use App\Http\Controllers\Admin\TestimonialController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LandingController;
use Illuminate\Support\Facades\Route;

Route::get('/', [LandingController::class, 'index'])->name('home');
// The commit the server is running. The deploy step of .github/workflows/ci-cd.yml waits for it to change.
Route::get('version', fn () => response(config('app.version'), 200, ['Content-Type' => 'text/plain', 'Cache-Control' => 'no-store']));
Route::get('{section}', [LandingController::class, 'index'])
    ->whereIn('section', ['tentang', 'hasil', 'layanan', 'cara-kerja', 'pesan', 'lokasi'])
    ->name('home.section');
Route::post('orders', [LandingController::class, 'order'])->middleware('throttle:5,1')->name('orders.store');
Route::get('cek', [LandingController::class, 'status'])->name('track');
Route::post('cek', [LandingController::class, 'checkStatus'])->middleware('throttle:10,1')->name('track.check');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::prefix('admin')->name('admin.')->group(function () {
        Route::resource('services', ServiceController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('showcases', ShowcaseController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('testimonials', TestimonialController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('orders', OrderController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::get('orders/{order}/nota', [OrderController::class, 'nota'])->name('orders.nota');
        Route::get('settings', [SettingController::class, 'edit'])->name('settings.edit');
        Route::post('settings', [SettingController::class, 'update'])->name('settings.update');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
