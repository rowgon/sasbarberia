export type SaaSModuleId =
  | 'dashboard'
  | 'agenda'
  | 'clientes'
  | 'servicios'
  | 'pos'
  | 'caja'
  | 'inventario'
  | 'personal'
  | 'kiosco'
  | 'reportes'
  | 'configuracion'
  | 'barbero'
  | 'booking';

export interface SaaSModuleDef {
  id: SaaSModuleId;
  href: string;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  category: 'core' | 'sales' | 'team' | 'portals';
}

export const SAAS_MODULES: SaaSModuleDef[] = [
  {
    id: 'dashboard',
    href: '/',
    nameEs: 'Panel principal',
    nameEn: 'Dashboard',
    descEs: 'KPIs, gráficas de ingresos, ventas por servicio y resumen diario',
    descEn: 'KPIs, revenue charts, service mix and daily overview',
    category: 'core',
  },
  {
    id: 'agenda',
    href: '/agenda',
    nameEs: 'Agenda',
    nameEn: 'Schedule',
    descEs: 'Calendario multi-barbero, estados de cita y alta manual',
    descEn: 'Multi-barber calendar, appointment statuses and booking',
    category: 'core',
  },
  {
    id: 'clientes',
    href: '/clientes',
    nameEs: 'Clientes',
    nameEn: 'Customers',
    descEs: 'Directorio CRM, historial de visitas y notas',
    descEn: 'CRM directory, visit history and notes',
    category: 'core',
  },
  {
    id: 'servicios',
    href: '/servicios',
    nameEs: 'Servicios',
    nameEn: 'Services',
    descEs: 'Catálogo de cortes, rituales, precios y duraciones',
    descEn: 'Catalog of haircuts, rituals, pricing and durations',
    category: 'core',
  },
  {
    id: 'pos',
    href: '/pos',
    nameEs: 'Punto de venta',
    nameEn: 'Point of Sale',
    descEs: 'Cobro rápido de servicios y productos con propinas y descuentos',
    descEn: 'Fast checkout for services and products with tips and discounts',
    category: 'sales',
  },
  {
    id: 'caja',
    href: '/caja',
    nameEs: 'Caja',
    nameEn: 'Cash Register',
    descEs: 'Apertura, movimientos de efectivo, retiros y corte de caja',
    descEn: 'Register open/close, cash movements and shift reconciliation',
    category: 'sales',
  },
  {
    id: 'inventario',
    href: '/inventario',
    nameEs: 'Inventario',
    nameEn: 'Inventory',
    descEs: 'Control de stock, alertas de existencias bajas y entradas',
    descEn: 'Stock tracking, low-stock alerts and restock entries',
    category: 'sales',
  },
  {
    id: 'personal',
    href: '/personal',
    nameEs: 'Personal',
    nameEn: 'Staff',
    descEs: 'Equipo de barberos, comisiones, asistencia, horarios y QR personal',
    descEn: 'Barbers team, commissions, attendance, schedules and personal QR',
    category: 'team',
  },
  {
    id: 'kiosco',
    href: '/kiosco',
    nameEs: 'Kiosco',
    nameEn: 'Kiosk',
    descEs: 'Checador en tablet de recepción con PIN y QR rotativo (30s)',
    descEn: 'Front-desk tablet check-in with PIN and 30s rotating QR',
    category: 'team',
  },
  {
    id: 'reportes',
    href: '/reportes',
    nameEs: 'Reportes',
    nameEn: 'Reports',
    descEs: 'Analítica financiera, productividad y exportación CSV',
    descEn: 'Financial analytics, productivity and CSV export',
    category: 'core',
  },
  {
    id: 'configuracion',
    href: '/configuracion',
    nameEs: 'Configuración',
    nameEn: 'Settings',
    descEs: 'Gestión de sucursales (sedes), GPS, QR por sede y preferencias',
    descEn: 'Branch management, GPS geofence, branch QR and preferences',
    category: 'core',
  },
  {
    id: 'barbero',
    href: '/barbero',
    nameEs: 'Portal Barbero (GPS)',
    nameEn: 'Barber Portal (GPS)',
    descEs: 'App móvil del barbero con geocerca GPS anti-trampa y Device Lock',
    descEn: 'Barber mobile portal with anti-cheat GPS geofence & Device Lock',
    category: 'portals',
  },
  {
    id: 'booking',
    href: '/booking',
    nameEs: 'Reservas Públicas (QR)',
    nameEn: 'Public Booking (QR)',
    descEs: 'Agendador en línea en 4 pasos para clientes finales',
    descEn: '4-step online booking wizard for end customers',
    category: 'portals',
  },
];

export const DEFAULT_ENABLED_MODULES: Record<SaaSModuleId, boolean> = {
  dashboard: true,
  agenda: true,
  clientes: true,
  servicios: true,
  pos: true,
  caja: true,
  inventario: true,
  personal: true,
  kiosco: true,
  reportes: true,
  configuracion: true,
  barbero: true,
  booking: true,
};

export function getModuleForPathname(pathname: string): SaaSModuleId | null {
  if (pathname === '/') return 'dashboard';
  for (const mod of SAAS_MODULES) {
    if (mod.href !== '/' && pathname.startsWith(mod.href)) {
      return mod.id;
    }
  }
  return null;
}
