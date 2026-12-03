import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';
import { paystackSplitMatches } from '@/lib/payments/paystack-split';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in to confirm this payment.' }, { status: 401 });
  const reference = req.nextUrl.searchParams.get('reference');
  if (!reference) return NextResponse.json({ success: false, error: 'Payment reference is missing.' }, { status: 400 });
  const order = await db.commerceOrder.findFirst({ where: { paymentReference: reference, buyerId: user.id }, include: { items: { include: { product: { include: { business: { select: { paystackSubaccountCode: true } } } } } } } });
  if (!order) return NextResponse.json({ success: false, error: 'We could not find this payment under your account.' }, { status: 404 });
  if (order.paymentStatus === 'COMPLETED') return NextResponse.json({ success: true, orderNumber: order.orderNumber });
  if (order.status !== 'PENDING_PAYMENT' || !process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ success: false, error: 'This payment is not waiting for verification.' }, { status: 409 });
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store' });
  const payload = await response.json();
  if (!response.ok || !payload.status || payload.data?.status !== 'success' || payload.data?.currency !== 'GHS' || Number(payload.data?.amount) !== Math.round(order.amount * 100) || !paystackSplitMatches(order.items, payload.data)) return NextResponse.json({ success: false, error: 'Payment is still processing or the vendor settlement is not confirmed. Contact support if this continues.' }, { status: 402 });
  const updated = await db.commerceOrder.updateMany({ where: { id: order.id, buyerId: user.id, status: 'PENDING_PAYMENT', paymentStatus: 'PENDING' }, data: { paymentStatus: 'COMPLETED', status: 'CONFIRMED' } });
  if (!updated.count) return NextResponse.json({ success: false, error: 'Order state changed during payment verification.' }, { status: 409 });
  return NextResponse.json({ success: true, orderNumber: order.orderNumber });
}
