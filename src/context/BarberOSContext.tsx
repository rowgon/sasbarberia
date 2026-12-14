'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Appointment,
  AppointmentStatus,
  AttendanceRecord,
  Barber,
  BarberStatus,
  Branch,
  BranchId,
  CashMovement,
  CashRegisterState,
  CommissionRecord,
  Customer,
  NotificationItem,
  Product,
  Sale,
  Service,
} from '@/types/barberos';

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const STORAGE_KEY = 'barberos:state';

type PersistedState = {
  activeBranchId: BranchId;
  barbers: Barber[];
  services: Service[];
  products: Product[];
  customers: Customer[];
  appointments: Appointment[];
  sales: Sale[];
  cashRegister: CashRegisterState;
  attendance: AttendanceRecord[];
  notifications: NotificationItem[];
};

function loadPersistedState(): Partial<PersistedState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return parsed;
  } catch {
    return {};
  }
}

export const INITIAL_BRANCHES: Branch[] = [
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

export const INITIAL_BARBERS: Barber[] = [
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

export const INITIAL_SERVICES: Service[] = [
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

export const INITIAL_PRODUCTS: Product[] = [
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

export const INITIAL_CUSTOMERS: Customer[] = [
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

export const INITIAL_APPOINTMENTS: Appointment[] = [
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

export const INITIAL_SALES: Sale[] = [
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

export const INITIAL_CASH_REGISTER: CashRegisterState = {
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

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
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

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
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

interface BarberOSContextValue {
  branches: Branch[];
  activeBranchId: BranchId;
  activeBranch: Branch;
  setActiveBranchId: (id: BranchId) => void;

  barbers: Barber[];
  updateBarberStatus: (barberId: string, status: BarberStatus) => void;

  services: Service[];
  addService: (service: Omit<Service, 'id'>) => void;
  updateService: (id: string, patch: Partial<Service>) => void;

  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  adjustStock: (productId: string, delta: number) => void;

  customers: Customer[];
  addCustomer: (customer: Omit<Customer, 'id' | 'visits' | 'totalSpent' | 'lastVisit'>) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;

  appointments: Appointment[];
  addAppointment: (apt: Omit<Appointment, 'id'>) => Appointment;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;

  sales: Sale[];
  recordSale: (sale: Omit<Sale, 'id' | 'createdAt'>) => Sale;

  cashRegister: CashRegisterState;
  openCashRegister: (openingBalance: number, user: string) => void;
  closeCashRegister: (user: string) => void;
  addCashMovement: (movement: Omit<CashMovement, 'id' | 'timestamp'>) => void;

  attendance: AttendanceRecord[];
  toggleBarberAttendance: (barberId: string) => void;
  commissions: CommissionRecord[];

  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const BarberOSContext = createContext<BarberOSContextValue | undefined>(undefined);

export function BarberOSProvider({ children }: { children: React.ReactNode }) {
  const [activeBranchId, setActiveBranchId] = useState<BranchId>('centro');
  const [barbers, setBarbers] = useState<Barber[]>(INITIAL_BARBERS);
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [sales, setSales] = useState<Sale[]>(INITIAL_SALES);
  const [cashRegister, setCashRegister] = useState<CashRegisterState>(INITIAL_CASH_REGISTER);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const persisted = loadPersistedState();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (persisted.activeBranchId) setActiveBranchId(persisted.activeBranchId);
    if (persisted.barbers) setBarbers(persisted.barbers);
    if (persisted.services) setServices(persisted.services);
    if (persisted.products) setProducts(persisted.products);
    if (persisted.customers) setCustomers(persisted.customers);
    if (persisted.appointments) setAppointments(persisted.appointments);
    if (persisted.sales) setSales(persisted.sales);
    if (persisted.cashRegister) setCashRegister(persisted.cashRegister);
    if (persisted.attendance) setAttendance(persisted.attendance);
    if (persisted.notifications) setNotifications(persisted.notifications);
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;
    const state: PersistedState = {
      activeBranchId,
      barbers,
      services,
      products,
      customers,
      appointments,
      sales,
      cashRegister,
      attendance,
      notifications,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [
    isHydrated,
    activeBranchId,
    barbers,
    services,
    products,
    customers,
    appointments,
    sales,
    cashRegister,
    attendance,
    notifications,
  ]);

  const activeBranch = useMemo(
    () => INITIAL_BRANCHES.find((b) => b.id === activeBranchId) ?? INITIAL_BRANCHES[0],
    [activeBranchId]
  );

  const updateBarberStatus = useCallback((barberId: string, status: BarberStatus) => {
    setBarbers((prev) => prev.map((b) => (b.id === barberId ? { ...b, status } : b)));
  }, []);

  const addService = useCallback((service: Omit<Service, 'id'>) => {
    const id = `srv-${Date.now()}`;
    setServices((prev) => [{ ...service, id }, ...prev]);
  }, []);

  const updateService = useCallback((id: string, patch: Partial<Service>) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const addProduct = useCallback((product: Omit<Product, 'id'>) => {
    const id = `prod-${Date.now()}`;
    setProducts((prev) => [{ ...product, id }, ...prev]);
  }, []);

  const adjustStock = useCallback((productId: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p))
    );
  }, []);

  const addCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'visits' | 'totalSpent' | 'lastVisit'>): Customer => {
      const created: Customer = {
        ...customer,
        id: `cust-${Date.now()}`,
        visits: 0,
        totalSpent: 0,
        lastVisit: TODAY_ISO,
      };
      setCustomers((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const addAppointment = useCallback((apt: Omit<Appointment, 'id'>): Appointment => {
    const created: Appointment = {
      ...apt,
      id: `apt-${Date.now()}`,
    };
    setAppointments((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateAppointmentStatus = useCallback((id: string, status: AppointmentStatus) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }, []);

  const recordSale = useCallback((saleInput: Omit<Sale, 'id' | 'createdAt'>): Sale => {
    const created: Sale = {
      ...saleInput,
      id: `sale-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setSales((prev) => [created, ...prev]);

    // Deduct product stock for sold products
    const productQtyMap = new Map<string, number>();
    for (const item of created.items) {
      if (item.type === 'product') {
        productQtyMap.set(item.refId, (productQtyMap.get(item.refId) ?? 0) + item.quantity);
      }
    }
    if (productQtyMap.size > 0) {
      setProducts((prev) =>
        prev.map((p) => {
          const sold = productQtyMap.get(p.id);
          return sold ? { ...p, stock: Math.max(0, p.stock - sold) } : p;
        })
      );
    }

    // Update customer visit & spend
    if (created.customerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === created.customerId
            ? {
                ...c,
                visits: c.visits + 1,
                totalSpent: c.totalSpent + created.total,
                lastVisit: TODAY_ISO,
              }
            : c
        )
      );
    }

    // Update cash register totals
    setCashRegister((prev) => {
      if (created.paymentMethod === 'cash') {
        const movement: CashMovement = {
          id: `mov-${Date.now()}`,
          type: 'sale',
          amount: created.total,
          concept: `Venta — ${created.customerName}`,
          conceptEn: `Sale — ${created.customerName}`,
          timestamp: created.createdAt,
          user: 'Caja',
        };
        return {
          ...prev,
          currentBalance: prev.currentBalance + created.total,
          movements: [movement, ...prev.movements],
        };
      }
      if (created.paymentMethod === 'card') {
        return { ...prev, cardTotal: prev.cardTotal + created.total };
      }
      return { ...prev, transferTotal: prev.transferTotal + created.total };
    });

    return created;
  }, []);

  const openCashRegister = useCallback(
    (openingBalance: number, user: string) => {
      const now = new Date().toISOString();
      setCashRegister({
        isOpen: true,
        branchId: activeBranchId,
        openedAt: now,
        openedBy: user,
        openingBalance,
        currentBalance: openingBalance,
        cardTotal: 0,
        transferTotal: 0,
        movements: [
          {
            id: `mov-${Date.now()}`,
            type: 'opening',
            amount: openingBalance,
            concept: 'Apertura de caja',
            conceptEn: 'Register opening',
            timestamp: now,
            user,
          },
        ],
      });
    },
    [activeBranchId]
  );

  const closeCashRegister = useCallback((user: string) => {
    const now = new Date().toISOString();
    setCashRegister((prev) => ({
      ...prev,
      isOpen: false,
      movements: [
        {
          id: `mov-${Date.now()}`,
          type: 'closing',
          amount: 0,
          concept: 'Cierre de caja',
          conceptEn: 'Register closing',
          timestamp: now,
          user,
        },
        ...prev.movements,
      ],
    }));
  }, []);

  const addCashMovement = useCallback((movement: Omit<CashMovement, 'id' | 'timestamp'>) => {
    const created: CashMovement = {
      ...movement,
      id: `mov-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setCashRegister((prev) => ({
      ...prev,
      currentBalance: prev.currentBalance + created.amount,
      movements: [created, ...prev.movements],
    }));
  }, []);

  const toggleBarberAttendance = useCallback(
    (barberId: string) => {
      const barber = barbers.find((b) => b.id === barberId);
      if (!barber) return;
      const nowTime = new Date().toTimeString().slice(0, 5);
      setAttendance((prev) => {
        const existing = prev.find((r) => r.barberId === barberId && r.date === TODAY_ISO);
        if (!existing) {
          return [
            {
              id: `att-${Date.now()}`,
              barberId: barber.id,
              barberName: barber.name,
              branchId: barber.branchId,
              date: TODAY_ISO,
              checkIn: nowTime,
              status: 'present',
            },
            ...prev,
          ];
        }
        if (!existing.checkOut) {
          return prev.map((r) => (r.id === existing.id ? { ...r, checkOut: nowTime } : r));
        }
        return prev.map((r) => (r.id === existing.id ? { ...r, checkOut: undefined } : r));
      });
    },
    [barbers]
  );

  const commissions = useMemo<CommissionRecord[]>(() => {
    return barbers.map((b) => ({
      barberId: b.id,
      barberName: b.name,
      servicesCount: b.completedToday,
      grossRevenue: b.revenueToday,
      commissionRate: b.commissionRate,
      commissionAmount: Math.round(b.revenueToday * b.commissionRate),
    }));
  }, [barbers]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo<BarberOSContextValue>(
    () => ({
      branches: INITIAL_BRANCHES,
      activeBranchId,
      activeBranch,
      setActiveBranchId,
      barbers,
      updateBarberStatus,
      services,
      addService,
      updateService,
      products,
      addProduct,
      adjustStock,
      customers,
      addCustomer,
      updateCustomer,
      appointments,
      addAppointment,
      updateAppointmentStatus,
      sales,
      recordSale,
      cashRegister,
      openCashRegister,
      closeCashRegister,
      addCashMovement,
      attendance,
      toggleBarberAttendance,
      commissions,
      notifications,
      unreadNotificationsCount,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      activeBranchId,
      activeBranch,
      barbers,
      updateBarberStatus,
      services,
      addService,
      updateService,
      products,
      addProduct,
      adjustStock,
      customers,
      addCustomer,
      updateCustomer,
      appointments,
      addAppointment,
      updateAppointmentStatus,
      sales,
      recordSale,
      cashRegister,
      openCashRegister,
      closeCashRegister,
      addCashMovement,
      attendance,
      toggleBarberAttendance,
      commissions,
      notifications,
      unreadNotificationsCount,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <BarberOSContext.Provider value={value}>{children}</BarberOSContext.Provider>;
}

export function useBarberOS(): BarberOSContextValue {
  const ctx = useContext(BarberOSContext);
  if (!ctx) {
    throw new Error('useBarberOS must be used within a BarberOSProvider');
  }
  return ctx;
}
