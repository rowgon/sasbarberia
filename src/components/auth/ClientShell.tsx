'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getHomeRouteForRole, routeRequiresAuth } from '@/types/auth';

export function ClientShell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isReady } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isReady) return;

    const requirement = routeRequiresAuth(pathname);

    if (!requirement) {
      if (isAuthenticated && user && pathname === '/login') {
        router.push(getHomeRouteForRole(user.role, user.branchId));
      }
      return;
    }

    if (!isAuthenticated || !user) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    if (!requirement.allowedRoles.includes(user.role)) {
      router.push(getHomeRouteForRole(user.role, user.branchId));
    }
  }, [pathname, isAuthenticated, user, isReady, router]);

  return <>{children}</>;
}
