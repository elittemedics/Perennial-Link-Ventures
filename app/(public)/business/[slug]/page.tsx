import React from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import db from '@/lib/db';
import {
  MapPin,
  Star,
  ShieldCheck,
  Clock,
  Building2,
  Package,
  MessageSquare, Phone, MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BusinessBrandFallback } from '@/components/common/BusinessBrandFallback';
import { Card } from '@/components/ui/card';
import { formatDate, formatWhatsAppNumber } from '@/lib/utils';
import ClientInquiryForm from './ClientInquiryForm';
import ClientReviewForm from './ClientReviewForm';
import ProductCard from '@/components/products/ProductCard';
import FollowBusinessButton from '@/components/business/FollowBusinessButton';
import SafetyTipsCard from '@/components/business/SafetyTipsCard';
import OwnerMessagesSection from '@/components/business/OwnerMessagesSection';
import { toPublicProduct } from '@/lib/public-product';

export const dynamic = 'force-dynamic';

export interface BusinessPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(props: BusinessPageProps): Promise<Metadata> {
  const params = await props.params;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://market-plv.com';
  const business = await db.business.findUnique({
    where: { slug: params.slug },
    select: {
      name: true,
      tagline: true,
      description: true,
      cityName: true,
      logo: true,
      coverImage: true,
      category: { select: { name: true } },
    },
  });

  if (!business) return { title: 'Business Not Found' };

  const title = `${business.name} — ${business.cityName}, Ghana`;
  const description = (business.tagline || business.description).slice(0, 160);
  const canonicalUrl = `${baseUrl}/business/${params.slug}`;
  const ogImage = business.coverImage || business.logo || `${baseUrl}/og-image.png`;

  return {
    title,
    description,
    keywords: [
      business.name,
      `${business.name} ${business.cityName}`,
      `${business.category?.name ?? ''} Ghana`,
      `${business.category?.name ?? ''} ${business.cityName}`,
      `${business.name} products`,
      `businesses in ${business.cityName} Ghana`,
    ].filter(Boolean),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${business.name} | Market PLV`,
      description,
      url: canonicalUrl,
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630, alt: business.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${business.name} | Market PLV`,
      description,
      images: [ogImage],
    },
  };
}

