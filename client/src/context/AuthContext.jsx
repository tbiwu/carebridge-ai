import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [selectedPatientId, setSelectedPatientId] = useState(
    () => localStorage.getItem('carebridge.patientId') || ''
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function boot() {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.me();
        setUser(data.user);
        if (!selectedPatientId && data.user.patientId) {
          setSelectedPatientId(data.user.patientId);
        }
      } catch {
        setToken('');
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    boot();
  }, []);

  useEffect(() => {
    if (selectedPatientId) localStorage.setItem('carebridge.patientId', selectedPatientId);
    else localStorage.removeItem('carebridge.patientId');
  }, [selectedPatientId]);

  const value = useMemo(
    () => ({
      user,
      loading,
      selectedPatientId,
      setSelectedPatientId,
      async login(email, password) {
        const data = await api.login(email, password);
        setToken(data.token);
        setUser(data.user);
        const nextPatient = data.user.patientId || '';
        setSelectedPatientId(nextPatient);
        return data.user;
      },
      async logout() {
        try {
          await api.logout();
        } catch {
          /* still clear locally */
        }
        setToken('');
        setUser(null);
        setSelectedPatientId('');
      }
    }),
    [user, loading, selectedPatientId]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
