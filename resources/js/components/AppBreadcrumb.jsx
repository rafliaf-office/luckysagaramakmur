import { Breadcrumb } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { MENU_ITEMS } from '../utils/roleRedirect';

const MASTER_SECTION_LABELS = {
  'cargo-profiles': 'Profil Muatan',
  partners: 'Partner & Agen',
  'truck-vendors': 'Vendor Truk',
  consignees: 'Consignee',
  vessels: 'Data Kapal',
  'vessel-types': 'Tipe Kapal',
  'document-types': 'Jenis Dokumen',
  tariffs: 'Tarif Jasa',
  terminals: 'Terminal',
};

const DETAIL_PARENTS = [
  { prefix: '/vessels/create', parentPath: '/vessels', parentLabel: 'Kapal & Voyage', detailLabel: 'Tambah Kapal' },
  { prefix: '/voyages/create', parentPath: '/vessels', parentLabel: 'Kapal & Voyage', detailLabel: 'Tambah Voyage' },
  { prefix: '/vessels/', parentPath: '/vessels', parentLabel: 'Kapal & Voyage', detailLabel: 'Daftar Voyage' },
  { prefix: '/voyages/', parentPath: '/vessels', parentLabel: 'Kapal & Voyage', detailLabel: 'Detail Voyage' },
  { prefix: '/manifests/', parentPath: '/vessels', parentLabel: 'Kapal & Voyage', detailLabel: 'Detail Manifest' },
  { prefix: '/invoices/', parentPath: '/invoices', parentLabel: 'Tagihan & Invoice', detailLabel: 'Detail Tagihan' },
];

