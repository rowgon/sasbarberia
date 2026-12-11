import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import type { Sale } from '@/types/barberos';

export async function GET(req: Request) {
  const db = getDB();
  const { searchParams } = new URL(req.url);
  const branchId = searchParams.get('branchId');

  let result = db.sales;
  if (branchId) result = result.filter((s) => s.branchId === branchId);
  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const db = getDB();
  const body = (await req.json()) as Omit<Sale, 'id' | 'createdAt'>;
  const newSale: Sale = {
    id: `sale-${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...body,
  };
  db.sales.push(newSale);
  return NextResponse.json(newSale, { status: 201 });
}
