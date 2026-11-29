'use client';

import { useEffect, useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';

type Review = { id: string; rating: number; comment: string | null; createdAt: string; user: { name: string | null; image: string | null } };
export default function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avg, setAvg] = useState<number | null>(null);
  useEffect(() => { fetch(`/api/v1/products/reviews?productId=${encodeURIComponent(productId)}`).then((response) => response.json()).then((data) => { if (data.success) { setReviews(data.reviews); setAvg(data.avgRating); } }).catch(() => null); }, [productId]);
  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-black text-slate-900">Customer reviews</h2><p className="mt-1 text-sm text-slate-500">Ratings from verified buyers after delivery</p></div>{avg !== null && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-extrabold text-amber-800"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{avg} / 5 · {reviews.length}</span>}</div>
    {!reviews.length ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No product reviews yet.</p> : reviews.map((review) => <article key={review.id} className="border-t border-slate-100 pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold text-slate-900">{review.user.name || 'Verified buyer'}</p><p className="text-xs text-slate-500">{new Date(review.createdAt).toLocaleDateString()}</p></div><span className="text-amber-500" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}<span className="text-slate-300">{'★'.repeat(5 - review.rating)}</span></span></div><p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" /> Verified purchase</p>{review.comment && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{review.comment}</p>}</article>)}</section>;
}
