'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatGHS } from '@/lib/utils';
import { readApiResponse } from '@/lib/api-client';

type Sale = { id: string; title: string; image: string | null; quantity: number; unitPrice: number; deliveryStatus: string; order: { orderNumber: string; paymentMethod: string; paymentStatus: string; recipientName: string; recipientPhone: string; deliveryAddress: string; deliveryCity: string; deliveryRegion: string | null; buyerNote: string | null; createdAt: string; buyer: { name: string | null } } };

export default function SellerOrdersPage() {
  const [items, setItems] = useState<Sale[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => { const response = await fetch('/api/v1/orders/seller', { cache: 'no-store' }); const data = await readApiResponse<{ items?: Sale[]; error?: string }>(response); if (!response.ok) throw new Error(data.error || 'Unable to load orders.'); setItems(data.items || []); }, []);
  useEffect(() => { load().catch((cause) => setError(cause.message)); }, [load]);
  const markShipped = async (id: string) => { setBusy(id); setError(''); try { const response = await fetch(`/api/v1/order-items/${id}/delivery`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'SHIPPED' }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update delivery status.'); } finally { setBusy(''); } };
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6"><div><Link href="/dashboard/owner" className="text-sm font-bold text-sea">← Seller dashboard</Link><h1 className="mt-2 text-3xl font-black text-slate-900">Orders to fulfill</h1><p className="mt-1 text-sm text-slate-500">Pack orders and mark each item shipped. Buyers confirm delivery and then can rate products.</p></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {!items.length ? <Card className="p-10 text-center text-sm text-slate-500">No orders to fulfill yet.</Card> : items.map((item) => <Card key={item.id} className="flex flex-wrap items-start gap-4 p-5"><div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">{item.image && <Image src={item.image} alt="" fill className="object-cover" />}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-extrabold">{item.title}</h2><span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-800">{item.deliveryStatus}</span></div><p className="mt-1 text-sm">{item.order.orderNumber} · Qty {item.quantity} · {formatGHS(item.unitPrice * item.quantity)}</p><p className="mt-1 text-xs text-slate-600">Buyer: {item.order.recipientName}{item.order.buyer.name ? ` (${item.order.buyer.name})` : ''} · {item.order.recipientPhone}</p><p className="text-xs text-slate-600">{item.order.deliveryAddress}, {item.order.deliveryCity}{item.order.deliveryRegion ? `, ${item.order.deliveryRegion}` : ''}</p><p className="mt-1 text-xs text-slate-500">{item.order.paymentMethod.replaceAll('_', ' ')} · payment {item.order.paymentStatus.toLowerCase()}{item.order.buyerNote ? ` · Note: ${item.order.buyerNote}` : ''}</p></div>{item.deliveryStatus === 'PROCESSING' && (item.order.paymentMethod === 'PAY_ON_DELIVERY' || item.order.paymentStatus === 'COMPLETED') && <Button type="button" isLoading={busy === item.id} onClick={() => markShipped(item.id)}>Mark shipped</Button>}</Card>)}
  </main>;
}
