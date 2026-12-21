<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class UserRoleSeeder extends Seeder
{
    /**
     * Seed the default 7 PBM role accounts for operational and RBAC testing.
     */
    public function run(): void
    {
        $accounts = [
            [
                'name' => 'Superadmin PBM',
                'email' => 'superadmin@pbm.test',
                'role' => UserRole::Superadmin,
            ],
            [
                'name' => 'Admin Operasional',
                'email' => 'admin@pbm.test',
                'role' => UserRole::AdminOps,
            ],
            [
                'name' => 'Petugas Tally Lapangan',
                'email' => 'tally@pbm.test',
                'role' => UserRole::Tally,
            ],
            [
                'name' => 'Petugas Dokumen',
                'email' => 'doc@pbm.test',
                'role' => UserRole::DocOfficer,
            ],
            [
                'name' => 'Petugas Keamanan Gate',
                'email' => 'security@pbm.test',
                'role' => UserRole::Security,
            ],
            [
                'name' => 'Staf Keuangan',
                'email' => 'finance@pbm.test',
                'role' => UserRole::Finance,
            ],
            [
                'name' => 'Pelanggan Shipper',
                'email' => 'customer@pbm.test',
                'role' => UserRole::Customer,
            ],
        ];

        foreach ($accounts as $account) {
            User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'password' => 'password123',
                    'role' => $account['role'],
                    'is_active' => true,
                    'email_verified_at' => now(),
                ]
            );
        }
    }
}
