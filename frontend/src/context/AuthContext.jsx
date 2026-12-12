import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClerkProvider, useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/react';
import api, { setTokenGetter } from '../api/client';

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';
export const isClerkEnabled = Boolean(CLERK_KEY && !CLERK_KEY.includes('YOUR_'));

const AuthContext = createContext(null);

function ClerkAuthSync({ children }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const [dbUser, setDbUser] = useState(() => {
    try {
      const cached = sessionStorage.getItem('toolsbar_db_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => !sessionStorage.getItem('toolsbar_db_user'));
  const [dbError, setDbError] = useState(null);

  const syncWithBackend = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      sessionStorage.removeItem('toolsbar_db_user');
      localStorage.removeItem('toolsbar_clerk_token');
      setDbUser(null);
      setLoading(false);
      return;
    }
    try {
      setTokenGetter(async () => {
        const t = await getToken();
        if (t) localStorage.setItem('toolsbar_clerk_token', t);
        return t;
      });
      const t = await getToken();
      if (t) localStorage.setItem('toolsbar_clerk_token', t);
      const res = await api.get('/auth/me');
      setDbUser(res.data.user);
      sessionStorage.setItem('toolsbar_db_user', JSON.stringify(res.data.user));
      setDbError(null);
    } catch (err) {
      setDbError(err.response?.data?.error || 'Backend unavailable');
    } finally {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => {
    syncWithBackend();
  }, [syncWithBackend]);

  // Keep Clerk short-lived token fresh in localStorage for ToolsBar Chrome Extension
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const interval = setInterval(async () => {
      try {
        const t = await getToken();
        if (t) localStorage.setItem('toolsbar_clerk_token', t);
      } catch {}
    }, 45000);
    return () => clearInterval(interval);
  }, [isLoaded, isSignedIn, getToken]);

  const logout = async () => {
    sessionStorage.removeItem('toolsbar_db_user');
    localStorage.removeItem('toolsbar_clerk_token');
    localStorage.removeItem('toolsbar_dash_activity');
    await signOut();
    setDbUser(null);
  };

  // 10-minute idle auto-logout across all dashboards (does not affect already-open tool tabs)
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const IDLE_MS = 10 * 60 * 1000;
    const KEY = 'toolsbar_dash_activity';
    const existing = Number(localStorage.getItem(KEY) || 0);
    if (existing && Date.now() - existing >= IDLE_MS) {
      logout();
      return;
    }
    let lastWrite = 0;
    const touch = () => {
      const now = Date.now();
      if (now - lastWrite > 10000) {
        lastWrite = now;
        localStorage.setItem(KEY, String(now));
      }
    };
    touch();
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(ev => window.addEventListener(ev, touch, { passive: true }));
    const checkIdle = () => {
      const last = Number(localStorage.getItem(KEY) || 0);
      if (last && Date.now() - last >= IDLE_MS) {
        logout();
      }
    };
    const timer = setInterval(checkIdle, 30000);
    window.addEventListener('focus', checkIdle);
    const onSecurityLockout = () => logout();
    window.addEventListener('toolsbar:security-lockout', onSecurityLockout);
    if (document.documentElement?.getAttribute('data-toolsbar-security') === 'blocked') {
      logout();
    }
    return () => {
      events.forEach(ev => window.removeEventListener(ev, touch));
      window.removeEventListener('focus', checkIdle);
      window.removeEventListener('toolsbar:security-lockout', onSecurityLockout);
      clearInterval(timer);
    };
  }, [isLoaded, isSignedIn]);

  return (
    <AuthContext.Provider value={{
      user: dbUser,
      clerkUser,
      isSignedIn,
      loading: !isLoaded || loading,
      dbError,
      isAdmin: ['SUPER_ADMIN', 'ADMIN', 'SUPPORT'].includes(dbUser?.role),
      isSuperAdmin: dbUser?.role === 'SUPER_ADMIN',
      isClerkEnabled: true,
      refreshUser: syncWithBackend,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

function LocalFallbackAuth({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('toolsbar_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('toolsbar_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('toolsbar_user', JSON.stringify(res.data.user));
      setDbError(null);
    } catch (err) {
      if (err.response?.status === 503) {
        setDbError(err.response.data.error);
      } else {
        localStorage.removeItem('toolsbar_token');
        localStorage.removeItem('toolsbar_user');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('toolsbar_token', res.data.token);
    localStorage.setItem('toolsbar_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const register = async (email, password, name) => {
    const res = await api.post('/auth/register', { email, password, name });
    localStorage.setItem('toolsbar_token', res.data.token);
    localStorage.setItem('toolsbar_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('toolsbar_token');
    localStorage.removeItem('toolsbar_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isSignedIn: Boolean(user),
      loading,
      dbError,
      isAdmin: ['SUPER_ADMIN', 'ADMIN', 'SUPPORT'].includes(user?.role),
      isSuperAdmin: user?.role === 'SUPER_ADMIN',
      isClerkEnabled: false,
      login,
      register,
      refreshUser,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();

  if (isClerkEnabled) {
    return (
      <ClerkProvider
        publishableKey={CLERK_KEY}
        signInUrl="/login"
        signUpUrl="/register"
        signInFallbackRedirectUrl="/members-dashboard"
        signUpFallbackRedirectUrl="/members-dashboard"
        routerPush={(to) => navigate(to)}
        routerReplace={(to) => navigate(to, { replace: true })}
      >
        <ClerkAuthSync>{children}</ClerkAuthSync>
      </ClerkProvider>
    );
  }
  return <LocalFallbackAuth>{children}</LocalFallbackAuth>;
}

export const useAuth = () => useContext(AuthContext);
