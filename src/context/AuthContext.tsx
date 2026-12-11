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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsReady(true);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const authenticated = authenticateUser(email, password);
      if (!authenticated) return false;
      setUser(authenticated);
      storeUser(authenticated);
      return true;
    },
    []
  );

  const logout = useCallback(() => {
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
