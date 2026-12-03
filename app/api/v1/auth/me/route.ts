import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/better-auth';
import db from '@/lib/db';

/**
 * GET /api/v1/auth/me
 * Returns the current session user without a 401 for unauthenticated visitors.
 * Using 200 + { user: null } instead of 401 prevents console errors on every page load.
 */
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ success: true, user: null }, { status: 200 });
    const preferences = await db.user.findUnique({ where: { id: user.id }, select: { phone: true, defaultDeliveryRecipient: true, defaultDeliveryPhone: true, defaultDeliveryRegion: true, defaultDeliveryDistrict: true, defaultDeliveryTown: true, defaultDeliveryAddress: true } });
    return NextResponse.json({ success: true, user: { ...user, ...preferences } }, { status: 200 });
  } catch {
    return NextResponse.json({ success: true, user: null }, { status: 200 });
  }
}
