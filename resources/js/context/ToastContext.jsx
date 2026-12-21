import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { registerToastHandler } from '../api/axios';

const ToastContext = createContext(null);

const ACTION_META = {
  create: {
    title: 'Data Ditambahkan',
    bg: 'success',
    icon: 'bi-plus-circle-fill',
  },
  update: {
    title: 'Data Diperbarui',
    bg: 'primary',
    icon: 'bi-pencil-square',
  },
  delete: {
    title: 'Data Dihapus',
    bg: 'danger',
    icon: 'bi-trash-fill',
  },
  error: {
    title: 'Terjadi Kesalahan',
    bg: 'danger',
    icon: 'bi-exclamation-triangle-fill',
  },
};

function formatTimeWib() {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date());
  } catch {
    return '';
  }
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(({ action = 'create', title, message }) => {
    const meta = ACTION_META[action] ?? ACTION_META.create;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const time = formatTimeWib();

    setToasts((prev) => [
      ...prev.slice(-4),
      {
        id,
        title: title || meta.title,
        message: message || 'Operasi berhasil diproses.',
        bg: meta.bg,
        icon: meta.icon,
        time,
      },
    ]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    registerToastHandler(showToast);
    return () => registerToastHandler(null);
  }, [showToast]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer
        position="bottom-end"
        className="p-3 position-fixed d-print-none"
        style={{ zIndex: 1090 }}
      >
        {toasts.map((t) => (
          <Toast
            key={t.id}
            bg={t.bg}
            onClose={() => removeToast(t.id)}
            delay={600000}
            autohide
            className="text-white shadow"
          >
            <Toast.Header closeButton className="bg-body text-body">
              <i className={`bi ${t.icon} text-${t.bg} me-2`} aria-hidden="true" />
              <strong className="me-auto">{t.title}</strong>
              {t.time && <small className="text-body-secondary">{t.time} WIB</small>}
            </Toast.Header>
            <Toast.Body>{t.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast harus digunakan di dalam ToastProvider.');
  }
  return context;
}
