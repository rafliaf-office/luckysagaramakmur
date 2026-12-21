import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { getParentBreadcrumb } from '../components/AppBreadcrumb';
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

const BLOCKED_BACK_PATHS = ['/login', '/unauthorized'];

export function resolveRouteLabel(pathname) {
  if (!pathname) return null;
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/profile/password') return 'Ganti Kata Sandi';
  if (pathname === '/masters') return 'Master Data';
  if (pathname.startsWith('/masters/terminals/')) return 'Detail Terminal';
  if (pathname.startsWith('/masters/')) {
    const section = pathname.replace('/masters/', '');
    return MASTER_SECTION_LABELS[section] ?? 'Master Data';
  }
  if (pathname === '/vessels/create') return 'Tambah Kapal';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+\/deliveries\/[^/]+\/npb$/.test(pathname)) {
    return 'NPB';
  }
  if (/^\/deliveries\/[^/]+\/npb$/.test(pathname)) return 'NPB';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+\/deliveries\/[^/]+\/surat-jalan$/.test(pathname)) {
    return 'Form Surat Jalan';
  }
  if (/^\/deliveries\/[^/]+\/surat-jalan$/.test(pathname)) return 'Form Surat Jalan';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+\/edit$/.test(pathname)) {
    return 'Edit Manifest';
  }
  if (/^\/manifests\/[^/]+\/edit$/.test(pathname)) return 'Edit Manifest';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests\/[^/]+$/.test(pathname)) {
    return 'Detail Manifest';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/documents$/.test(pathname)) return 'Dokumen';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/manifests$/.test(pathname)) return 'Manifest';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/invoices$/.test(pathname)) return 'Tagihan';
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+\/edit$/.test(pathname)) return 'Edit Voyage';
  if (pathname === '/voyages/create' || pathname.endsWith('/voyages/create')) {
    return 'Tambah Voyage';
  }
  if (/^\/vessels\/[^/]+\/voyages\/[^/]+$/.test(pathname)) return 'Detail Voyage';
  if (/^\/vessels\/[^/]+\/edit$/.test(pathname)) return 'Edit Kapal';
  if (/^\/voyages\/[^/]+\/edit$/.test(pathname)) return 'Edit Voyage';
  if (/^\/vessels\/[^/]+$/.test(pathname)) return 'Daftar Voyage';
  if (/^\/voyages\/[^/]+$/.test(pathname)) return 'Detail Voyage';
  if (/^\/manifests\/[^/]+$/.test(pathname)) return 'Detail Manifest';
  if (/^\/invoices\/[^/]+$/.test(pathname)) return 'Detail Tagihan';

  const exactMenu = MENU_ITEMS.find((item) => item.path === pathname);
  return exactMenu?.label ?? null;
}

const NavigationHistoryContext = createContext({
  canGoBack: false,
  previousPathname: null,
  previousLabel: null,
  goBack: () => {},
});

export function NavigationHistoryProvider({ children }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();

  const [stack, setStack] = useState(() => [
    { key: location.key, pathname: location.pathname },
  ]);

  useEffect(() => {
    const entry = { key: location.key, pathname: location.pathname };

    setStack((prev) => {
      if (navigationType === 'PUSH') {
        const last = prev[prev.length - 1];
        if (last && last.key === entry.key && last.pathname === entry.pathname) {
          return prev;
        }
        return [...prev, entry];
      }

      if (navigationType === 'REPLACE') {
        if (prev.length === 0) return [entry];
        return [...prev.slice(0, -1), entry];
      }

      // POP (browser back/forward or navigate(-1))
      const existingIdx = prev.findIndex((item) => item.key === entry.key);
      if (existingIdx !== -1) {
        return prev.slice(0, existingIdx + 1);
      }

      return [entry];
    });
  }, [location.key, location.pathname, navigationType]);

  const previousEntry = stack.length >= 2 ? stack[stack.length - 2] : null;
  const previousPathname = previousEntry?.pathname ?? null;
  const hasBrowserHistory = (window.history.state?.idx ?? 0) > 0;
  const isBlockedPrev =
    !previousPathname ||
    BLOCKED_BACK_PATHS.some((blocked) => previousPathname.startsWith(blocked));

  const canGoBack = Boolean(previousEntry && hasBrowserHistory && !isBlockedPrev);
  const previousLabel = canGoBack ? resolveRouteLabel(previousPathname) : null;

  const parentBreadcrumb = getParentBreadcrumb(location.pathname);

  const value = useMemo(
    () => ({
      canGoBack,
      previousPathname: parentBreadcrumb?.to ?? (canGoBack ? previousPathname : null),
      previousLabel: parentBreadcrumb?.label ?? previousLabel,
      goBack: (fallbackTo = '/dashboard') => {
        if (parentBreadcrumb?.to) {
          navigate(parentBreadcrumb.to);
        } else if (canGoBack) {
          navigate(-1);
        } else {
          navigate(fallbackTo);
        }
      },
    }),
    [canGoBack, previousPathname, previousLabel, parentBreadcrumb, navigate],
  );

  return (
    <NavigationHistoryContext.Provider value={value}>
      {children}
    </NavigationHistoryContext.Provider>
  );
}

export function useNavigationHistory() {
  return useContext(NavigationHistoryContext);
}
