import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import db from '@/lib/db';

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
      if (order && event.data.status === 'success' && event.data.currency === 'GHS' && Number(event.data.amount) === Math.round(order.amount * 100)) {
        await db.commerceOrder.updateMany({ where: { id: order.id, status: 'PENDING_PAYMENT', paymentStatus: 'PENDING' }, data: { paymentStatus: 'COMPLETED', status: 'CONFIRMED' } });
      }
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Invalid event.' }, { status: 400 });
  }
}
