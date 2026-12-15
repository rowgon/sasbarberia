import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  CLIENT_BARBERS,
  CLIENT_BRANCHES,
  CLIENT_CUSTOMERS,
  CLIENT_PRODUCTS,
  CLIENT_SERVICES,
  buildInitialAppointments,
  buildInitialAttendance,
} from '../src/data/clientSeed';

const prisma = new PrismaClient();

async function main() {
  const todayIso = new Date().toISOString().slice(0, 10);

  // 1. Tenant
  await prisma.tenant.upsert({
    where: { id: 'tenant-barbershop-mx' },
    update: {},
    create: {
      id: 'tenant-barbershop-mx',
      name: 'Barber Shop México',
      owner: 'Dirección General',
      email: 'admin@barber-shop.com.mx',
      city: 'CDMX & Área Metropolitana',
      plan: 'premium',
      status: 'active',
      branchesCount: CLIENT_BRANCHES.length,
      employeesCount: CLIENT_BARBERS.length,
      monthlyFee: 2499,
      appointmentsMonth: 412,
    },
  });

  // 2. 9 Real Branches
  for (const b of CLIENT_BRANCHES) {
    await prisma.branch.upsert({
      where: { id: b.id },
      update: {
        name: b.name,
        address: b.address,
        phone: b.phone,
        openHours: b.openHours,
        lat: b.lat,
        lng: b.lng,
        geofenceRadiusM: b.geofenceRadiusM,
      },
      create: {
        id: b.id,
        name: b.name,
        address: b.address,
        phone: b.phone,
        openHours: b.openHours,
        lat: b.lat,
        lng: b.lng,
        geofenceRadiusM: b.geofenceRadiusM,
      },
    });

    await prisma.cashRegister.upsert({
      where: { branchId: b.id },
      update: {},
      create: {
        branchId: b.id,
        isOpen: true,
        openingBalance: 2500,
        currentBalance: 2500,
      },
    });
  }

  // 3. Barbers
  const pins: Record<string, string> = {
    'barber-mateo': '1234',
    'barber-carlos': '2345',
    'barber-diego': '3456',
    'barber-alejandro': '4567',
  };
  for (const barber of CLIENT_BARBERS) {
    await prisma.barber.upsert({
      where: { id: barber.id },
      update: {},
      create: {
        id: barber.id,
        name: barber.name,
        role: barber.role,
        roleEn: barber.roleEn,
        branchId: barber.branchId,
        status: barber.status,
        commissionRate: barber.commissionRate,
        specialty: barber.specialty,
        specialtyEn: barber.specialtyEn,
        phone: barber.phone,
        pin: pins[barber.id] ?? '1234',
        avatarInitials: barber.avatarInitials,
        completedToday: barber.completedToday,
        revenueToday: barber.revenueToday,
      },
    });
  }

  // 4. Services
  for (const svc of CLIENT_SERVICES) {
    await prisma.service.upsert({
      where: { id: svc.id },
      update: {},
      create: {
        id: svc.id,
        name: svc.name,
        nameEn: svc.nameEn,
        category: svc.category,
        durationMin: svc.durationMin,
        price: svc.price,
        active: svc.active,
        description: svc.description,
        descriptionEn: svc.descriptionEn,
      },
    });
  }

  // 5. Products
  for (const prod of CLIENT_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: {},
      create: {
        id: prod.id,
        sku: prod.sku,
        name: prod.name,
        nameEn: prod.nameEn,
        category: prod.category,
        price: prod.price,
        cost: prod.cost,
        stock: prod.stock,
        minStock: prod.minStock,
        branchId: prod.branchId,
        active: prod.active,
      },
    });
  }

  // 6. Customers
  for (const cust of CLIENT_CUSTOMERS) {
    await prisma.customer.upsert({
      where: { id: cust.id },
      update: {},
      create: {
        id: cust.id,
        name: cust.name,
        phone: cust.phone,
        email: cust.email,
        tier: cust.tier,
        visitsCount: cust.visits,
        totalSpent: cust.totalSpent,
        lastVisit: cust.lastVisit,
        favoriteBarberId: cust.preferredBarberId,
        preferredBranchId: cust.branchId,
        notes: cust.notes,
      },
    });
  }

  // 7. Appointments & Attendance
  for (const apt of buildInitialAppointments(todayIso)) {
    await prisma.appointment.upsert({
      where: { id: apt.id },
      update: {},
      create: apt,
    });
  }

  for (const att of buildInitialAttendance(todayIso)) {
    await prisma.attendanceRecord.upsert({
      where: { id: att.id },
      update: {},
      create: att,
    });
  }

  // 8. Users (hashed passwords)
  const users = [
    { email: 'superadmin@barberos.app', pass: 'admin123', name: 'Super Administrador', role: 'superadmin', branchId: null, barberId: null, pin: null },
    { email: 'owner@barberos.app', pass: 'owner123', name: 'Dueño Barber Shop', role: 'owner', branchId: 'recreo', barberId: null, pin: null },
    { email: 'mateo@barberos.example', pass: '1234', name: 'Mateo Silva', role: 'barber', branchId: 'recreo', barberId: 'barber-mateo', pin: '1234' },
    { email: 'carlos@barberos.example', pass: '2345', name: 'Carlos Ruiz', role: 'barber', branchId: 'recreo', barberId: 'barber-carlos', pin: '2345' },
    { email: 'diego@barberos.example', pass: '3456', name: 'Diego Vega', role: 'barber', branchId: 'polanco', barberId: 'barber-diego', pin: '3456' },
    { email: 'customer@barberos.app', pass: 'customer123', name: 'Fernando Reyes', role: 'customer', branchId: 'recreo', barberId: null, pin: null },
  ];

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.pass, 10);
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        passwordHash,
        name: u.name,
        role: u.role,
        branchId: u.branchId,
        barberId: u.barberId,
        pin: u.pin,
      },
    });
  }

  console.log('Seeded Barber Shop México (9 sedes, services, products, barbers, users).');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
