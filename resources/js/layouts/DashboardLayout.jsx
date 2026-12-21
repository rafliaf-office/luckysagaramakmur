import { useState } from 'react';
import { Badge, Button, Container, Navbar } from 'react-bootstrap';
import { Outlet, useLocation } from 'react-router-dom';
import AppBreadcrumb from '../components/AppBreadcrumb';
import BrandLogo from '../components/BrandLogo';
import Sidebar from '../components/Sidebar';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { getRoleMeta, MENU_ITEMS } from '../utils/roleRedirect';

const MASTER_SECTION_TITLES = {
  'cargo-profiles': 'Master Data — Profil Muatan',
  partners: 'Master Data — Partner & Agen',
  'truck-vendors': 'Master Data — Vendor Truk',
  consignees: 'Master Data — Consignee',
  vessels: 'Master Data — Data Kapal',
  'vessel-types': 'Master Data — Tipe Kapal',
  'document-types': 'Master Data — Jenis Dokumen',
  tariffs: 'Master Data — Tarif Jasa',
  terminals: 'Master Data — Terminal',
};

function resolvePageTitle(pathname) {
  if (pathname === '/profile/password') {
    return 'Ganti Kata Sandi';
  }
  if (pathname.startsWith('/masters/terminals/')) {
    return 'Detail & Edit Terminal';
  }
  if (pathname.startsWith('/masters/')) {
    const section = pathname.replace('/masters/', '');
    return MASTER_SECTION_TITLES[section] ?? 'Master Data';
  }
  if (pathname === '/vessels/create') {
    return 'Tambah Data Kapal';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+\/deliveries\/[^/]+\/npb$/.test(pathname)) {
    return 'Nota Penerimaan Barang (NPB)';
  }
  if (/^\/deliveries\/[^/]+\/npb$/.test(pathname)) {
    return 'Nota Penerimaan Barang (NPB)';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+\/deliveries\/[^/]+\/surat-jalan$/.test(pathname)) {
    return 'Form Surat Jalan';
  }
  if (/^\/deliveries\/[^/]+\/surat-jalan$/.test(pathname)) {
    return 'Form Surat Jalan';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+\/edit$/.test(pathname)) {
    return 'Edit Manifest Muatan';
  }
  if (/^\/manifests\/[^/]+\/edit$/.test(pathname)) {
    return 'Edit Manifest Muatan';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+$/.test(pathname)) {
    return 'Operasional Muatan, Tally & Rekap WA';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/documents$/.test(pathname)) {
    return 'Dokumen Kapal & SOF';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests$/.test(pathname)) {
    return 'Muatan & Manifest Voyage';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/invoices$/.test(pathname)) {
    return 'Tagihan, Proforma & Alat';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/edit$/.test(pathname)) {
    return 'Edit Kunjungan Kapal';
  }
  if (pathname === '/voyages/create' || pathname.endsWith('/voyages/create')) {
    return 'Tambah Kunjungan Kapal';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+$/.test(pathname)) {
    return 'Detail Voyage';
  }
  if (pathname.startsWith('/vessels/') && pathname.endsWith('/edit')) {
    return 'Edit Data Kapal';
  }
  if (pathname.startsWith('/voyages/') && pathname.endsWith('/edit')) {
    return 'Edit Kunjungan Kapal';
  }
  if (pathname.startsWith('/vessels/')) {
    return 'Daftar Voyage Kapal';
  }
  if (pathname.startsWith('/voyages/')) {
    return 'Detail Voyage';
  }
  if (pathname.startsWith('/manifests/')) {
    return 'Operasional Muatan, Tally & Rekap WA';
  }
  if (pathname.startsWith('/invoices/')) {
    return 'Detail & Cetak Tagihan';
  }
  const exact = MENU_ITEMS.find((item) => item.path === pathname);
  return exact?.label ?? 'Dashboard PBM';
}

export default function DashboardLayout() {
  const { user } = useAuth();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('pbm_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const location = useLocation();

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('pbm_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const expandSidebar = () => {
    setSidebarCollapsed(false);
    try {
      window.localStorage.setItem('pbm_sidebar_collapsed', '0');
    } catch {
      // Ignore storage errors
    }
  };

  const pageTitle = resolvePageTitle(location.pathname);
  const roleMeta = getRoleMeta(user?.role);

  return (
    <div className="dashboard-shell">
      <Sidebar
        showMobile={showMobileMenu}
        onCloseMobile={() => setShowMobileMenu(false)}
        collapsed={sidebarCollapsed}
        onExpand={expandSidebar}
      />

      <div className="dashboard-main">
        <header className="d-print-none">
          <Navbar className="bg-body border-bottom px-3 py-2 sticky-top">
            <div className="d-flex align-items-center gap-2">
              <Button
                type="button"
                variant="outline-secondary"
                size="sm"
                className="d-lg-none"
                onClick={() => setShowMobileMenu(true)}
                aria-label="Buka menu navigasi"
              >
                <i className="bi bi-list fs-5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                size="sm"
                className="d-none d-lg-inline-flex align-items-center justify-content-center"
                onClick={toggleSidebar}
                title={sidebarCollapsed ? 'Perlebar Sidebar' : 'Minimize Sidebar'}
                aria-label={sidebarCollapsed ? 'Perlebar Sidebar' : 'Minimize Sidebar'}
              >
                <i
                  className={`bi ${sidebarCollapsed ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'}`}
                  aria-hidden="true"
                />
              </Button>
              <Navbar.Brand as="div" className="d-flex align-items-center gap-2 mb-0 py-0 me-0">
                <BrandLogo size="sm" decorative />
              </Navbar.Brand>
              <h1 className="h5 mb-0 fw-semibold">{pageTitle}</h1>
            </div>

            <div className="ms-auto d-flex align-items-center gap-2">
              <Badge bg={roleMeta.badge} className="d-none d-sm-inline-block">
                {roleMeta.label}
              </Badge>
              <ThemeToggle />
            </div>
          </Navbar>
        </header>

        <main className="flex-grow-1 py-4">
          <Container fluid className="px-3 px-md-4">
            <AppBreadcrumb />
            <Outlet />
          </Container>
        </main>
      </div>
    </div>
  );
}
