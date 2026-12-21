import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'tom-select/dist/css/tom-select.bootstrap5.min.css';
import '../css/pbm.css';

import * as bootstrap from 'bootstrap';
import Alpine from 'alpinejs';
import TomSelect from 'tom-select';

window.bootstrap = bootstrap;
window.TomSelect = TomSelect;
window.Alpine = Alpine;

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applyTheme(stored) {
  const effective = stored ?? getSystemScheme();
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored ?? 'light dark';
  }
  document.documentElement.setAttribute('data-bs-theme', effective);
  if (typeof window.__syncFavicon === 'function') {
    window.__syncFavicon(effective);
  }
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const icon = btn.querySelector('i');
    const label = btn.querySelector('[data-theme-label]');
    const isDark = effective === 'dark';
    btn.setAttribute('aria-label', isDark ? 'Ubah ke tema terang' : 'Ubah ke tema gelap');
    btn.setAttribute('title', isDark ? 'Ubah ke tema terang' : 'Ubah ke tema gelap');
    if (icon) {
      icon.className = `bi ${isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`;
    }
    if (label) {
      label.textContent = isDark ? 'Terang' : 'Gelap';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(getStoredScheme());

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-bs-theme') || 'light';
      const target = current === 'dark' ? 'light' : 'dark';
      const system = getSystemScheme();
      try {
        if (target === system) {
          localStorage.removeItem('color-scheme');
          applyTheme(null);
        } else {
          localStorage.setItem('color-scheme', target);
          applyTheme(target);
        }
      } catch {
        applyTheme(target);
      }
    });
  });

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', () => {
    applyTheme(getStoredScheme());
  });

  // Initialize Tom Select elements
  document.querySelectorAll('select.js-tom-select').forEach((el) => {
    if (el.tomselect) return;
    const allowCreate = el.dataset.create === 'true';
    new TomSelect(el, {
      create: allowCreate,
      persist: false,
      plugins: el.multiple ? ['remove_button'] : [],
      placeholder: el.dataset.placeholder || 'Pilih...',
    });
  });
});

Alpine.start();
