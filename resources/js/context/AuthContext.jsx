import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, {
  clearStoredToken,
  getStoredToken,
  getTokenStorageMode,
  registerAuthFailureHandler,
  setStoredToken,
} from '../api/axios';

const AuthContext = createContext(null);
const USER_CACHE_KEY = 'pbm_user_cache';

function readCachedUser() {
  try {
    const raw = window.localStorage.getItem(USER_CACHE_KEY) || window.sessionStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(userData, remember) {
  try {
    window.localStorage.removeItem(USER_CACHE_KEY);
    window.sessionStorage.removeItem(USER_CACHE_KEY);
    if (!userData) return;
    const storage = remember ? window.localStorage : window.sessionStorage;
    storage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [storageMode, setStorageMode] = useState(() => getTokenStorageMode());
  const [user, setUser] = useState(() => (getStoredToken() ? readCachedUser() : null));
  const [loading, setLoading] = useState(() => Boolean(getStoredToken() && !readCachedUser()));
  const [authNotice, setAuthNotice] = useState(null);

  const resetSession = useCallback((notice = null) => {
    clearStoredToken();
    writeCachedUser(null, false);
    setToken(null);
    setUser(null);
    if (notice) {
      setAuthNotice(notice);
    }
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(({ message }) => {
      resetSession(message);
    });
    return () => registerAuthFailureHandler(null);
  }, [resetSession]);

  const fetchMe = useCallback(async ({ background = false } = {}) => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setLoading(false);
      return null;
    }

    if (!background) {
      setLoading(true);
    }
    try {
      const response = await api.get('/auth/me');
      const fetchedUser = response.data?.data?.user ?? null;
      const mode = getTokenStorageMode();
      writeCachedUser(fetchedUser, mode === 'local');
      setUser(fetchedUser);
      setToken(activeToken);
      setStorageMode(mode);
      return fetchedUser;
    } catch {
      resetSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [resetSession]);

  useEffect(() => {
    if (token) {
      fetchMe({ background: Boolean(user) });
    } else {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async ({ email, password, remember = false }) => {
    setAuthNotice(null);
    const response = await api.post('/auth/login', {
      email,
      password,
      device_name: remember ? 'pbm-web-persistent' : 'pbm-web-tab',
    });

    const payload = response.data?.data;
    if (!payload?.token || !payload?.user) {
      throw new Error('Respons login tidak valid.');
    }

    setStoredToken(payload.token, remember);
    writeCachedUser(payload.user, remember);
    setToken(payload.token);
    setStorageMode(remember ? 'local' : 'session');
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await api.post('/auth/logout');
      }
    } catch {
      // Proceed to clear local/session token even if token was already invalidated
    } finally {
      resetSession(null);
    }
  }, [resetSession]);

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user?.role) {
        return false;
      }
      if (!allowedRoles || allowedRoles.length === 0) {
        return true;
      }
      const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
      return list.includes(user.role);
    },
    [user],
  );

  const hasPermission = useCallback(
    (permission) => {
      const perms = user?.permissions ?? [];
      return perms.includes('*') || perms.includes(permission);
    },
    [user],
  );

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      storageMode,
      authNotice,
      isAuthenticated: Boolean(user && token),
      login,
      logout,
      fetchMe,
      hasRole,
      hasPermission,
      clearAuthNotice,
    }),
    [user, token, loading, storageMode, authNotice, login, logout, fetchMe, hasRole, hasPermission, clearAuthNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
