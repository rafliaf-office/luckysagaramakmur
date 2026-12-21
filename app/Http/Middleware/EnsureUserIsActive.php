<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Ensure the authenticated user account is currently active.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            return response()->json([
                'status' => 'error',
                'message' => 'Sesi Anda tidak valid atau telah berakhir.',
                'data' => null,
            ], Response::HTTP_UNAUTHORIZED);
        }

        if (! $user->is_active) {
            $token = $user->currentAccessToken();
            if ($token !== null) {
                $token->delete();
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Akun Anda dinonaktifkan. Hubungi Superadmin.',
                'data' => [
                    'code' => 'ACCOUNT_DISABLED',
                ],
            ], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}
