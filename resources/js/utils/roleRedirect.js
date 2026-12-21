export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN_OPS: 'admin_ops',
  TALLY: 'tally',
  DOC_OFFICER: 'doc_officer',
  SECURITY: 'security',
  FINANCE: 'finance',
  CUSTOMER: 'customer',
};

export const ROLE_META = {
  [ROLES.SUPERADMIN]: {
    label: 'Superadmin',
    badge: 'danger',
    home: '/dashboard',
    description: 'Akses penuh seluruh sistem operasional, keuangan, dan manajemen pengguna.',
  },
  [ROLES.ADMIN_OPS]: {
    label: 'Admin Operasional',
    badge: 'primary',
    home: '/vessels',
    description: 'Koordinasi kunjungan kapal, manifest, tally, pengiriman, dan master data.',
  },
  [ROLES.TALLY]: {
    label: 'Tally / Lapangan',
    badge: 'info',
    home: '/vessels',
    description: 'Pencatatan ritase muat/bongkar kemasan & log timbangan curah di dermaga.',
  },
  [ROLES.DOC_OFFICER]: {
    label: 'Petugas Dokumen',
    badge: 'warning',
    home: '/vessels',
    description: 'Kelengkapan checklist dokumen kepelabuhanan, bea cukai, dan manifest.',
  },
  [ROLES.SECURITY]: {
    label: 'Keamanan / Gate',
    badge: 'secondary',
    home: '/dashboard',
    description: 'Verifikasi surat jalan, gate-out truk, dan pencatatan POD.',
  },
  [ROLES.FINANCE]: {
    label: 'Keuangan',
    badge: 'success',
    home: '/invoices',
    description: 'Penerbitan Proforma & Invoice resmi, pajak PPN/PPh 23, dan pembayaran.',
  },
  [ROLES.CUSTOMER]: {
    label: 'Pelanggan / Shipper',
    badge: 'dark',
    home: '/dashboard',
    description: 'Pemantauan status kapal, realisasi muatan, rekap WA, dan tagihan.',
  },
};

export const MENU_ITEMS = [
  {
    id: 'overview',
    path: '/dashboard',
    label: 'Dashboard',
    icon: 'bi-grid-1x2-fill',
    roles: [
      ROLES.SUPERADMIN,
      ROLES.ADMIN_OPS,
      ROLES.TALLY,
      ROLES.DOC_OFFICER,
      ROLES.SECURITY,
      ROLES.FINANCE,
      ROLES.CUSTOMER,
    ],
  },
  {
    id: 'vessels',
    path: '/vessels',
    label: 'Kapal & Voyage',
    icon: 'bi-tsunami',
    roles: [
      ROLES.SUPERADMIN,
      ROLES.ADMIN_OPS,
      ROLES.TALLY,
      ROLES.DOC_OFFICER,
      ROLES.FINANCE,
      ROLES.CUSTOMER,
    ],
  },
  {
    id: 'invoices',
    path: '/invoices',
    label: 'Tagihan & Invoice',
    icon: 'bi-receipt-cutoff',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.FINANCE, ROLES.CUSTOMER],
  },
  {
    id: 'masters',
    path: '/masters',
    label: 'Master Data',
    icon: 'bi-database-fill-gear',
    roles: [ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.FINANCE],
    children: [
      {
        id: 'master-cargo-profiles',
        path: '/masters/cargo-profiles',
        label: 'Profil Muatan',
        icon: 'bi-boxes',
      },
      {
        id: 'master-partners',
        path: '/masters/partners',
        label: 'Partner & Agen',
        icon: 'bi-building',
      },
      {
        id: 'master-truck-vendors',
        path: '/masters/truck-vendors',
        label: 'Vendor Truk',
        icon: 'bi-truck-front',
      },
      {
        id: 'master-consignees',
        path: '/masters/consignees',
        label: 'Consignee',
        icon: 'bi-person-vcard',
      },
      {
        id: 'master-vessels',
        path: '/masters/vessels',
        label: 'Data Kapal',
        icon: 'bi-tsunami',
      },
      {
        id: 'master-vessel-types',
        path: '/masters/vessel-types',
        label: 'Tipe Kapal',
        icon: 'bi-layers',
      },
      {
        id: 'master-document-types',
        path: '/masters/document-types',
        label: 'Jenis Dokumen',
        icon: 'bi-file-earmark-check',
      },
      {
        id: 'master-tariffs',
        path: '/masters/tariffs',
        label: 'Tarif Jasa',
        icon: 'bi-tags',
      },
      {
        id: 'master-terminals',
        path: '/masters/terminals',
        label: 'Terminal',
        icon: 'bi-geo-alt',
      },
    ],
  },
  {
    id: 'admin_users',
    path: '/admin/users',
    label: 'Manajemen User',
    icon: 'bi-people-fill',
    roles: [ROLES.SUPERADMIN],
  },
];

export const DEMO_ACCOUNTS = [
  { email: 'superadmin@pbm.test', role: ROLES.SUPERADMIN },
  { email: 'admin@pbm.test', role: ROLES.ADMIN_OPS },
  { email: 'tally@pbm.test', role: ROLES.TALLY },
  { email: 'doc@pbm.test', role: ROLES.DOC_OFFICER },
  { email: 'security@pbm.test', role: ROLES.SECURITY },
  { email: 'finance@pbm.test', role: ROLES.FINANCE },
  { email: 'customer@pbm.test', role: ROLES.CUSTOMER },
];

export function getHomeRouteForRole(role) {
  return ROLE_META[role]?.home ?? '/dashboard';
}

export function getRoleMeta(role) {
  return (
    ROLE_META[role] ?? {
      label: role || 'Pengguna',
      badge: 'secondary',
      home: '/dashboard',
      description: '',
    }
  );
}
