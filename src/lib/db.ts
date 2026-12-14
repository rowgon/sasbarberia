import fs from 'node:fs';
import path from 'node:path';
import type {
  Appointment,
  Barber,
  Branch,
  CashRegisterState,
  Customer,
  NotificationItem,
  Product,
  Sale,
  Service,
  AttendanceRecord,
} from '@/types/barberos';

export type TenantPlanTier = 'basic' | 'pro' | 'premium';
export type TenantStatus = 'active' | 'trial' | 'suspended';

export interface TenantRecord {
  id: string;
  name: string;
  owner: string;
  email: string;
  city: string;
  plan: TenantPlanTier;
  status: TenantStatus;
  branchesCount: number;
  employeesCount: number;
  monthlyFee: number;
  appointmentsMonth: number;
  createdAt: string;
}

const TODAY_ISO = new Date().toISOString().slice(0, 10);

// In-memory server database. In production, replace with SQLite/PostgreSQL.
class ServerDB {
  branches: Branch[] = [
    {
      id: 'centro',
      name: 'Sucursal Centro',
      address: 'Av. Álvaro Obregón 142, Roma Norte, CDMX',
      phone: '+52 55 4120 8890',
      openHours: '09:00 - 21:00',
      lat: 19.4184,
      lng: -99.1618,
      geofenceRadiusM: 120,
    },
    {
      id: 'norte',
      name: 'Sucursal Norte',
      address: 'Av. Insurgentes Norte 890, Lindavista, CDMX',
      phone: '+52 55 5586 3412',
      openHours: '10:00 - 21:00',
      lat: 19.489,
      lng: -99.131,
      geofenceRadiusM: 120,
    },
  ];

  barbers: Barber[] = [
    {
      id: 'barber-mateo',
      name: 'Mateo Silva',
      role: 'Maestro Barbero',
      roleEn: 'Master Barber',
      branchId: 'centro',
      status: 'busy',
      commissionRate: 0.45,
      specialty: 'Corte clásico, navaja y diseño de barba',
      specialtyEn: 'Classic cut, straight razor & beard sculpting',
      phone: '+52 55 3102 4411',
      avatarInitials: 'MS',
      completedToday: 6,
      revenueToday: 2940,
    },
    {
      id: 'barber-carlos',
      name: 'Carlos Ruiz',
      role: 'Barbero Senior',
      roleEn: 'Senior Barber',
      branchId: 'centro',
      status: 'available',
      commissionRate: 0.4,
      specialty: 'Fade degradado, crop texturizado',
      specialtyEn: 'Skin fade, textured crop',
      phone: '+52 55 2890 7734',
      avatarInitials: 'CR',
      completedToday: 5,
      revenueToday: 2180,
    },
    {
      id: 'barber-diego',
      name: 'Diego Vega',
      role: 'Especialista en Barba',
      roleEn: 'Beard Specialist',
      branchId: 'norte',
      status: 'available',
      commissionRate: 0.4,
      specialty: 'Ritual de toalla caliente y perfilado',
      specialtyEn: 'Hot towel ritual & beard detailing',
      phone: '+52 55 6120 9981',
      avatarInitials: 'DV',
      completedToday: 4,
      revenueToday: 1640,
    },
  ];

