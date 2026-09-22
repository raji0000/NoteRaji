// This file intentionally exports both the provider component and the
// useAuth hook (standard React context pattern).
/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('noteraji_user')) || null;
    } catch {
      return null;
    }
  });
  // Start loading only when a token exists that needs verifying.
  const [loading, setLoading] = useState(
    () => !!localStorage.getItem('noteraji_token'),
  );

  // On reload: if a token exists, re-fetch the profile to confirm it is alive.
  useEffect(() => {
    if (!localStorage.getItem('noteraji_token')) return;
    let alive = true;
    api
      .get('/profile')
      .then((res) => {
        if (!alive) return;
        setUser(res.data.user);
        localStorage.setItem('noteraji_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        if (!alive) return;
        setUser(null); // interceptor already cleared the dead token
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const saveSession = (u, token) => {
    setUser(u);
    localStorage.setItem('noteraji_user', JSON.stringify(u));
    localStorage.setItem('noteraji_token', token);
  };

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    saveSession(res.data.user, res.data.token);
    return res.data.user;
  }, []);

  const register = useCallback(async (name, email, password, password_confirmation) => {
    const res = await api.post('/auth/register', { name, email, password, password_confirmation });
    saveSession(res.data.user, res.data.token);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Even if the request fails the local session is over.
    }
    setUser(null);
    localStorage.removeItem('noteraji_user');
    localStorage.removeItem('noteraji_token');
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
