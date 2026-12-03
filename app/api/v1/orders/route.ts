import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';
import { getMarketplaceFeeMinor, toMinorUnits } from '@/lib/payments/marketplace-pricing';
import { isValidGhanaAddress } from '@/lib/ghana-locations';

const methods = ['CARD', 'MOBILE_MONEY', 'PAY_ON_DELIVERY'] as const;

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in to view your orders.' }, { status: 401 });
  const orders = await db.commerceOrder.findMany({ where: { buyerId: user.id }, orderBy: { createdAt: 'desc' }, include: { items: { include: { review: true } } } });
  const customerOrders = orders.map((order) => ({
    ...order,
    items: order.items.map(({ platformFee, ...item }) => ({
      ...item,
      unitPrice: item.unitPrice + platformFee / item.quantity,
    })),
  }));
  return NextResponse.json({ success: true, orders: customerOrders });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in before checkout.' }, { status: 401 });
  try {
    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [];
    const paymentMethod = methods.includes(body.paymentMethod) ? body.paymentMethod : null;
    if (!paymentMethod || !items.length || items.length > 30) return NextResponse.json({ success: false, error: 'Add products and choose a payment method.' }, { status: 400 });
    if (paymentMethod !== 'PAY_ON_DELIVERY' && !process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ success: false, error: 'Online payment is temporarily unavailable. Please try again later.' }, { status: 503 });
    const recipientName = String(body.recipientName || '').trim();
    const recipientPhone = String(body.recipientPhone || '').trim();
    const deliveryAddress = String(body.deliveryAddress || '').trim();
    const deliveryCity = String(body.deliveryCity || '').trim();
    if (recipientName.length < 2 || recipientPhone.length < 7 || deliveryAddress.length < 5 || (body.deliveryMethod !== 'PICKUP' && deliveryCity.length < 2)) return NextResponse.json({ success: false, error: 'Enter a recipient name, valid phone, address, and delivery town.' }, { status: 400 });
    const deliveryRegion = String(body.deliveryRegion || '').trim();
    const deliveryDistrict = String(body.deliveryDistrict || '').trim();
    const deliveryTown = String(body.deliveryTown || deliveryCity).trim();
    if (body.deliveryMethod !== 'PICKUP' && !isValidGhanaAddress(deliveryRegion, deliveryDistrict, deliveryTown)) return NextResponse.json({ success: false, error: 'Choose a valid Ghana region, district, and town.' }, { status: 400 });
    const parsed = items.map((item: { productId?: unknown; quantity?: unknown }) => ({ productId: String(item.productId || ''), quantity: Number(item.quantity) }));
    if (parsed.some((item: { productId: string; quantity: number }) => !item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50)) return NextResponse.json({ success: false, error: 'One of the cart quantities is invalid.' }, { status: 400 });
    const quantities = new Map<string, number>();
    for (const item of parsed) quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    if ([...quantities.values()].some((quantity) => quantity > 50)) return NextResponse.json({ success: false, error: 'Maximum 50 units per product.' }, { status: 400 });
    const products = await db.businessProduct.findMany({ where: { id: { in: [...quantities.keys()] }, isAvailable: true }, include: { business: { select: { ownerId: true } } } });
    if (products.length !== quantities.size) return NextResponse.json({ success: false, error: 'A product in your cart is no longer available.' }, { status: 409 });
    // For a product attached to a business, the business owner is the seller.
    // Standalone listings use the product owner. Older product records may
    // have an ownerId that no longer matches the business owner.
    const getSellerId = (product: (typeof products)[number]) => product.business?.ownerId || product.ownerId;
    if (paymentMethod !== 'PAY_ON_DELIVERY') {
      const sellerIds = [...new Set(products.map(getSellerId).filter((id): id is string => Boolean(id)))];
      if (products.some((product) => !getSellerId(product))) return NextResponse.json({ success: false, error: 'A product in your cart is not linked to a seller account yet.' }, { status: 409 });
      const payoutUsers = await db.user.findMany({ where: { id: { in: sellerIds } }, select: { id: true, payoutRecipientCode: true } });
      if (payoutUsers.length !== sellerIds.length || payoutUsers.some((seller) => !seller.payoutRecipientCode)) {
        return NextResponse.json({ success: false, error: 'A seller in your cart has not added a bank or mobile money payout method yet. Choose cash on delivery or try again later.' }, { status: 409 });
      }
    }
    const rows = products.map((product) => {
      const sellerId = getSellerId(product);
      const quantity = quantities.get(product.id)!;
      if (!sellerId) throw new Error(`${product.title} is not linked to a seller account yet. Please contact support.`);
      if (sellerId === user.id) throw new Error(`You are signed in as the seller of “${product.title}”. Sign in with a separate buyer account to order it.`);
      if (product.quantity !== null && product.quantity < quantity) throw new Error(`${product.title} does not have enough stock.`);
      if (product.price <= 0) throw new Error(`${product.title} is inquiry only and cannot be checked out online.`);
      if (product.currency !== 'GHS') throw new Error('Checkout currently supports Ghana cedi listings only.');
      if (body.deliveryMethod !== 'PICKUP' && !product.hasDelivery) throw new Error(`${product.title} is pickup only. Choose pickup or remove it from your cart.`);
      const unitPriceMinor = toMinorUnits(product.price);
      const sellerAmountMinor = unitPriceMinor * quantity;
      const platformFeeMinor = paymentMethod === 'PAY_ON_DELIVERY' ? 0 : getMarketplaceFeeMinor(unitPriceMinor) * quantity;
      return { product, sellerId, quantity, sellerAmountMinor, platformFeeMinor, deliveryFee: 0 };
    });
    let platformFeeMinor = 0;
    for (const row of rows) {
      platformFeeMinor += row.platformFeeMinor;
    }
    const amountMinor = rows.reduce((sum, row) => sum + row.sellerAmountMinor, 0) + platformFeeMinor;
    const amount = amountMinor / 100;
    const orderNumber = `PLV-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
    const reference = paymentMethod === 'PAY_ON_DELIVERY' ? null : `plv-${randomUUID().replace(/-/g, '')}`;
    const order = await db.$transaction(async (tx) => {
      const created = await tx.commerceOrder.create({ data: {
        orderNumber, buyerId: user.id, status: reference ? 'PENDING_PAYMENT' : 'CONFIRMED', paymentMethod,
        deliveryMethod: body.deliveryMethod === 'PICKUP' ? 'PICKUP' : 'DELIVERY', paymentReference: reference,
        amount, currency: 'GHS', recipientName, recipientPhone, deliveryAddress, deliveryCity: deliveryCity || 'Pickup',
        deliveryRegion: deliveryRegion || null, deliveryDistrict: deliveryDistrict || null, deliveryTown: deliveryTown || null,
        paymentStatus: reference ? 'PENDING' : 'PENDING',
        buyerNote: String(body.buyerNote || '').trim() || null,
        items: { create: rows.map(({ product, sellerId, quantity, platformFeeMinor }) => ({ productId: product.id, sellerId, title: product.title, image: product.image, quantity, unitPrice: product.price, platformFee: platformFeeMinor / 100, deliveryFee: 0 })) },
      }, include: { items: true } });
      for (const { product, quantity } of rows) if (product.quantity !== null) {
        const result = await tx.businessProduct.updateMany({ where: { id: product.id, quantity: { gte: quantity }, isAvailable: true }, data: { quantity: { decrement: quantity }, ...(product.quantity === quantity ? { isAvailable: false } : {}) } });
        if (!result.count) throw new Error(`${product.title} just sold out. Refresh your cart and try again.`);
      }
      return created;
    }, { isolationLevel: 'Serializable' });
    if (paymentMethod === 'PAY_ON_DELIVERY') {
      if (body.saveDeliveryAddress === true && body.deliveryMethod !== 'PICKUP') await db.user.update({ where: { id: user.id }, data: { defaultDeliveryRecipient: recipientName, defaultDeliveryPhone: recipientPhone, defaultDeliveryAddress: deliveryAddress, defaultDeliveryRegion: deliveryRegion, defaultDeliveryDistrict: deliveryDistrict, defaultDeliveryTown: deliveryTown } });
      return NextResponse.json({ success: true, order: { id: order.id, orderNumber: order.orderNumber } });
    }
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, amount: amountMinor, currency: 'GHS', reference,
        channels: paymentMethod === 'CARD' ? ['card'] : ['mobile_money'], callback_url: `${baseUrl}/checkout/complete?reference=${reference}`,
        metadata: { order_id: order.id, order_number: orderNumber, buyer_id: user.id } }),
    });
    const gateway = await response.json();
    if (!response.ok || !gateway.status || !gateway.data?.access_code) {
      await db.$transaction(async (tx) => {
        await tx.commerceOrder.update({ where: { id: order.id }, data: { status: 'CANCELLED', paymentStatus: 'FAILED' } });
        for (const { product, quantity } of rows) if (product.quantity !== null) await tx.businessProduct.update({ where: { id: product.id }, data: { quantity: { increment: quantity }, isAvailable: true } });
      });
      return NextResponse.json({ success: false, error: 'Could not start secure payment. No payment was taken; please try again.' }, { status: 502 });
    }
    if (body.saveDeliveryAddress === true && body.deliveryMethod !== 'PICKUP') await db.user.update({ where: { id: user.id }, data: { defaultDeliveryRecipient: recipientName, defaultDeliveryPhone: recipientPhone, defaultDeliveryAddress: deliveryAddress, defaultDeliveryRegion: deliveryRegion, defaultDeliveryDistrict: deliveryDistrict, defaultDeliveryTown: deliveryTown } });
    return NextResponse.json({ success: true, order: { id: order.id, orderNumber: order.orderNumber }, accessCode: gateway.data.access_code });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Could not place this order.' }, { status: 400 });
  }
}
