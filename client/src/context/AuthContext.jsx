import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../utils/api.js';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('lynk_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('lynk_token') || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* Persist token in api helper whenever it changes */
  useEffect(() => {
    if (token) {
      localStorage.setItem('lynk_token', token);
    } else {
      localStorage.removeItem('lynk_token');
    }
  }, [token]);

  const login = useCallback(async (username, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/login', { username, password });
      const payload = res.data || res;
      const { token: jwt, user: u } = payload;
      setToken(jwt);
      setUser(u);
      localStorage.setItem('lynk_user', JSON.stringify(u));
      return u;
    } catch (err) {
      const msg = err?.message || 'Login failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (username, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/register', { username, password });
      const payload = res.data || res;
      const { token: jwt, user: u } = payload;
      setToken(jwt);
      setUser(u);
      localStorage.setItem('lynk_user', JSON.stringify(u));
      return u;
    } catch (err) {
      const msg = err?.message || 'Registration failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('lynk_user');
    localStorage.removeItem('lynk_token');
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, register, logout, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}
