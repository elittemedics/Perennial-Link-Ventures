import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import db from '@/lib/db';
import { startVendorPayouts } from '@/lib/payments/paystack-vendor-payouts';
import { matchesPaystackOrderAmount } from '@/lib/payments/paystack-amount';

export async function POST(req: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: 'Webhook not configured.' }, { status: 503 });
  const raw = await req.text();
  const signature = req.headers.get('x-paystack-signature') || '';
  const expected = Buffer.from(createHmac('sha512', secret).update(raw).digest('hex'));
  const supplied = Buffer.from(signature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 });
  try {
    const event = JSON.parse(raw);
    if (event.event === 'charge.success' && event.data?.reference) {
      const order = await db.commerceOrder.findUnique({ where: { paymentReference: event.data.reference } });
      if (order && event.data.status === 'success' && event.data.currency === 'GHS' && matchesPaystackOrderAmount(event.data, Math.round(order.amount * 100))) {
        const update = await db.commerceOrder.updateMany({ where: { id: order.id, status: 'PENDING_PAYMENT', paymentStatus: 'PENDING' }, data: { paymentStatus: 'COMPLETED', status: 'CONFIRMED' } });
        if (update.count || order.paymentStatus === 'COMPLETED') await startVendorPayouts(order.id);
      } else if (order && event.data.status === 'success') {
        console.error('Paystack charge succeeded but order amount did not match.', { orderNumber: order.orderNumber, reference: event.data.reference });
      }
    }
    if (['transfer.success', 'transfer.failed', 'transfer.reversed'].includes(event.event) && event.data?.reference) {
      const status = event.event === 'transfer.success' ? 'SUCCESS' : event.event === 'transfer.reversed' ? 'REVERSED' : 'FAILED';
      await db.commercePayout.updateMany({ where: { reference: event.data.reference }, data: { status, transferCode: event.data.transfer_code || null, failureReason: status === 'SUCCESS' ? null : String(event.data.reason || event.event).slice(0, 1000) } });
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Invalid event.' }, { status: 400 });
  }
}
