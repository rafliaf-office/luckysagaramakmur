import { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applyScheme(stored, system) {
  const effective = stored ?? system;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored ?? 'light dark';
  }
  document.documentElement.setAttribute('data-bs-theme', effective);
  if (typeof window.__syncFavicon === 'function') {
    window.__syncFavicon(effective);
  }
}

export default function ThemeToggle({ iconOnly = false }) {
  const [stored, setStored] = useState(getStoredScheme);
  const [system, setSystem] = useState(getSystemScheme);

  const effective = stored ?? system;

  useEffect(() => {
    applyScheme(stored, system);
  }, [stored, system]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = (e) => {
      // Do NOT remove stored override when system matches it later
      setSystem(e.matches ? 'dark' : 'light');
    };
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setStored(getStoredScheme());
      }
    };

    media.addEventListener('change', onMediaChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleToggle = () => {
    const target = effective === 'dark' ? 'light' : 'dark';
    try {
      if (target === system) {
        localStorage.removeItem(STORAGE_KEY);
        setStored(null);
      } else {
        localStorage.setItem(STORAGE_KEY, target);
        setStored(target);
      }
    } catch {
      setStored(target === system ? null : target);
    }
  };

  const isDark = effective === 'dark';

  if (iconOnly) {
    return (
      <Button
        type="button"
        variant={isDark ? 'dark' : 'light'}
        onClick={handleToggle}
        aria-label={isDark ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
        title={isDark ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
        className="rounded-circle shadow d-inline-flex align-items-center justify-content-center border-0"
        style={{ width: '40px', height: '40px' }}
      >
        <i
          className={`bi ${isDark ? 'bi-sun-fill text-warning' : 'bi-moon-stars-fill text-primary'} fs-6`}
          aria-hidden="true"
        />
      </Button>
    );
  }

  return (
    <Button
      variant="outline-secondary"
      size="sm"
      onClick={handleToggle}
      aria-label={isDark ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
      title={isDark ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
      className="d-inline-flex align-items-center gap-2"
    >
      <i className={`bi ${isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} aria-hidden="true" />
      <span className="d-none d-sm-inline">{isDark ? 'Terang' : 'Gelap'}</span>
    </Button>
  );
}