  services: Service[] = [
    {
      id: 'srv-corte-clasico',
      name: 'Corte Clásico',
      nameEn: 'Classic Haircut',
      category: 'haircut',
      durationMin: 30,
      price: 320,
      active: true,
      description: 'Corte a tijera y máquina con lavado y peinado.',
      descriptionEn: 'Scissor and clipper cut with wash and styling.',
    },
    {
      id: 'srv-corte-barba',
      name: 'Corte Clásico + Barba',
      nameEn: 'Classic Cut + Beard',
      category: 'combo',
      durationMin: 50,
      price: 520,
      active: true,
      description: 'Servicio completo con ritual de toalla caliente.',
      descriptionEn: 'Full service with hot towel beard ritual.',
    },
    {
      id: 'srv-fade',
      name: 'Fade Degradado',
      nameEn: 'Skin Fade',
      category: 'haircut',
      durationMin: 40,
      price: 360,
      active: true,
      description: 'Degradado de precisión a navaja o shaver.',
      descriptionEn: 'Precision skin fade with razor or foil shaver.',
    },
    {
      id: 'srv-ritual-barba',
      name: 'Ritual de Barba',
      nameEn: 'Beard Ritual',
      category: 'beard',
      durationMin: 30,
      price: 280,
      active: true,
      description: 'Perfilado a navaja, vaporizador y aceite esencial.',
      descriptionEn: 'Straight-razor lineup, steam and essential oil.',
    },
    {
      id: 'srv-afeitado',
      name: 'Afeitado Tradicional',
      nameEn: 'Traditional Shave',
      category: 'beard',
      durationMin: 30,
      price: 300,
      active: true,
      description: 'Afeitado al ras con espuma tibia y bálsamo.',
      descriptionEn: 'Close shave with warm lather and soothing balm.',
    },
    {
      id: 'srv-capilar',
      name: 'Tratamiento Capilar',
      nameEn: 'Scalp Treatment',
      category: 'treatment',
      durationMin: 25,
      price: 250,
      active: true,
      description: 'Exfoliación e hidratación profunda de cuero cabelludo.',
      descriptionEn: 'Deep scalp exfoliation and hydration.',
    },
  ];

  products: Product[] = [
    {
      id: 'prod-pomada-mate',
      sku: 'BOS-PM-01',
      name: 'Pomada Mate Clay',
      nameEn: 'Matte Clay Pomade',
      category: 'styling',
      price: 380,
      cost: 165,
      stock: 4,
      minStock: 6,
      branchId: 'centro',
      active: true,
    },
    {
      id: 'prod-aceite-cedro',
      sku: 'BOS-AB-02',
      name: 'Aceite para Barba Cedro',
      nameEn: 'Cedarwood Beard Oil',
      category: 'beard_care',
      price: 340,
      cost: 140,
      stock: 14,
      minStock: 5,
      branchId: 'centro',
      active: true,
    },
    {
      id: 'prod-cera-brillo',
      sku: 'BOS-CB-03',
      name: 'Cera Brillo Natural',
      nameEn: 'Natural Shine Wax',
      category: 'styling',
      price: 350,
      cost: 150,
      stock: 11,
      minStock: 5,
      branchId: 'centro',
      active: true,
    },
    {
      id: 'prod-aftershave',
      sku: 'BOS-AS-04',
      name: 'Bálsamo Aftershave',
      nameEn: 'Soothing Aftershave Balm',
      category: 'beard_care',
      price: 310,
      cost: 130,
      stock: 3,
      minStock: 5,
      branchId: 'norte',
      active: true,
    },
    {
      id: 'prod-shampoo-carbon',
      sku: 'BOS-SC-05',
      name: 'Shampoo Carbón Activado',
      nameEn: 'Activated Charcoal Shampoo',
      category: 'hair_care',
      price: 290,
      cost: 120,
      stock: 18,
      minStock: 6,
      branchId: 'centro',
      active: true,
    },
    {
      id: 'prod-cepillo-jabali',
      sku: 'BOS-CJ-06',
      name: 'Cepillo Cerda de Jabalí',
      nameEn: 'Boar Bristle Brush',
      category: 'tools',
      price: 420,
      cost: 190,
      stock: 7,
      minStock: 4,
      branchId: 'norte',
      active: true,
    },
  ];

