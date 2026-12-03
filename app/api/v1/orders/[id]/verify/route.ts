import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';
import { startVendorPayouts } from '@/lib/payments/paystack-vendor-payouts';
import { matchesPaystackOrderAmount } from '@/lib/payments/paystack-amount';

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in.' }, { status: 401 });
  const { id } = await params;
  const order = await db.commerceOrder.findFirst({ where: { id, buyerId: user.id } });
  if (!order?.paymentReference) return NextResponse.json({ success: false, error: 'Order was not found.' }, { status: 404 });
  if (order.paymentStatus === 'COMPLETED') { await startVendorPayouts(order.id); return NextResponse.json({ success: true, orderNumber: order.orderNumber }); }
  if (order.status !== 'PENDING_PAYMENT') return NextResponse.json({ success: false, error: 'This order is no longer waiting for payment.' }, { status: 409 });
  if (!process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ success: false, error: 'Online payment verification is not configured.' }, { status: 503 });
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(order.paymentReference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store' });
  const payload = await response.json();
  if (!response.ok || !payload.status || payload.data?.status !== 'success' || payload.data?.currency !== 'GHS' || !matchesPaystackOrderAmount(payload.data, Math.round(order.amount * 100))) {
    return NextResponse.json({ success: false, error: 'Payment is not confirmed yet. Wait for the payment prompt, then try again.' }, { status: 402 });
  }
  const result = await db.commerceOrder.updateMany({ where: { id, buyerId: user.id, status: 'PENDING_PAYMENT', paymentStatus: 'PENDING' }, data: { paymentStatus: 'COMPLETED', status: 'CONFIRMED' } });
  if (!result.count) return NextResponse.json({ success: false, error: 'This order changed while payment was being verified. Contact support with your order number.' }, { status: 409 });
  await startVendorPayouts(order.id);
  return NextResponse.json({ success: true, orderNumber: order.orderNumber });
}
