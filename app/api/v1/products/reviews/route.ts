import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get('productId');
  if (!productId) return NextResponse.json({ success: false, error: 'A product ID is required.' }, { status: 400 });
  const reviews = await db.productReview.findMany({ where: { productId }, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, image: true } } } });
  const avgRating = reviews.length ? Math.round(reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length * 10) / 10 : null;
  return NextResponse.json({ success: true, reviews, avgRating });
}
