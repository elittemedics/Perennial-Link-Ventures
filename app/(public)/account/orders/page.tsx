'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { readApiResponse } from '@/lib/api-client';
import { formatGHS } from '@/lib/utils';

type Order = { id: string; orderNumber: string; status: string; paymentStatus: string; paymentMethod: string; deliveryMethod: string; recipientName: string; recipientPhone: string; deliveryAddress: string; deliveryCity: string; amount: number; currency: string; createdAt: string; items: { id: string; productId: string; title: string; image: string | null; quantity: number; unitPrice: number; deliveryStatus: string; review: { rating: number; comment: string | null } | null }[] };

export default function AccountOrdersPage() {
  const router = useRouter();
  const [placedOrder, setPlacedOrder] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [ratings, setRatings] = useState<Record<string, { rating: number; comment: string }>>({});
  const load = async () => {
    const response = await fetch('/api/v1/orders', { cache: 'no-store' });
    const data = await readApiResponse<{ orders?: Order[]; error?: string }>(response);
    if (response.status === 401) { router.push('/login?next=/account/orders'); return; }
    if (!response.ok) throw new Error(data.error || 'Unable to load orders.');
    setOrders(data.orders || []);
  };
  useEffect(() => { setPlacedOrder(new URLSearchParams(window.location.search).get('placed')); load().catch((cause) => setError(cause.message)); }, []);
  const markReceived = async (itemId: string) => {
    setBusy(itemId); setError('');
    try { const response = await fetch(`/api/v1/order-items/${itemId}/received`, { method: 'POST' }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not confirm receipt.'); }
    finally { setBusy(''); }
  };
  const sendRating = async (itemId: string) => {
    const value = ratings[itemId] || { rating: 5, comment: '' }; setBusy(itemId); setError('');
    try { const response = await fetch(`/api/v1/order-items/${itemId}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not submit rating.'); }
    finally { setBusy(''); }
  };

  return <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold uppercase tracking-wider text-sea">Your account</p><h1 className="mt-1 text-3xl font-black text-slate-900">Orders &amp; reviews</h1></div><Link href="/dashboard/owner/orders" className="text-sm font-bold text-sea hover:underline">Manage seller orders →</Link></div>
    {placedOrder && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Order {placedOrder} is placed. Track updates here.</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {!orders.length ? <Card className="p-10 text-center"><p className="font-bold text-slate-800">No orders yet</p><Link href="/products" className="mt-3 inline-block text-sm font-bold text-sea">Browse products</Link></Card> : orders.map((order) => <Card key={order.id} className="space-y-4 p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3"><div><h2 className="font-extrabold">{order.orderNumber}</h2><p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleString()} · {order.paymentMethod.replaceAll('_', ' ')}</p></div><div className="text-right"><span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">{order.status.replaceAll('_', ' ')}</span><p className="mt-1 text-xs text-slate-500">Payment: {order.paymentStatus.toLowerCase()}</p></div></div>
      <p className="text-sm text-slate-600">{order.deliveryMethod === 'DELIVERY' ? 'Delivery address' : 'Pickup details'}: {order.recipientName} · {order.recipientPhone} · {order.deliveryAddress}, {order.deliveryCity}. Confirm delivery arrangements and any delivery charge with the vendor through Market PLV messages.</p>
      {order.items.map((item) => <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-slate-100 p-3"><div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{item.image && <Image src={item.image} alt="" fill className="object-cover" />}</div><div className="min-w-0 flex-1"><Link href={`/product/${item.productId}`} className="font-bold text-slate-900">{item.title}</Link><p className="text-xs text-slate-500">Qty {item.quantity} · {formatGHS(item.unitPrice * item.quantity)} · {item.deliveryStatus.toLowerCase()}</p>{item.deliveryStatus === 'SHIPPED' && <Button type="button" size="sm" className="mt-2" isLoading={busy === item.id} onClick={() => markReceived(item.id)}>Confirm I received it</Button>}
        {item.review ? <p className="mt-2 text-sm font-semibold text-amber-700">Your rating: {'★'.repeat(item.review.rating)}{'☆'.repeat(5 - item.review.rating)}{item.review.comment && <span className="ml-2 font-normal text-slate-600">{item.review.comment}</span>}</p> : item.deliveryStatus === 'DELIVERED' ? <div className="mt-3 flex flex-wrap items-center gap-2"><label className="text-xs font-semibold">Rating<select value={ratings[item.id]?.rating ?? 5} onChange={(e) => setRatings({ ...ratings, [item.id]: { ...(ratings[item.id] || { comment: '' }), rating: Number(e.target.value) } })} className="ml-2 rounded-lg border p-2">{[5,4,3,2,1].map((score) => <option key={score} value={score}>{score} star{score > 1 ? 's' : ''}</option>)}</select></label><input aria-label="Review comment" placeholder="Share a quick review (optional)" value={ratings[item.id]?.comment || ''} onChange={(e) => setRatings({ ...ratings, [item.id]: { ...(ratings[item.id] || { rating: 5 }), comment: e.target.value } })} className="min-w-[180px] flex-1 rounded-lg border p-2 text-xs" /><Button type="button" size="sm" isLoading={busy === item.id} onClick={() => sendRating(item.id)}>Rate product</Button></div> : null}</div></div>)}
      <div className="border-t border-slate-100 pt-3 text-right text-lg font-black">Total {formatGHS(order.amount)}</div></Card>)}
  </main>;
}
