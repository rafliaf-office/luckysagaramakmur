import { useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { Button, Card, Container, Navbar } from 'react-bootstrap';
import BrandLogo from '../components/BrandLogo';
import KpiCards from '../components/KpiCards';
import OrdersTable from '../components/OrdersTable';
import RevenueChart from '../components/RevenueChart';
import Sidebar from '../components/Sidebar';
import ThemeToggle from '../components/ThemeToggle';
import { NAV_ITEMS } from '../data/mockData';

export default function Dashboard({ appName = 'PBM Dashboard' }) {
  const { auth } = usePage().props;
  const [activeNav, setActiveNav] = useState('overview');
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const currentTitle = NAV_ITEMS.find((item) => item.id === activeNav)?.label ?? 'Ringkasan';

  return (
    <>
      <Head title={`${currentTitle} — ${appName}`} />
      <div className="dashboard-shell">
        <Sidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          showMobile={showMobileMenu}
          onCloseMobile={() => setShowMobileMenu(false)}
          user={auth?.user}
        />

        <div className="dashboard-main">
          <header>
            <Navbar className="bg-body border-bottom px-3 py-2 sticky-top">
              <div className="d-flex align-items-center gap-2">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  className="d-lg-none"
                  onClick={() => setShowMobileMenu(true)}
                  aria-label="Buka menu navigasi"
                >
                  <i className="bi bi-list fs-5" aria-hidden="true" />
                </Button>
                <Navbar.Brand as="div" className="d-flex align-items-center gap-2 mb-0 py-0 me-0">
                  <BrandLogo size="sm" decorative />
                </Navbar.Brand>
                <h1 className="h5 mb-0 fw-semibold">{currentTitle}</h1>
              </div>

              <div className="ms-auto d-flex align-items-center gap-2">
                <ThemeToggle />
              </div>
            </Navbar>
          </header>

          <main className="flex-grow-1 py-4">
            <Container fluid className="px-3 px-md-4">
              {activeNav === 'overview' && (
                <>
                  <KpiCards />
                  <RevenueChart />
                  <OrdersTable />
                </>
              )}

              {activeNav === 'analytics' && <RevenueChart />}

              {activeNav === 'orders' && <OrdersTable />}

              {(activeNav === 'customers' || activeNav === 'settings') && (
                <Card className="border-0 shadow-sm">
                  <Card.Body className="p-4">
                    <h2 className="h5 fw-semibold mb-2">{currentTitle}</h2>
                    <p className="text-body-secondary mb-0">
                      Halaman <strong>{currentTitle}</strong> terhubung dengan Laravel 13 + Inertia.js dan siap dikembangkan lebih lanjut.
                    </p>
                  </Card.Body>
                </Card>
              )}
            </Container>
          </main>
        </div>
      </div>
    </>
  );
}
