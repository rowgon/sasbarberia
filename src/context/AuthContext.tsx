'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthContextValue, User, UserRole } from '@/types/auth';
import {
  authenticateUser,
  getStoredUser,
  storeUser,
  routeRequiresAuth,
} from '@/types/auth';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    return getStoredUser();
  });
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: User | null } | null) => {
        if (!active) return;
        if (data?.user) {
          setUser(data.user);
          storeUser(data.user);
        }
        setIsReady(true);
      })
      .catch(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        if (res.ok) {
          const data = (await res.json()) as { user?: User };
          if (data.user) {
            setUser(data.user);
            storeUser(data.user);
            return true;
          }
        }
      } catch {
        // Fallback for offline/unit test environments
      }
      const authenticated = authenticateUser(email, password);
      if (!authenticated) return false;
      setUser(authenticated);
      storeUser(authenticated);
      return true;
    },
    []
  );

  const logout = useCallback(() => {
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    storeUser(null);
  }, []);

  const hasRole = useCallback(
    (role: UserRole): boolean => {
      return user?.role === role || user?.role === 'superadmin';
    },
    [user]
  );

  const canAccess = useCallback(
    (pathname: string): boolean => {
      if (!user) return false;
      const requirement = routeRequiresAuth(pathname);
      if (!requirement) return true;
      return requirement.allowedRoles.includes(user.role);
    },
    [user]
  );

  const isAuthenticated = !!user;

  const value: AuthContextValue = {
    user,
    isAuthenticated,
    isReady,
    login,
    logout,
    hasRole,
    canAccess,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
