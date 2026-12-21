<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\CargoManifest;
use App\Models\Delivery;
use App\Models\Invoice;
use App\Models\Voyage;
use App\Models\VoyageDocument;
use App\Policies\CargoManifestPolicy;
use App\Policies\DeliveryPolicy;
use App\Policies\InvoicePolicy;
use App\Policies\VoyageDocumentPolicy;
use App\Policies\VoyagePolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(Voyage::class, VoyagePolicy::class);
        Gate::policy(VoyageDocument::class, VoyageDocumentPolicy::class);
        Gate::policy(CargoManifest::class, CargoManifestPolicy::class);
        Gate::policy(Delivery::class, DeliveryPolicy::class);
        Gate::policy(Invoice::class, InvoicePolicy::class);

        RateLimiter::for('login', function (Request $request): Limit {
            $email = mb_strtolower(trim((string) $request->input('email')));

            return Limit::perMinute(5)
                ->by($email . '|' . $request->ip())
                ->response(function (Request $request, array $headers): JsonResponse {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit.',
                        'data' => [
                            'code' => 'TOO_MANY_ATTEMPTS',
                            'retry_after' => (int) ($headers['Retry-After'] ?? 60),
                        ],
                    ], Response::HTTP_TOO_MANY_REQUESTS, $headers);
                });
        });
    }
}
