import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as fbUpdateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import api, { setAuthTokenGetter } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [integrations, setIntegrations] = useState(null);
  const [authMode, setAuthMode] = useState(isFirebaseConfigured ? 'firebase' : 'local_dev');

  const fetchHealth = useCallback(async () => {
    try {
      const { data } = await api.get('/api/health');
      setIntegrations(data.integrations);
      if (data.integrations?.firebase?.configured && isFirebaseConfigured) {
        setAuthMode('firebase');
      } else {
        setAuthMode('local_dev');
      }
    } catch {
      // Backend might be offline during initial load
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  useEffect(() => {
    const useFirebase = isFirebaseConfigured && auth;

    if (useFirebase) {
      setAuthTokenGetter(async () => {
        if (auth.currentUser) {
          return auth.currentUser.getIdToken();
        }
        return localStorage.getItem('ecotrack_token');
      });

      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          try {
            const token = await fbUser.getIdToken();
            localStorage.setItem('ecotrack_token', token);
            const { data } = await api.post('/api/auth/sync', {
              name: fbUser.displayName || fbUser.email?.split('@')[0],
            });
            setUser(data.user);
          } catch {
            setUser({
              uid: fbUser.uid,
              email: fbUser.email,
              name: fbUser.displayName || fbUser.email?.split('@')[0],
            });
          }
        } else {
          localStorage.removeItem('ecotrack_token');
          setUser(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    }

    // Local development token auth fallback (when Firebase keys aren't configured yet)
    setAuthTokenGetter(() => localStorage.getItem('ecotrack_token'));
    const token = localStorage.getItem('ecotrack_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/api/auth/profile')
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('ecotrack_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const register = async ({ name, email, password }) => {
    if (authMode === 'firebase' && auth) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await fbUpdateProfile(cred.user, { displayName: name });
      const token = await cred.user.getIdToken(true);
      localStorage.setItem('ecotrack_token', token);
      const { data } = await api.post('/api/auth/sync', { name });
      setUser(data.user);
      return data.user;
    }

    const { data } = await api.post('/api/auth/register', { name, email, password });
    localStorage.setItem('ecotrack_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const login = async ({ email, password }) => {
    if (authMode === 'firebase' && auth) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const token = await cred.user.getIdToken();
      localStorage.setItem('ecotrack_token', token);
      const { data } = await api.post('/api/auth/sync', {});
      setUser(data.user);
      return data.user;
    }

    const { data } = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('ecotrack_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    if (authMode === 'firebase' && auth) {
      await signOut(auth);
    }
    localStorage.removeItem('ecotrack_token');
    setUser(null);
  };

  const refreshProfile = async () => {
    const { data } = await api.get('/api/auth/profile');
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authMode,
        integrations,
        fetchHealth,
        register,
        login,
        logout,
        refreshProfile,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
