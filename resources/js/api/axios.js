import axios from 'axios';

const TOKEN_KEY = 'pbm_auth_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let authFailureHandler = null;
let toastHandler = null;

export function registerAuthFailureHandler(handler) {
  authFailureHandler = handler;
}

export function registerToastHandler(handler) {
  toastHandler = handler;
}

export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) || window.localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function getTokenStorageMode() {
  try {
    if (window.sessionStorage.getItem(TOKEN_KEY)) {
      return 'session';
    }
    if (window.localStorage.getItem(TOKEN_KEY)) {
      return 'local';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'session';
}

export function setStoredToken(token, remember = false) {
  try {
    if (remember) {
      window.localStorage.setItem(TOKEN_KEY, token);
      window.sessionStorage.removeItem(TOKEN_KEY);
    } else {
      window.sessionStorage.setItem(TOKEN_KEY, token);
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearStoredToken() {
  try {
    if (window.sessionStorage.getItem(TOKEN_KEY)) {
      window.sessionStorage.removeItem(TOKEN_KEY);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const method = (response?.config?.method || '').toLowerCase();
    const requestUrl = response?.config?.url || '';
    const isAuthEndpoint = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/logout');

    if (['post', 'put', 'patch', 'delete'].includes(method) && !isAuthEndpoint && typeof toastHandler === 'function') {
      let action = 'create';
      if (method === 'delete') {
        action = 'delete';
      } else if (method === 'put' || method === 'patch' || requestUrl.includes('toggle-active') || requestUrl.includes('issue')) {
        action = 'update';
      }

      toastHandler({
        action,
        message: response?.data?.message || 'Perubahan berhasil disimpan.',
      });
    }

    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.data?.code;
    const requestUrl = error?.config?.url || '';
    const method = (error?.config?.method || '').toLowerCase();
    const isLoginRequest = requestUrl.includes('/auth/login');

    if (!isLoginRequest && (status === 401 || (status === 403 && code === 'ACCOUNT_DISABLED'))) {
      clearStoredToken();
      if (typeof authFailureHandler === 'function') {
        authFailureHandler({
          status,
          code,
          message: error?.response?.data?.message || 'Sesi Anda telah berakhir. Silakan masuk kembali.',
        });
      }
    } else if (
      !isLoginRequest &&
      ['get', 'post', 'put', 'patch', 'delete'].includes(method) &&
      typeof toastHandler === 'function' &&
      error?.response?.data?.message
    ) {
      toastHandler({
        action: 'error',
        message: error.response.data.message,
      });
    }

    return Promise.reject(error);
  },
);

export default api;
