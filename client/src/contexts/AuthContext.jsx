import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import api, { setTokenAccessors } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const accessTokenRef = useRef(null);

  const getAccessToken = useCallback(() => accessTokenRef.current, []);
  const setAccessToken = useCallback((token) => {
    accessTokenRef.current = token;
  }, []);

  const refreshToken = useCallback(async () => {
    try {
      const res = await api.post('/auth/refresh', {}, { withCredentials: true, _skipAuthRetry: true });
      const payload = res.data?.data || res.data;
      accessTokenRef.current = payload.accessToken;
      setUser(payload.user);
      return payload.accessToken;
    } catch {
      accessTokenRef.current = null;
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    setTokenAccessors(getAccessToken, refreshToken);
    refreshToken().finally(() => setLoading(false));
  }, [getAccessToken, refreshToken]);

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password }, { withCredentials: true });
    const payload = res.data?.data || res.data;
    accessTokenRef.current = payload.accessToken;
    setUser(payload.user);
    return payload.user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await api.post('/auth/register', data, { withCredentials: true });
    const payload = res.data?.data || res.data;
    accessTokenRef.current = payload.accessToken;
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', {}, { withCredentials: true });
    } catch {
      // ignore
    }
    accessTokenRef.current = null;
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      return roles.includes(user.role) || user.role === 'ADMIN';
    },
    [user]
  );

  const isAuthenticated = !!user;

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshToken,
    hasRole,
    getAccessToken,
    setAccessToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export default AuthContext;
