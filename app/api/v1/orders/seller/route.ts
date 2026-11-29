import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in.' }, { status: 401 });
  const items = await db.commerceOrderItem.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: 'desc' }, include: { order: { include: { buyer: { select: { name: true } } } }, review: true } });
  return NextResponse.json({ success: true, items });
}
