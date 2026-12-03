import { createHash } from 'crypto';
import db from '@/lib/db';

/** Attempts an idempotent payout for each seller after a verified online payment. */
export async function startVendorPayouts(orderId: string) {
  if (!process.env.PAYSTACK_SECRET_KEY) {
    console.error('Vendor payout skipped because PAYSTACK_SECRET_KEY is unavailable.', { orderId });
    return;
  }
  const order = await db.commerceOrder.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order || order.paymentStatus !== 'COMPLETED' || order.paymentMethod === 'PAY_ON_DELIVERY') return;

  const amounts = new Map<string, number>();
  for (const item of order.items) {
    amounts.set(item.sellerId, (amounts.get(item.sellerId) || 0) + item.unitPrice * item.quantity);
  }

  for (const [sellerId, amount] of amounts) {
    const seller = await db.user.findUnique({ where: { id: sellerId }, select: { payoutRecipientCode: true } });
    if (!seller?.payoutRecipientCode) {
      console.error('Vendor payout recipient is not configured.', { orderId, sellerId });
      continue;
    }
    const payout = await db.commercePayout.upsert({
      where: { orderId_sellerId: { orderId, sellerId } },
      create: {
        orderId, sellerId, amount,
        reference: `plvp-${createHash('sha256').update(`${orderId}:${sellerId}`).digest('hex').slice(0, 28)}`,
      },
      update: {},
    });
    if (payout.status !== 'PENDING') continue;
    const claim = await db.commercePayout.updateMany({ where: { id: payout.id, status: 'PENDING' }, data: { status: 'INITIATING' } });
    if (!claim.count) continue;

    try {
      const response = await fetch('https://api.paystack.co/transfer', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'balance', amount: Math.round(amount * 100), recipient: seller.payoutRecipientCode,
          reason: `Market PLV order ${order.orderNumber}`, reference: payout.reference,
        }),
      });
      const result = await response.json();
      await db.commercePayout.update({
        where: { id: payout.id },
        data: {
          status: response.ok && result.status ? (result.data?.status === 'success' ? 'SUCCESS' : result.data?.status === 'otp' ? 'OTP_REQUIRED' : 'SUBMITTED') : 'FAILED',
          transferCode: result.data?.transfer_code || null,
          failureReason: response.ok && result.status ? null : String(result.message || 'Transfer could not be started.').slice(0, 1000),
        },
      });
    } catch (error) {
      await db.commercePayout.update({ where: { id: payout.id }, data: { status: 'UNKNOWN', failureReason: 'Transfer response was not received. Check the transfer status before retrying.' } });
      console.error('Vendor payout request failed; status requires reconciliation.', { orderId, sellerId, error });
    }
  }
}