export function buildBreadcrumbItems(pathname) {
  if (pathname === '/dashboard') {
    return [{ label: 'Dashboard', to: null }];
  }

  const items = [{ label: 'Dashboard', to: '/dashboard', isHome: true }];

  if (pathname === '/profile/password') {
    items.push({ label: 'Ganti Kata Sandi', to: null });
    return items;
  }

  if (pathname.startsWith('/masters/terminals/')) {
    items.push({ label: 'Master Data', to: '/masters' });
    items.push({ label: 'Terminal', to: '/masters/terminals' });
    items.push({ label: 'Detail Terminal', to: null });
    return items;
  }

  if (pathname.startsWith('/masters/')) {
    const section = pathname.replace('/masters/', '');
    items.push({ label: 'Master Data', to: '/masters' });
    items.push({ label: MASTER_SECTION_LABELS[section] ?? section, to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId/manifests/:manifestId/deliveries/:id/npb
  const nestedNpbMatch = pathname.match(
    /^\/vessels\/([^/]+)\/voyages\/([^/]+)\/manifests\/([^/]+)\/deliveries\/([^/]+)\/npb$/,
  );
  if (nestedNpbMatch) {
    const [, vesselId, voyageId, manifestId] = nestedNpbMatch;
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: `/vessels/${vesselId}/voyages/${voyageId}` });
    items.push({ label: 'Manifest', to: `/vessels/${vesselId}/voyages/${voyageId}/manifests` });
    items.push({ label: 'Detail Manifest', to: `/vessels/${vesselId}/voyages/${voyageId}/manifests/${manifestId}` });
    items.push({ label: 'Nota Penerimaan Barang (NPB)', to: null });
    return items;
  }

  // Legacy: /deliveries/:id/npb
  if (/^\/deliveries\/[^/]+\/npb$/.test(pathname)) {
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Nota Penerimaan Barang (NPB)', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId/manifests/:manifestId/deliveries/:id/surat-jalan
  const nestedSuratJalanMatch = pathname.match(
    /^\/vessels\/([^/]+)\/voyages\/([^/]+)\/manifests\/([^/]+)\/deliveries\/([^/]+)\/surat-jalan$/,
  );
  if (nestedSuratJalanMatch) {
    const [, vesselId, voyageId, manifestId] = nestedSuratJalanMatch;
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: `/vessels/${vesselId}/voyages/${voyageId}` });
    items.push({ label: 'Manifest', to: `/vessels/${vesselId}/voyages/${voyageId}/manifests` });
    items.push({ label: 'Detail Manifest', to: `/vessels/${vesselId}/voyages/${voyageId}/manifests/${manifestId}` });
    items.push({ label: 'Form Surat Jalan', to: null });
    return items;
  }

  // Legacy: /deliveries/:id/surat-jalan
  if (/^\/deliveries\/[^/]+\/surat-jalan$/.test(pathname)) {
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Form Surat Jalan', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId/manifests/:manifestId/edit
  const nestedManifestEditMatch = pathname.match(/^\/vessels\/([^/]+)\/voyages\/([^/]+)\/manifests\/([^/]+)\/edit$/);
  if (nestedManifestEditMatch) {
    const [, vesselId, voyageId] = nestedManifestEditMatch;
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: `/vessels/${vesselId}/voyages/${voyageId}` });
    items.push({ label: 'Manifest', to: `/vessels/${vesselId}/voyages/${voyageId}/manifests` });
    items.push({ label: 'Edit Manifest', to: null });
    return items;
  }

  // Legacy: /manifests/:manifestId/edit
  const legacyManifestEditMatch = pathname.match(/^\/manifests\/([^/]+)\/edit$/);
  if (legacyManifestEditMatch) {
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Detail Manifest', to: `/manifests/${legacyManifestEditMatch[1]}` });
    items.push({ label: 'Edit Manifest', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId/manifests/:manifestId
  const nestedManifestMatch = pathname.match(/^\/vessels\/([^/]+)\/voyages\/([^/]+)\/manifests\/([^/]+)$/);
  if (nestedManifestMatch) {
    const [, vesselId, voyageId] = nestedManifestMatch;
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: `/vessels/${vesselId}/voyages/${voyageId}` });
    items.push({ label: 'Manifest', to: `/vessels/${vesselId}/voyages/${voyageId}/manifests` });
    items.push({ label: 'Detail Manifest', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId/(documents|manifests|invoices)
  const nestedVoyageSectionMatch = pathname.match(
    /^\/vessels\/([^/]+)\/voyages\/([^/]+)\/(documents|manifests|invoices)$/,
  );
  if (nestedVoyageSectionMatch) {
    const [, vesselId, voyageId, section] = nestedVoyageSectionMatch;
    const sectionLabel = {
      documents: 'Dokumen',
      manifests: 'Manifest',
      invoices: 'Tagihan',
    }[section];
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: `/vessels/${vesselId}/voyages/${voyageId}` });
    items.push({ label: sectionLabel, to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId/edit
  const nestedVoyageEditMatch = pathname.match(/^\/vessels\/([^/]+)\/voyages\/([^/]+)\/edit$/);
  if (nestedVoyageEditMatch) {
    const [, vesselId, voyageId] = nestedVoyageEditMatch;
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: `/vessels/${vesselId}/voyages/${voyageId}` });
    items.push({ label: 'Edit Voyage', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/create
  const vesselVoyageCreateMatch = pathname.match(/^\/vessels\/([^/]+)\/voyages\/create$/);
  if (vesselVoyageCreateMatch) {
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselVoyageCreateMatch[1]}` });
    items.push({ label: 'Tambah Voyage', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/voyages/:voyageId
  const nestedVoyageMatch = pathname.match(/^\/vessels\/([^/]+)\/voyages\/([^/]+)$/);
  if (nestedVoyageMatch) {
    const [, vesselId] = nestedVoyageMatch;
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Daftar Voyage', to: `/vessels/${vesselId}` });
    items.push({ label: 'Detail Voyage', to: null });
    return items;
  }

  // Hierarchical: /vessels/:vesselId/edit
  const vesselEditMatch = pathname.match(/^\/vessels\/([^/]+)\/edit$/);
  if (vesselEditMatch) {
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Edit Data Kapal', to: null });
    return items;
  }

  // Legacy: /voyages/:id/edit
  const voyageEditMatch = pathname.match(/^\/voyages\/([^/]+)\/edit$/);
  if (voyageEditMatch) {
    items.push({ label: 'Kapal & Voyage', to: '/vessels' });
    items.push({ label: 'Detail Voyage', to: `/voyages/${voyageEditMatch[1]}` });
    items.push({ label: 'Edit Voyage', to: null });
    return items;
  }

  const detailMatch = DETAIL_PARENTS.find((item) => pathname.startsWith(item.prefix));
  if (detailMatch) {
    items.push({ label: detailMatch.parentLabel, to: detailMatch.parentPath });
    items.push({ label: detailMatch.detailLabel, to: null });
    return items;
  }

  const exactMenu = MENU_ITEMS.find((item) => item.path === pathname);
  items.push({ label: exactMenu?.label ?? 'Halaman', to: null });
  return items;
}

export function getParentBreadcrumb(pathname) {
  const items = buildBreadcrumbItems(pathname);
  for (let i = items.length - 2; i >= 0; i -= 1) {
    if (items[i]?.to) {
      return items[i];
    }
  }
  return null;
}

export default function AppBreadcrumb() {
  const { pathname } = useLocation();
  const items = buildBreadcrumbItems(pathname);

  return (
    <nav
      aria-label="Breadcrumb"
      className="d-print-none mb-3"
      style={{ '--bs-breadcrumb-divider': "'›'" }}
    >
      <Breadcrumb className="mb-0 small">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          if (isLast || !item.to) {
            return (
              <Breadcrumb.Item key={`${item.label}-${idx}`} active>
                {item.isHome && <i className="bi bi-house-door-fill me-1" aria-hidden="true" />}
                {item.label}
              </Breadcrumb.Item>
            );
          }

          return (
            <Breadcrumb.Item
              key={`${item.label}-${idx}`}
              linkAs={Link}
              linkProps={{ to: item.to, className: 'text-decoration-none' }}
            >
              {item.isHome && <i className="bi bi-house-door-fill me-1" aria-hidden="true" />}
              {item.label}
            </Breadcrumb.Item>
          );
        })}
      </Breadcrumb>
    </nav>
  );
}
