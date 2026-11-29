import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in.' }, { status: 401 });
  const { id } = await params;
  const item = await db.commerceOrderItem.findFirst({ where: { id, order: { buyerId: user.id } }, include: { order: true } });
  if (!item) return NextResponse.json({ success: false, error: 'Order item was not found.' }, { status: 404 });
  if (item.deliveryStatus !== 'SHIPPED') return NextResponse.json({ success: false, error: 'You can confirm receipt after the seller marks the item as shipped.' }, { status: 409 });
  await db.$transaction(async (tx) => {
    await tx.commerceOrderItem.update({ where: { id }, data: { deliveryStatus: 'DELIVERED' } });
    const items = await tx.commerceOrderItem.findMany({ where: { orderId: item.orderId }, select: { deliveryStatus: true } });
    await tx.commerceOrder.update({ where: { id: item.orderId }, data: { status: items.every((entry) => entry.deliveryStatus === 'DELIVERED') ? 'DELIVERED' : 'SHIPPED', ...(item.order.paymentMethod === 'PAY_ON_DELIVERY' ? { paymentStatus: 'COMPLETED' } : {}) } });
  });
  return NextResponse.json({ success: true });
}
