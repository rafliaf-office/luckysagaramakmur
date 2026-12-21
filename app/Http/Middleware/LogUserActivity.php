<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\UserLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogUserActivity
{
    private const MUTATING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

    private const EXCLUDED_PATHS = [
        'api/auth/login',
        'api/auth/logout',
    ];

    private const SENSITIVE_KEYS = [
        'password',
        'password_confirmation',
        'current_password',
        'token',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $method = strtoupper($request->method());
        $path = ltrim($request->path(), '/');

        if (
            ! in_array($method, self::MUTATING_METHODS, true)
            || in_array($path, self::EXCLUDED_PATHS, true)
            || ! $response->isSuccessful()
            || ! $request->user()
        ) {
            return $response;
        }

        $action = match ($method) {
            'DELETE' => 'delete',
            'PUT', 'PATCH' => 'update',
            default => str_contains($path, 'toggle-active') || str_contains($path, 'issue')
                ? 'update'
                : 'create',
        };

        $segments = explode('/', $path);
        $module = $segments[1] ?? 'system';
        if ($module === 'masters' && isset($segments[2])) {
            $module = $segments[2];
        }

        $description = "Berhasil {$action} pada {$module}.";
        $rawContent = $response->getContent();
        if (is_string($rawContent) && $rawContent !== '') {
            $decoded = json_decode($rawContent, true);
            if (is_array($decoded) && ! empty($decoded['message'])) {
                $description = (string) $decoded['message'];
            }
        }

        $payload = collect($request->except(self::SENSITIVE_KEYS))
            ->map(static fn ($val) => is_object($val) ? '[file]' : $val)
            ->all();

        UserLog::create([
            'user_id' => $request->user()->id,
            'action' => $action,
            'module' => mb_substr($module, 0, 80),
            'method' => $method,
            'endpoint' => mb_substr($path, 0, 255),
            'description' => mb_substr($description, 0, 500),
            'payload' => $payload !== [] ? $payload : null,
            'ip_address' => $request->ip(),
            'logged_at' => now(),
        ]);

        return $response;
    }
}
