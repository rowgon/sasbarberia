'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { routeRequiresAuth } from '@/types/auth';

export function ClientShell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isReady } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isReady) return;

    const requirement = routeRequiresAuth(pathname);

    // Public routes (login, home) — if authenticated, redirect to dashboard
    if (!requirement) {
      if (isAuthenticated && pathname === '/login') {
        router.push('/');
      }
      return;
    }

    // Protected routes
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    // Role-based access
    if (requirement && !requirement.allowedRoles.includes(user!.role)) {
      router.push('/');
      return;
    }
  }, [pathname, isAuthenticated, user, isReady, router]);

  return <>{children}</>;
}
