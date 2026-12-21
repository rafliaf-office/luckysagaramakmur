<?php

declare(strict_types=1);

namespace App\Enums;

enum UserRole: string
{
    case Superadmin = 'superadmin';
    case AdminOps = 'admin_ops';
    case Tally = 'tally';
    case DocOfficer = 'doc_officer';
    case Security = 'security';
    case Finance = 'finance';
    case Customer = 'customer';

    /**
     * Human-readable Indonesian label for the role.
     */
    public function label(): string
    {
        return match ($this) {
            self::Superadmin => 'Superadmin',
            self::AdminOps => 'Admin Operasional',
            self::Tally => 'Tally / Lapangan',
            self::DocOfficer => 'Petugas Dokumen',
            self::Security => 'Keamanan / Gate',
            self::Finance => 'Keuangan',
            self::Customer => 'Pelanggan / Shipper',
        };
    }

    /**
     * Sanctum token abilities and RBAC permissions granted to this role.
     *
     * @return list<string>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::Superadmin => ['*'],
            self::AdminOps => [
                'dashboard:view',
                'ops:manage',
                'tally:view',
                'documents:view',
                'security:view',
            ],
            self::Tally => [
                'dashboard:view',
                'tally:manage',
            ],
            self::DocOfficer => [
                'dashboard:view',
                'documents:manage',
            ],
            self::Security => [
                'dashboard:view',
                'security:manage',
            ],
            self::Finance => [
                'dashboard:view',
                'finance:manage',
            ],
            self::Customer => [
                'dashboard:view',
                'customer:view',
            ],
        };
    }

    /**
     * Allowed sidebar menu keys for this role.
     *
     * @return list<string>
     */
    public function allowedMenus(): array
    {
        return match ($this) {
            self::Superadmin => [
                'overview',
                'admin_users',
                'ops',
                'tally',
                'documents',
                'security',
                'finance',
                'customer',
            ],
            self::AdminOps => [
                'overview',
                'ops',
                'tally',
                'documents',
                'security',
            ],
            self::Tally => [
                'overview',
                'tally',
            ],
            self::DocOfficer => [
                'overview',
                'documents',
            ],
            self::Security => [
                'overview',
                'security',
            ],
            self::Finance => [
                'overview',
                'finance',
            ],
            self::Customer => [
                'overview',
                'customer',
            ],
        };
    }
}
