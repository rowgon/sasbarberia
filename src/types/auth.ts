export type UserRole = 'superadmin' | 'owner' | 'barber' | 'customer';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  branchId?: string;
  barberId?: string;
  tenantId?: string;
}

type DemoUser = User & { password: string };

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isReady: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  hasRole: (role: UserRole) => boolean;
  canAccess: (pathname: string) => boolean;
}

const DEMO_USERS: DemoUser[] = [
  {
    id: 'user-1',
    email: 'superadmin@barberos.app',
    password: 'admin123',
    name: 'Super Administrador',
    role: 'superadmin',
  },
  {
    id: 'user-2',
    email: 'owner@barberos.app',
    password: 'owner123',
    name: 'Dueño Barber Shop',
    role: 'owner',
    branchId: 'recreo',
    tenantId: 'tenant-1',
  },
  {
    id: 'user-3',
    email: 'barber@barberos.app',
    password: 'barber123',
    name: 'Mateo Silva',
    role: 'barber',
    branchId: 'recreo',
    barberId: 'barber-mateo',
    tenantId: 'tenant-1',
  },
  {
    id: 'user-3b',
    email: 'mateo@barberos.example',
    password: '1234',
    name: 'Mateo Silva',
    role: 'barber',
    branchId: 'recreo',
    barberId: 'barber-mateo',
    tenantId: 'tenant-1',
  },
  {
    id: 'user-3c',
    email: 'carlos@barberos.example',
    password: '2345',
    name: 'Carlos Ruiz',
    role: 'barber',
    branchId: 'recreo',
    barberId: 'barber-carlos',
  },
  {
    id: 'user-3d',
    email: 'diego@barberos.example',
    password: '3456',
    name: 'Diego Vega',
    role: 'barber',
    branchId: 'polanco',
    barberId: 'barber-diego',
  },
  {
    id: 'user-4',
    email: 'customer@barberos.app',
    password: 'customer123',
    name: 'Fernando Reyes',
    role: 'customer',
    branchId: 'recreo',
    tenantId: 'tenant-1',
  },
];

const AUTH_STORAGE_KEY = 'barberos:auth';

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function storeUser(user: User | null) {
  if (typeof window === 'undefined') return;
  if (user) {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

export function authenticateUser(email: string, password: string): User | null {
  const user = DEMO_USERS.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    branchId: user.branchId,
    barberId: user.barberId,
    tenantId: user.tenantId,
  };
}

export function getHomeRouteForRole(role: UserRole, branchId?: string): string {
  if (role === 'superadmin') return '/superadmin';
  if (role === 'barber') return '/barbero';
  if (role === 'customer') return `/booking/${branchId || 'recreo'}`;
  return '/';
}

export function routeRequiresAuth(pathname: string): { required: true; allowedRoles: UserRole[] } | null {
  if (pathname === '/login' || pathname.startsWith('/booking')) {
    return null;
  }

  if (pathname.startsWith('/superadmin')) {
    return { required: true, allowedRoles: ['superadmin'] };
  }
  if (pathname.startsWith('/barbero')) {
    return { required: true, allowedRoles: ['superadmin', 'owner', 'barber'] };
  }
  if (
    pathname.startsWith('/agenda') ||
    pathname.startsWith('/caja') ||
    pathname.startsWith('/pos')
  ) {
    return { required: true, allowedRoles: ['superadmin', 'owner', 'barber'] };
  }
  if (
    pathname === '/' ||
    pathname.startsWith('/clientes') ||
    pathname.startsWith('/servicios') ||
    pathname.startsWith('/inventario') ||
    pathname.startsWith('/personal') ||
    pathname.startsWith('/reportes') ||
    pathname.startsWith('/configuracion') ||
    pathname.startsWith('/kiosco')
  ) {
    return { required: true, allowedRoles: ['superadmin', 'owner'] };
  }

  return { required: true, allowedRoles: ['superadmin', 'owner'] };
}

export { AUTH_STORAGE_KEY, getStoredUser, storeUser };
