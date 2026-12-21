export const APP_URL = import.meta.env.VITE_APP_URL || window.location.origin;
export const API_URL = import.meta.env.VITE_API_URL || '';

function joinUrl(base, path = '') {
  const cleanBase = base.replace(/\/+$/, '');
  const cleanPath = path.replace(/^\/+/, '');
  return cleanPath ? `${cleanBase}/${cleanPath}` : cleanBase;
}

export function appUrl(path = '') {
  return joinUrl(APP_URL, path);
}

export function apiUrl(path = '') {
  return joinUrl(API_URL, path);
}