export default async function BusinessDetailPage(props: BusinessPageProps) {
  const params = await props.params;

  let business: any = null;

  try {
    business = await db.business.findUnique({
      where: { slug: params.slug },
      include: {
        category: true,
        openingHours: true,
        products: {
          include: { images: { orderBy: { sortOrder: 'asc' } } },
        },
        services: true,
        gallery: true,
        followers: true,
        reviews: {
          where: { isApproved: true },
          include: { user: { select: { name: true, image: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  } catch {
    // Database offline build fallback
  }

  if (!business) {
    notFound();
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://market-plv.com';

  // ── LocalBusiness JSON-LD — enables rich results (star ratings, address, hours) ──
  const approvedReviews = business.reviews ?? [];
  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / approvedReviews.length
      : null;

  const jsonLd: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': business.category?.name ? 'LocalBusiness' : 'LocalBusiness',
    name: business.name,
    description: business.description,
    image: business.coverImage || business.logo,
    url: business.website || `${baseUrl}/business/${business.slug}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address,
      addressLocality: business.cityName,
      addressRegion: business.stateName || 'Greater Accra',
      addressCountry: 'GH',
    },
    ...(avgRating !== null && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: avgRating.toFixed(1),
        reviewCount: approvedReviews.length,
        bestRating: 5,
        worstRating: 1,
      },
    }),
    ...(business.openingHours?.length > 0 && {
      openingHoursSpecification: business.openingHours.map((h: any) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: h.day,
        opens: h.openTime,
        closes: h.closeTime,
      })),
    }),
  };
  // ── BreadcrumbList — Home > Businesses > This business ──
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Businesses', item: `${baseUrl}/listings` },
      { '@type': 'ListItem', position: 3, name: business.name, item: `${baseUrl}/business/${business.slug}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="bg-slate-50 pb-16">
        
        {/* Cover Image Banner */}
        <div className="relative h-40 sm:h-56 w-full bg-slate-900 overflow-hidden">
          {business.coverImage ? (
            <>
              <Image src={business.coverImage} alt={business.name} fill sizes="100vw" className="object-cover opacity-80" priority />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />
            </>
          ) : <BusinessBrandFallback name={business.name} variant="cover" />}
        </div>

        {/* Business Header Info Card */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
          <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-xl border border-slate-200 flex flex-col md:flex-row gap-5 items-start justify-between">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {business.logo ? (
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-4 border-white shadow-lg overflow-hidden bg-white shrink-0 -mt-10 sm:-mt-12">
                  <Image src={business.logo} alt={business.name} fill sizes="128px" className="object-cover" />
                </div>
              ) : (
                <BusinessBrandFallback name={business.name} className="w-20 h-20 sm:w-24 sm:h-24 text-3xl shrink-0 -mt-10 sm:-mt-12 border-4 border-white" />
              )}

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="info">{business.category?.name}</Badge>
                  {business.isVerified && (
                    <Badge variant="success" className="gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Company
                    </Badge>
                  )}
                  {business.isFeatured && <Badge variant="warning">Featured</Badge>}
                  <FollowBusinessButton
                    businessId={business.id}
                    businessName={business.name}
                    initialFollowerCount={business.followers?.length || 0}
                  />
                </div>

                <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {business.name}
                </h1>
                {business.tagline && (
                  <p className="text-slate-600 font-medium text-sm sm:text-base">{business.tagline}</p>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-sea shrink-0" />
                    {business.address}, {business.city}
                  </span>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className={`w-4 h-4 ${(business.totalReviews || 0) > 0 ? 'fill-amber-400' : 'text-slate-300'}`} />
                    <span>{(business.totalReviews || 0) > 0 ? business.avgRating?.toFixed(1) : 'No reviews yet'}</span>
                    {(business.totalReviews || 0) > 0 && (
                      <span className="text-slate-400 font-normal">({business.totalReviews} reviews)</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex w-full shrink-0 flex-col gap-2 sm:w-auto">
              {business.phone && <a href={`tel:${business.phone}`} className="inline-flex items-center justify-center gap-2 rounded-lg bg-sea px-4 py-2 text-sm font-bold text-white hover:bg-sky-700"><Phone className="h-4 w-4" />Call {business.phone}</a>}
              {business.whatsapp && <a href={`https://wa.me/${formatWhatsAppNumber(business.whatsapp)}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"><MessageCircle className="h-4 w-4" />WhatsApp</a>}
              <Link href="#business-inquiry" className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700"><MessageSquare className="h-4 w-4" />Message</Link>
            </div>
          </div>

          {/* Direct seller contact and product browsing. */}
          <div className="mt-4 p-3 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0">
                📢
              </div>
              <div>
                <h4 className="font-bold text-sm">Contact the seller to buy</h4>
                <p className="text-xs text-sky-800">
                  Browse their products and arrange payment directly with the business.
                </p>
              </div>
            </div>
            <Link href="#business-inquiry" className="shrink-0">
              <Button size="sm" variant="primary" className="gap-1.5 text-xs">Message business</Button>
            </Link>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column - Detailed Sections */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Business Description */}
            <Card className="p-6 sm:p-8 space-y-4">
              <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-sea" /> About {business.name}
              </h3>
              <p className="text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                {business.description}
              </p>
            </Card>

            {/* Products Catalog Section */}
            {business.products?.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <Package className="w-6 h-6 text-sea" /> Product Catalog &amp; Deals ({business.products.length})
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                  {business.products.map((ps: any) => {
                    return (
                    <ProductCard
                      key={ps.id}
                      hideBusinessInfo={true}
                      product={toPublicProduct({
                        ...ps,
                        business: {
                          name: business.name,
                          slug: business.slug,
                          isVerified: business.isVerified,
                          cityName: business.cityName,
                        },
                      })}
                    />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Owner Direct Inquiries & Messages Panel (Visible to Business Owner) */}
            <OwnerMessagesSection businessId={business.id} businessName={business.name} />

            {/* Photo Gallery Lightbox Grid */}
            {business.gallery?.length > 0 && (
              <Card className="p-6 sm:p-8 space-y-4">
                <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3">
                  Photo Gallery ({business.gallery.length})
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {business.gallery.map((img: any) => (
                    <div key={img.id} className="relative h-40 rounded-xl overflow-hidden group bg-slate-100 border border-slate-200">
                      <Image src={img.url} alt={img.caption || 'Gallery Image'} fill sizes="(max-width: 640px) 50vw, 33vw" className="object-cover group-hover:scale-105 transition-transform" />
                      {img.caption && (
                        <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 text-white text-[11px] p-2 truncate">
                          {img.caption}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Reviews & Ratings Section */}
            <Card className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Customer Reviews</h3>
                  <div className="flex items-center gap-2 mt-1">
                    {business.reviews.length > 0 ? (
                      <>
                        <div className="flex text-amber-400">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-5 h-5 ${i < Math.round(business.avgRating || 5) ? 'fill-amber-400' : 'text-slate-300'}`} />
                          ))}
                        </div>
                        <span className="font-bold text-slate-900 text-lg">{business.avgRating?.toFixed(1) || '5.0'}</span>
                        <span className="text-slate-500 text-sm">out of 5 ({business.reviews.length} reviews)</span>
                      </>
                    ) : (
                      <span className="text-slate-500 text-sm font-medium">No customer reviews yet (0 reviews)</span>
                    )}
                  </div>
                </div>

                <ClientReviewForm businessId={business.id} />
              </div>

              <div className="space-y-4">
                {business.reviews.length === 0 ? (
                  <p className="text-slate-500 text-sm italic py-4 text-center">
                    No customer reviews yet. Be the first to share your experience!
                  </p>
                ) : (
                  business.reviews.map((rev: any) => (
                    <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900 text-sm">{rev.user.name || 'Verified Client'}</span>
                        <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                      </div>
                      <div className="flex text-amber-400">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400" />
                        ))}
                      </div>
                      <h5 className="font-semibold text-slate-900 text-sm">{rev.title}</h5>
                      <p className="text-slate-600 text-xs leading-relaxed">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </Card>

          </div>

          {/* Right Sidebar - Safety, Hours & Contact Form */}
          <div className="space-y-6">

            {/* Buyer Safety Tips & Report / Mark Unavailable Actions */}
            <SafetyTipsCard businessId={business.id} businessName={business.name} />
            
            {/* Opening Hours Widget */}
            <Card id="business-inquiry" className="scroll-mt-24 p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Clock className="w-5 h-5 text-sea" /> Opening Hours
              </h3>
              {business.openingHours.length === 0 ? (
                <p className="text-xs text-slate-500">Send the business a message on Market PLV to ask about operating hours.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {business.openingHours.map((oh: any) => (
                    <li key={oh.id} className="flex justify-between items-center py-1 border-b border-slate-50">
                      <span className="font-semibold text-slate-700 capitalize">{oh.dayOfWeek.toLowerCase()}</span>
                      {oh.isClosed ? (
                        <span className="text-rose-600 font-medium">Closed</span>
                      ) : (
                        <span className="text-slate-900 font-medium">{oh.openTime} - {oh.closeTime}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

    {/* On-platform inquiry form */}
            <Card className="p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <MessageSquare className="w-5 h-5 text-sea" /> Message business on Market PLV
              </h3>
              <ClientInquiryForm businessId={business.id} />
            </Card>

          </div>

        </div>

      </div>
    </>
  );
}
