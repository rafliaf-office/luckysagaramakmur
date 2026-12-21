<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends Controller
{
    /**
     * Authenticate user and issue a Sanctum personal access token with role abilities.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $user = User::where('email', mb_strtolower(trim($validated['email'])))->first();

        if ($user === null || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau kata sandi tidak sesuai.',
                'data' => null,
            ], Response::HTTP_UNAUTHORIZED);
        }

        if (! $user->is_active) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun Anda dinonaktifkan. Hubungi Superadmin.',
                'data' => [
                    'code' => 'ACCOUNT_DISABLED',
                ],
            ], Response::HTTP_FORBIDDEN);
        }

        $role = $user->role;
        $abilities = $role !== null ? $role->permissions() : ['dashboard:view'];
        $tokenName = $validated['device_name'] ?? ('pbm-web-' . ($role?->value ?? 'user'));
        $token = $user->createToken($tokenName, $abilities)->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login berhasil.',
            'data' => [
                'user' => $user->toRbacArray(),
                'token' => $token,
            ],
        ], Response::HTTP_OK);
    }

    /**
     * Revoke only the current active Sanctum token so other tab sessions stay intact.
     */
    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()?->currentAccessToken();

        if ($token !== null) {
            $token->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Logout berhasil.',
            'data' => null,
        ], Response::HTTP_OK);
    }

    /**
     * Return the latest authenticated user profile and allowed menus/permissions.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'status' => 'success',
            'message' => 'Profil pengguna berhasil dimuat.',
            'data' => [
                'user' => $user->toRbacArray(),
            ],
        ], Response::HTTP_OK);
    }

    /**
     * Validate current password and update the authenticated user's password.
     */
    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string', 'current_password:sanctum'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
        ], [
            'current_password.current_password' => 'Kata sandi saat ini tidak sesuai.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
            'password.min' => 'Kata sandi baru minimal 8 karakter.',
        ]);

        $user = $request->user();
        $user->forceFill([
            'password' => $validated['password'],
        ])->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Kata sandi berhasil diperbarui.',
            'data' => null,
        ], Response::HTTP_OK);
    }
}