  customers: Customer[] = [
    {
      id: 'cust-1',
      name: 'Fernando Reyes',
      phone: '+52 55 4892 1034',
      email: 'fernando.reyes@gmail.com',
      tier: 'vip',
      preferredBarberId: 'barber-mateo',
      branchId: 'centro',
      visits: 18,
      totalSpent: 9360,
      lastVisit: TODAY_ISO,
      notes: 'Prefiere navaja tibia y cero máquina en patillas.',
    },
    {
      id: 'cust-2',
      name: 'Alejandro Morales',
      phone: '+52 55 3214 8876',
      email: 'ale.morales@outlook.com',
      tier: 'vip',
      preferredBarberId: 'barber-carlos',
      branchId: 'centro',
      visits: 12,
      totalSpent: 4820,
      lastVisit: TODAY_ISO,
      notes: 'Mid fade #0.5 con textura arriba.',
    },
    {
      id: 'cust-3',
      name: 'Luis Ángel Mendoza',
      phone: '+52 55 7621 4409',
      tier: 'regular',
      preferredBarberId: 'barber-mateo',
      branchId: 'centro',
      visits: 6,
      totalSpent: 2140,
      lastVisit: '2026-11-24',
    },
    {
      id: 'cust-4',
      name: 'Roberto Navarro',
      phone: '+52 55 9012 3345',
      tier: 'regular',
      preferredBarberId: 'barber-diego',
      branchId: 'norte',
      visits: 9,
      totalSpent: 3420,
      lastVisit: '2026-11-29',
    },
    {
      id: 'cust-5',
      name: 'Emiliano Castro',
      phone: '+52 55 1123 6678',
      tier: 'new',
      preferredBarberId: 'barber-carlos',
      branchId: 'centro',
      visits: 1,
      totalSpent: 360,
      lastVisit: '2026-12-01',
    },
    {
      id: 'cust-6',
      name: 'Javier Ortega',
      phone: '+52 55 6543 2210',
      tier: 'vip',
      preferredBarberId: 'barber-diego',
      branchId: 'norte',
      visits: 15,
      totalSpent: 7100,
      lastVisit: TODAY_ISO,
    },
  ];

  appointments: Appointment[] = [
    {
      id: 'apt-101',
      branchId: 'centro',
      date: TODAY_ISO,
      time: '10:30',
      customerId: 'cust-1',
      customerName: 'Fernando Reyes',
      barberId: 'barber-mateo',
      barberName: 'Mateo Silva',
      serviceId: 'srv-corte-barba',
      serviceName: 'Corte Clásico + Barba',
      durationMin: 50,
      price: 520,
      status: 'confirmed',
    },
    {
      id: 'apt-102',
      branchId: 'centro',
      date: TODAY_ISO,
      time: '11:00',
      customerId: 'cust-2',
      customerName: 'Alejandro Morales',
      barberId: 'barber-carlos',
      barberName: 'Carlos Ruiz',
      serviceId: 'srv-fade',
      serviceName: 'Fade Degradado',
      durationMin: 40,
      price: 360,
      status: 'in_progress',
    },
    {
      id: 'apt-103',
      branchId: 'centro',
      date: TODAY_ISO,
      time: '12:00',
      customerId: 'cust-3',
      customerName: 'Luis Ángel Mendoza',
      barberId: 'barber-mateo',
      barberName: 'Mateo Silva',
      serviceId: 'srv-corte-clasico',
      serviceName: 'Corte Clásico',
      durationMin: 30,
      price: 320,
      status: 'pending',
    },
    {
      id: 'apt-104',
      branchId: 'centro',
      date: TODAY_ISO,
      time: '13:15',
      customerId: 'cust-5',
      customerName: 'Emiliano Castro',
      barberId: 'barber-carlos',
      barberName: 'Carlos Ruiz',
      serviceId: 'srv-corte-barba',
      serviceName: 'Corte Clásico + Barba',
      durationMin: 50,
      price: 520,
      status: 'confirmed',
    },
    {
      id: 'apt-105',
      branchId: 'norte',
      date: TODAY_ISO,
      time: '11:30',
      customerId: 'cust-4',
      customerName: 'Roberto Navarro',
      barberId: 'barber-diego',
      barberName: 'Diego Vega',
      serviceId: 'srv-ritual-barba',
      serviceName: 'Ritual de Barba',
      durationMin: 30,
      price: 280,
      status: 'completed',
    },
    {
      id: 'apt-106',
      branchId: 'norte',
      date: TODAY_ISO,
      time: '14:00',
      customerId: 'cust-6',
      customerName: 'Javier Ortega',
      barberId: 'barber-diego',
      barberName: 'Diego Vega',
      serviceId: 'srv-corte-barba',
      serviceName: 'Corte Clásico + Barba',
      durationMin: 50,
      price: 520,
      status: 'confirmed',
    },
  ];

