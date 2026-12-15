export type BranchId = string;

export interface Branch {
  id: BranchId;
  name: string;
  address: string;
  phone: string;
  openHours: string;
  lat: number;
  lng: number;
  geofenceRadiusM: number;
}

export type BarberStatus = 'available' | 'busy' | 'break' | 'off';

export interface Barber {
  id: string;
  name: string;
  role: string;
  roleEn: string;
  branchId: BranchId;
  status: BarberStatus;
  commissionRate: number; // e.g. 0.45 for 45%
  specialty: string;
  specialtyEn: string;
  phone: string;
  avatarInitials: string;
  completedToday: number;
  revenueToday: number;
}

export type ServiceCategory = 'haircut' | 'beard' | 'combo' | 'treatment';

export interface Service {
  id: string;
  name: string;
  nameEn: string;
  category: ServiceCategory;
  durationMin: number;
  price: number;
  active: boolean;
  description?: string;
  descriptionEn?: string;
}

export type ProductCategory = 'styling' | 'beard_care' | 'hair_care' | 'tools';

export interface Product {
  id: string;
  sku: string;
  name: string;
  nameEn: string;
  category: ProductCategory;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  branchId: BranchId;
  active: boolean;
}

export type CustomerTier = 'regular' | 'vip' | 'new';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  tier: CustomerTier;
  preferredBarberId?: string;
  branchId: BranchId;
  visits: number;
  totalSpent: number;
  lastVisit: string; // ISO date YYYY-MM-DD
  notes?: string;
}

export type AppointmentStatus =
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'pending';

export interface Appointment {
  id: string;
  branchId: BranchId;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  customerId: string;
  customerName: string;
  barberId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  price: number;
  status: AppointmentStatus;
  notes?: string;
}

export type PaymentMethod = 'cash' | 'card' | 'transfer';

export interface SaleItem {
  id: string;
  type: 'service' | 'product';
  refId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  barberId?: string;
}

export interface Sale {
  id: string;
  branchId: BranchId;
  createdAt: string; // ISO timestamp
  customerId?: string;
  customerName: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  barberId?: string;
}

export type CashMovementType = 'opening' | 'sale' | 'deposit' | 'withdrawal' | 'closing';

export interface CashMovement {
  id: string;
  type: CashMovementType;
  amount: number; // positive for inflow, negative for outflow
  concept: string;
  conceptEn: string;
  timestamp: string;
  user: string;
}

export interface CashRegisterState {
  isOpen: boolean;
  branchId: BranchId;
  openedAt: string;
  openedBy: string;
  openingBalance: number;
  currentBalance: number;
  cardTotal: number;
  transferTotal: number;
  movements: CashMovement[];
}

export interface AttendanceRecord {
  id: string;
  barberId: string;
  barberName: string;
  branchId: BranchId;
  date: string;
  checkIn: string;
  checkOut?: string;
  status: 'present' | 'late' | 'absent';
  lat?: number;
  lng?: number;
  distanceM?: number;
  gpsVerified?: boolean;
  method?: 'pin' | 'qr';
  deviceId?: string;
}

export interface CommissionRecord {
  barberId: string;
  barberName: string;
  servicesCount: number;
  grossRevenue: number;
  commissionRate: number;
  commissionAmount: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  titleEn: string;
  timeAgo: string;
  timeAgoEn: string;
  read: boolean;
  type: 'appointment' | 'inventory' | 'cash';
}
