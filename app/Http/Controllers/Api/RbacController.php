<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RbacController extends Controller
{
    /**
     * Return operational overview tailored to the authenticated role.
     */
    public function dashboardSummary(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'status' => 'success',
            'message' => 'Ringkasan dashboard berhasil dimuat.',
            'data' => [
                'role' => $user->role?->value,
                'role_label' => $user->role?->label(),
                'allowed_menus' => $user->role?->allowedMenus() ?? [],
            ],
        ], Response::HTTP_OK);
    }

    /**
     * List all user accounts for Superadmin management.
     */
    public function users(): JsonResponse
    {
        $users = User::query()
            ->orderBy('id')
            ->get()
            ->map(static fn (User $user): array => $user->toRbacArray())
            ->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar pengguna berhasil dimuat.',
            'data' => [
                'users' => $users,
            ],
        ], Response::HTTP_OK);
    }

    /**
     * Toggle a user's active status (Superadmin cannot deactivate themselves).
     */
    public function toggleUserActive(Request $request, User $user): JsonResponse
    {
        if ($request->user()->id === $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
                'data' => null,
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $user->forceFill([
            'is_active' => ! $user->is_active,
        ])->save();

        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => $user->is_active
                ? "Akun {$user->email} diaktifkan."
                : "Akun {$user->email} dinonaktifkan.",
            'data' => [
                'user' => $user->toRbacArray(),
            ],
        ], Response::HTTP_OK);
    }

    /**
     * Return role-protected module data for verifying RBAC enforcement.
     */
    public function moduleData(string $module): JsonResponse
    {
        $modules = [
            'ops' => [
                'title' => 'Operasional Bongkar Muat',
                'summary' => 'Jadwal sandar kapal, alokasi crane, dan rencana shift stevedoring.',
            ],
            'tally' => [
                'title' => 'Tally & Pencatatan Lapangan',
                'summary' => 'Realisasi muat/bongkar kontainer & curah per shift di dermaga.',
            ],
            'documents' => [
                'title' => 'Dokumen Kepabeanan & Manifest',
                'summary' => 'Verifikasi Bill of Lading, SPPB, BC 1.1, dan surat jalan.',
            ],
            'security' => [
                'title' => 'Keamanan & Gate Control',
                'summary' => 'Validasi gate-in/gate-out truk trailer dan manifest muatan.',
            ],
            'finance' => [
                'title' => 'Keuangan & Penagihan PBM',
                'summary' => 'Nota tagihan jasa bongkar muat, demurrage, dan rekonsiliasi pembayaran.',
            ],
            'customer' => [
                'title' => 'Portal Pelanggan / Shipper',
                'summary' => 'Pemantauan status bongkar muat kargo dan dokumen rilis pengiriman.',
            ],
        ];

        if (! array_key_exists($module, $modules)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Modul tidak ditemukan.',
                'data' => null,
            ], Response::HTTP_NOT_FOUND);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Data modul berhasil dimuat.',
            'data' => [
                'module' => $module,
                ...$modules[$module],
            ],
        ], Response::HTTP_OK);
    }
}
