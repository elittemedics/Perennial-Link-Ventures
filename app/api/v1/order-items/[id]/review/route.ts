import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Please sign in to rate a purchase.' }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const rating = Number(body.rating);
  const comment = String(body.comment || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 2000) return NextResponse.json({ success: false, error: 'Choose a rating from 1 to 5 and keep comments under 2,000 characters.' }, { status: 400 });
  const item = await db.commerceOrderItem.findFirst({ where: { id, order: { buyerId: user.id }, deliveryStatus: 'DELIVERED' }, select: { id: true, productId: true, review: { select: { id: true } } } });
  if (!item) return NextResponse.json({ success: false, error: 'You can rate a product after confirming you received it.' }, { status: 403 });
  if (item.review) return NextResponse.json({ success: false, error: 'You have already rated this purchase.' }, { status: 409 });
  const review = await db.productReview.create({ data: { orderItemId: id, productId: item.productId, userId: user.id, rating, comment: comment || null } });
  return NextResponse.json({ success: true, review }, { status: 201 });
}
