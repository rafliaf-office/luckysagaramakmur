import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'tom-select/dist/css/tom-select.bootstrap5.min.css';
import './styles/dashboard.css';

import { Suspense, lazy } from 'react';
import { Spinner } from 'react-bootstrap';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NavigationHistoryProvider } from './context/NavigationHistoryContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import GuestRoute from './routes/GuestRoute';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleGuard from './routes/RoleGuard';
import { getHomeRouteForRole, ROLES } from './utils/roleRedirect';

const LoginPage = lazy(() => import('./Pages/Auth/LoginPage'));
const ProfilePasswordPage = lazy(() => import('./Pages/Auth/ProfilePasswordPage'));
const UnauthorizedPage = lazy(() => import('./Pages/Auth/UnauthorizedPage'));
const AdminUsersPage = lazy(() => import('./Pages/dashboard/AdminUsersPage'));
const DashboardOverviewPage = lazy(() => import('./Pages/dashboard/DashboardOverviewPage'));
const InvoiceDetailPage = lazy(() => import('./Pages/pbm/InvoiceDetailPage'));
const InvoicesPage = lazy(() => import('./Pages/pbm/InvoicesPage'));
const ManifestDetailPage = lazy(() => import('./Pages/pbm/ManifestDetailPage'));
const ManifestEditPage = lazy(() => import('./Pages/pbm/ManifestEditPage'));
const MastersPage = lazy(() => import('./Pages/pbm/MastersPage'));
const NpbPage = lazy(() => import('./Pages/pbm/NpbPage'));
const SuratJalanPage = lazy(() => import('./Pages/pbm/SuratJalanPage'));
const TerminalDetailPage = lazy(() => import('./Pages/pbm/TerminalDetailPage'));
const VesselCreatePage = lazy(() => import('./Pages/pbm/VesselCreatePage'));
const VesselDetailPage = lazy(() => import('./Pages/pbm/VesselDetailPage'));
const VesselEditPage = lazy(() => import('./Pages/pbm/VesselEditPage'));
const VesselsPage = lazy(() => import('./Pages/pbm/VesselsPage'));
const VoyageCreatePage = lazy(() => import('./Pages/pbm/VoyageCreatePage'));
const VoyageDetailPage = lazy(() => import('./Pages/pbm/VoyageDetailPage'));
const VoyageEditPage = lazy(() => import('./Pages/pbm/VoyageEditPage'));

function PageFallback() {
  return (
    <div className="py-5 text-center">
      <Spinner animation="border" variant="primary" size="sm" />
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) {
    return null;
  }
  return <Navigate to={isAuthenticated ? getHomeRouteForRole(user?.role) : '/login'} replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardOverviewPage />} />
          <Route path="/profile/password" element={<ProfilePasswordPage />} />

          <Route element={<RoleGuard roles={[ROLES.SUPERADMIN, ROLES.ADMIN_OPS]} />}>
            <Route path="/vessels/create" element={<VesselCreatePage />} />
            <Route path="/vessels/:id/edit" element={<VesselEditPage />} />
            <Route path="/vessels/:vesselId/voyages/create" element={<VoyageCreatePage />} />
            <Route path="/vessels/:vesselId/voyages/:voyageId/edit" element={<VoyageEditPage />} />
            <Route path="/voyages/create" element={<VoyageCreatePage />} />
            <Route path="/voyages/:id/edit" element={<VoyageEditPage />} />
          </Route>

          <Route
            element={
              <RoleGuard
                roles={[
                  ROLES.SUPERADMIN,
                  ROLES.ADMIN_OPS,
                  ROLES.TALLY,
                  ROLES.DOC_OFFICER,
                  ROLES.FINANCE,
                  ROLES.CUSTOMER,
                ]}
              />
            }
          >
            <Route path="/vessels" element={<VesselsPage />} />
            <Route path="/vessels/:id" element={<VesselDetailPage />} />
            <Route
              path="/vessels/:vesselId/voyages/:voyageId"
              element={<VoyageDetailPage section="overview" />}
            />
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/documents"
              element={<VoyageDetailPage section="documents" />}
            />
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/manifests"
              element={<VoyageDetailPage section="manifests" />}
            />
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/invoices"
              element={<VoyageDetailPage section="invoices" />}
            />
            <Route path="/voyages" element={<Navigate to="/vessels" replace />} />
            <Route path="/voyages/:id" element={<VoyageDetailPage section="overview" />} />
          </Route>

          <Route element={<RoleGuard roles={[ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.DOC_OFFICER]} />}>
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/manifests/:id/edit"
              element={<ManifestEditPage />}
            />
            <Route path="/manifests/:id/edit" element={<ManifestEditPage />} />
          </Route>

          <Route
            element={
              <RoleGuard
                roles={[
                  ROLES.SUPERADMIN,
                  ROLES.ADMIN_OPS,
                  ROLES.TALLY,
                  ROLES.DOC_OFFICER,
                  ROLES.CUSTOMER,
                ]}
              />
            }
          >
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/manifests/:manifestId/deliveries/:id/npb"
              element={<NpbPage />}
            />
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/manifests/:manifestId/deliveries/:id/surat-jalan"
              element={<SuratJalanPage />}
            />
            <Route
              path="/vessels/:vesselId/voyages/:voyageId/manifests/:id"
              element={<ManifestDetailPage />}
            />
            <Route path="/manifests" element={<Navigate to="/vessels" replace />} />
            <Route path="/manifests/:id" element={<ManifestDetailPage />} />
            <Route path="/deliveries/:id/npb" element={<NpbPage />} />
            <Route path="/deliveries/:id/surat-jalan" element={<SuratJalanPage />} />
          </Route>

          <Route
            element={
              <RoleGuard roles={[ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.FINANCE, ROLES.CUSTOMER]} />
            }
          >
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
          </Route>

          <Route element={<RoleGuard roles={[ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.FINANCE]} />}>
            <Route path="/masters" element={<MastersPage />} />
            <Route path="/masters/terminals/:id" element={<TerminalDetailPage />} />
            <Route path="/masters/:section" element={<MastersPage />} />
          </Route>

          <Route element={<RoleGuard roles={[ROLES.SUPERADMIN]} />}>
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
    </Suspense>
  );
}

const container = document.getElementById('app');
const root = container._reactRoot ?? (container._reactRoot = createRoot(container));

root.render(
  <BrowserRouter>
    <NavigationHistoryProvider>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </NavigationHistoryProvider>
  </BrowserRouter>,
);
