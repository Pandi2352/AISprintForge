import { useMemo, useState, useCallback, type ReactNode } from 'react';
import type { AuthSession, User } from '@/types';
import { APP_CONSTANTS } from '@/constants';
import { AuthContext } from './auth.context';

function loadUserFromStorage() {
  const raw = localStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.AUTH_USER);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as User;
  } catch {
    localStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.AUTH_USER);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadUserFromStorage);

  const login = useCallback((session: AuthSession) => {
    localStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.AUTH_TOKEN, session.accessToken);
    localStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.REFRESH_TOKEN, session.refreshToken);
    localStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.AUTH_USER, JSON.stringify(session.user));
    setUser(session.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.AUTH_USER);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, logout }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