  sales: Sale[] = [
    {
      id: 'sale-901',
      branchId: 'centro',
      createdAt: `${TODAY_ISO}T09:45:00`,
      customerId: 'cust-1',
      customerName: 'Fernando Reyes',
      items: [
        {
          id: 'si-1',
          type: 'service',
          refId: 'srv-corte-barba',
          name: 'Corte Clásico + Barba',
          quantity: 1,
          unitPrice: 520,
          barberId: 'barber-mateo',
        },
        {
          id: 'si-2',
          type: 'product',
          refId: 'prod-aceite-cedro',
          name: 'Aceite para Barba Cedro',
          quantity: 1,
          unitPrice: 340,
        },
      ],
      subtotal: 860,
      discount: 0,
      total: 860,
      paymentMethod: 'cash',
      barberId: 'barber-mateo',
    },
    {
      id: 'sale-902',
      branchId: 'centro',
      createdAt: `${TODAY_ISO}T10:15:00`,
      customerId: 'cust-2',
      customerName: 'Alejandro Morales',
      items: [
        {
          id: 'si-3',
          type: 'service',
          refId: 'srv-fade',
          name: 'Fade Degradado',
          quantity: 1,
          unitPrice: 360,
          barberId: 'barber-carlos',
        },
      ],
      subtotal: 360,
      discount: 0,
      total: 360,
      paymentMethod: 'card',
      barberId: 'barber-carlos',
    },
  ];

  cashRegister: CashRegisterState = {
    isOpen: true,
    branchId: 'centro',
    openedAt: `${TODAY_ISO}T09:00:00`,
    openedBy: 'Mateo Silva',
    openingBalance: 2500,
    currentBalance: 7340,
    cardTotal: 3420,
    transferTotal: 1180,
    movements: [
      {
        id: 'mov-1',
        type: 'opening',
        amount: 2500,
        concept: 'Apertura de caja matutina',
        conceptEn: 'Morning register opening',
        timestamp: `${TODAY_ISO}T09:00:00`,
        user: 'Mateo Silva',
      },
      {
        id: 'mov-2',
        type: 'sale',
        amount: 860,
        concept: 'Venta #901 — Fernando Reyes',
        conceptEn: 'Sale #901 — Fernando Reyes',
        timestamp: `${TODAY_ISO}T09:45:00`,
        user: 'Mateo Silva',
      },
      {
        id: 'mov-3',
        type: 'deposit',
        amount: 3980,
        concept: 'Cobros acumulados turno mañana',
        conceptEn: 'Morning shift cash settlements',
        timestamp: `${TODAY_ISO}T11:30:00`,
        user: 'Carlos Ruiz',
      },
    ],
  };

  attendance: AttendanceRecord[] = [
    {
      id: 'att-1',
      barberId: 'barber-mateo',
      barberName: 'Mateo Silva',
      branchId: 'centro',
      date: TODAY_ISO,
      checkIn: '08:52',
      status: 'present',
    },
    {
      id: 'att-2',
      barberId: 'barber-carlos',
      barberName: 'Carlos Ruiz',
      branchId: 'centro',
      date: TODAY_ISO,
      checkIn: '09:04',
      status: 'present',
    },
    {
      id: 'att-3',
      barberId: 'barber-diego',
      barberName: 'Diego Vega',
      branchId: 'norte',
      date: TODAY_ISO,
      checkIn: '09:58',
      status: 'present',
    },
  ];

  notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'Nueva cita agendada: Fernando Reyes (10:30)',
      titleEn: 'New appointment booked: Fernando Reyes (10:30)',
      timeAgo: 'Hace 8 min',
      timeAgoEn: '8 min ago',
      read: false,
      type: 'appointment',
    },
    {
      id: 'notif-2',
      title: 'Stock bajo: Pomada Mate Clay (4 uds.)',
      titleEn: 'Low stock: Matte Clay Pomade (4 units)',
      timeAgo: 'Hace 42 min',
      timeAgoEn: '42 min ago',
      read: false,
      type: 'inventory',
    },
    {
      id: 'notif-3',
      title: 'Corte de caja matutino verificado',
      titleEn: 'Morning cash audit verified',
      timeAgo: 'Hace 2 h',
      timeAgoEn: '2 hrs ago',
      read: false,
      type: 'cash',
    },
  ];

  tenants: TenantRecord[] = [
    {
      id: 'tenant-1',
      name: 'Barbería Clásica Roma',
      owner: 'Mateo Silva',
      email: 'admin@barberiaroma.example',
      city: 'CDMX · Roma Norte',
      plan: 'pro',
      status: 'active',
      branchesCount: 2,
      employeesCount: 8,
      monthlyFee: 1199,
      appointmentsMonth: 412,
      createdAt: '2026-04-12',
    },
    {
      id: 'tenant-2',
      name: 'El Caballero Studio',
      owner: 'Rodrigo Chávez',
      email: 'contacto@elcaballero.example',
      city: 'Monterrey · San Pedro',
      plan: 'premium',
      status: 'active',
      branchesCount: 5,
      employeesCount: 22,
      monthlyFee: 2499,
      appointmentsMonth: 1180,
      createdAt: '2026-02-08',
    },
    {
      id: 'tenant-3',
      name: 'Navaja & Estilo',
      owner: 'Sebastián Mora',
      email: 'hola@navajayestilo.example',
      city: 'Guadalajara · Providencia',
      plan: 'basic',
      status: 'trial',
      branchesCount: 1,
      employeesCount: 3,
      monthlyFee: 0,
      appointmentsMonth: 96,
      createdAt: '2026-11-24',
    },
    {
      id: 'tenant-4',
      name: 'The Grooming Club',
      owner: 'Emiliano Garza',
      email: 'ops@groomingclub.example',
      city: 'CDMX · Polanco',
      plan: 'premium',
      status: 'active',
      branchesCount: 4,
      employeesCount: 16,
      monthlyFee: 2499,
      appointmentsMonth: 890,
      createdAt: '2026-01-19',
    },
    {
      id: 'tenant-5',
      name: 'Barbería Norte 55',
      owner: 'Héctor Paredes',
      email: 'admin@norte55.example',
      city: 'Querétaro · Centro',
      plan: 'basic',
      status: 'suspended',
      branchesCount: 1,
      employeesCount: 4,
      monthlyFee: 499,
      appointmentsMonth: 0,
      createdAt: '2026-06-03',
    },
  ];
}

const DB_FILE_PATH = path.join(process.cwd(), '.data', 'barberos-db.json');

let dbInstance: ServerDB | null = null;

export function saveDB(): void {
  if (!dbInstance) return;
  try {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(dbInstance, null, 2), 'utf-8');
  } catch {
    // Fallback gracefully in read-only serverless environments
  }
}

export function getDB(): ServerDB {
  if (!dbInstance) {
    const fresh = new ServerDB();
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<ServerDB>;
        Object.assign(fresh, parsed);
      }
    } catch {
      // Use default seed if disk snapshot is unreadable
    }
    dbInstance = fresh;
  }
  return dbInstance;
}
