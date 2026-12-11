import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import type { Product } from '@/types/barberos';

export async function GET(req: Request) {
  const db = getDB();
  const { searchParams } = new URL(req.url);
  const branchId = searchParams.get('branchId');
  const category = searchParams.get('category');

  let result = db.products;
  if (branchId) result = result.filter((p) => p.branchId === branchId);
  if (category) result = result.filter((p) => p.category === category);
  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const db = getDB();
  const body = (await req.json()) as Omit<Product, 'id'>;
  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    ...body,
  };
  db.products.push(newProduct);
  return NextResponse.json(newProduct, { status: 201 });
}

export async function PUT(req: Request) {
  const db = getDB();
  const { id, ...patch } = (await req.json()) as { id: string } & Partial<Product>;
  db.products = db.products.map((p) => (p.id === id ? { ...p, ...patch } : p));
  return NextResponse.json({ ok: true });
}
