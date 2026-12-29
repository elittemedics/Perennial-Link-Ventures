import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';
import { ProductSchema } from '@/lib/validations';
import { toPublicProduct } from '@/lib/public-product';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get('businessId') || undefined;
    const mine = searchParams.get('mine') === 'true';
    const category = searchParams.get('category') || undefined;
    const ids = searchParams.get('ids')?.split(',').filter(Boolean).slice(0, 30) || [];
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    const whereClause: any = { isAvailable: true };
    if (businessId) whereClause.businessId = businessId;
    if (category) whereClause.productCategory = category;
    if (ids.length) whereClause.id = { in: ids };
    if (mine) {
      const user = await getSessionUser();
      if (!user) return NextResponse.json({ success: false, error: 'Unauthorized access.' }, { status: 401 });
      whereClause.OR = [
        { ownerId: user.id },
        { business: { ownerId: user.id, deletedAt: null } },
      ];
      delete whereClause.isAvailable;
    }

    const products = await db.businessProduct.findMany({
      where: whereClause,
      take: limit,
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        business: {
          select: {
            id: true,
            name: true,
            slug: true,
            phone: true,
            whatsapp: true,
            cityName: true,
            countryName: true,
            isVerified: true,
          },
        },
        owner: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, products: mine ? products : products.map(toPublicProduct) });
  } catch (error) {
    console.error('Fetch Products Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized access.' }, { status: 401 });
    }

    const body = await req.json();
    const validated = ProductSchema.parse(body);

    const business = validated.businessId
      ? await db.business.findUnique({ where: { id: validated.businessId } })
      : null;

    if (validated.businessId && !business) {
      return NextResponse.json({ success: false, error: 'Selected business was not found.' }, { status: 404 });
    }

    if (business && business.ownerId !== user.id && user.role !== 'ADMINISTRATOR') {
      return NextResponse.json({ success: false, error: 'You can only select one of your own businesses.' }, { status: 403 });
    }

    const product = await db.businessProduct.create({
      data: {
        businessId: validated.businessId || null,
        ownerId: user.id,
        title: validated.title,
        description: validated.description || null,
        price: validated.price,
        originalPrice: validated.originalPrice || null,
        currency: validated.currency || 'GHS',
        image: validated.image || (validated.images && validated.images.length > 0 ? validated.images[0] : null),
        videoUrl: validated.videoUrl || null,
        quantity: validated.quantity !== undefined ? validated.quantity : null,
        location: validated.location || null,
        whatsappPhone: null,
        productCategory: validated.productCategory || 'Other categories',
        itemCondition: validated.itemCondition || 'NewCondition',
        hasDelivery: (body.hasDelivery === true) || false,
        deliveryRange: body.deliveryRange || null,
        deliveryFee: 0,
        images: validated.images && validated.images.length > 0 ? {
          create: validated.images.map((url: string, idx: number) => ({
            url,
            sortOrder: idx,
          })),
        } : undefined,
      },
      include: {
        images: true,
      },
    });

    return NextResponse.json({ success: true, message: 'Product added successfully.', product }, { status: 201 });
  } catch (error) {
    console.error('Create Product Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create product' },
      { status: 400 }
    );
  }
}
