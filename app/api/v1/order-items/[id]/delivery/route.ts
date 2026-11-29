import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in.' }, { status: 401 });
  const { id } = await params;
  const { status } = await req.json();
  if (!['PROCESSING', 'SHIPPED'].includes(status)) return NextResponse.json({ success: false, error: 'Sellers can mark an item as processing or shipped. Buyers confirm receipt.' }, { status: 400 });
  const item = await db.commerceOrderItem.findFirst({ where: { id, sellerId: user.id }, include: { order: true } });
  if (!item) return NextResponse.json({ success: false, error: 'Order item was not found.' }, { status: 404 });
  if (item.order.paymentMethod !== 'PAY_ON_DELIVERY' && item.order.paymentStatus !== 'COMPLETED') return NextResponse.json({ success: false, error: 'Wait until payment is confirmed before shipping.' }, { status: 409 });
  if (item.deliveryStatus === 'DELIVERED' || (item.deliveryStatus === 'SHIPPED' && status === 'PROCESSING')) return NextResponse.json({ success: false, error: 'Delivery status cannot be moved backwards.' }, { status: 409 });
  const updated = await db.$transaction(async (tx) => {
    await tx.commerceOrderItem.update({ where: { id }, data: { deliveryStatus: status } });
    const items = await tx.commerceOrderItem.findMany({ where: { orderId: item.orderId }, select: { deliveryStatus: true } });
    const orderStatus = items.every((entry) => entry.deliveryStatus === 'DELIVERED') ? 'DELIVERED' : items.some((entry) => entry.deliveryStatus === 'SHIPPED') ? 'SHIPPED' : 'PROCESSING';
    await tx.commerceOrder.update({ where: { id: item.orderId }, data: { status: orderStatus } });
    return tx.commerceOrderItem.findUnique({ where: { id }, include: { order: true } });
  });
  return NextResponse.json({ success: true, item: updated });
}
