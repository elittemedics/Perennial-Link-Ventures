'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { CreditCard, MapPin, Minus, Plus, ShieldCheck, Smartphone, Trash2, Truck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { readApiResponse } from '@/lib/api-client';
import { CartEntry, readCart, writeCart } from '@/lib/cart';
import { formatGHS } from '@/lib/utils';

type Product = { id: string; title: string; price: number; image: string | null; currency: string; hasDelivery: boolean; deliveryRange: string | null; deliveryFee: number; quantity: number | null; isAvailable: boolean };
type PaymentMethod = 'CARD' | 'MOBILE_MONEY' | 'PAY_ON_DELIVERY';

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('PAY_ON_DELIVERY');
  const [deliveryMethod, setDeliveryMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [form, setForm] = useState({ recipientName: '', recipientPhone: '', deliveryAddress: '', deliveryCity: '', deliveryRegion: '', buyerNote: '' });

  const refresh = useCallback(async () => {
    const currentCart = readCart();
    setCart(currentCart);
    if (!currentCart.length) { setProducts([]); setLoading(false); return; }
    try {
      const response = await fetch(`/api/v1/products?ids=${currentCart.map((entry) => entry.productId).join(',')}&limit=30`, { cache: 'no-store' });
      const data = await readApiResponse<{ products?: Product[]; error?: string }>(response);
      if (!response.ok) throw new Error(data.error || 'Unable to load your cart.');
      setProducts(data.products || []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load your cart.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const rows = useMemo(() => cart.map((entry) => ({ ...entry, product: products.find((product) => product.id === entry.productId) })).filter((entry): entry is CartEntry & { product: Product } => Boolean(entry.product)), [cart, products]);
  const subtotal = rows.reduce((sum, row) => sum + row.product.price * row.quantity, 0);
  const deliveryTotal = deliveryMethod === 'DELIVERY' ? rows.reduce((sum, row) => sum + row.product.deliveryFee, 0) : 0;
  const total = subtotal + deliveryTotal;
  const adjustQuantity = (productId: string, quantity: number) => {
    const next = quantity <= 0 ? cart.filter((entry) => entry.productId !== productId) : cart.map((entry) => entry.productId === productId ? { ...entry, quantity: Math.min(50, quantity) } : entry);
    writeCart(next); setCart(next);
  };

  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setSubmitting(true);
    try {
      const response = await fetch('/api/v1/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, items: cart, paymentMethod: method, deliveryMethod }) });
      const data = await readApiResponse<{ success?: boolean; error?: string; order?: { id: string; orderNumber: string }; accessCode?: string }>(response);
      if (!response.ok || !data.success || !data.order) {
        if (response.status === 401) { router.push('/login?next=/checkout'); return; }
        throw new Error(data.error || 'Could not place your order.');
      }
      if (method === 'PAY_ON_DELIVERY') {
        writeCart([]); router.push(`/account/orders?placed=${encodeURIComponent(data.order.orderNumber)}`); return;
      }
      if (!data.accessCode) throw new Error('Payment could not be started. Please contact the seller.');
      const { default: PaystackPop } = await import('@paystack/inline-js');
      const popup = new PaystackPop();
      popup.resumeTransaction(data.accessCode, {
        onSuccess: async () => {
          const verification = await fetch(`/api/v1/orders/${data.order!.id}/verify`, { method: 'POST' });
          const verified = await readApiResponse<{ success?: boolean; error?: string }>(verification);
          if (!verification.ok || !verified.success) { setError(verified.error || 'Payment is still processing. Check your orders shortly.'); return; }
          writeCart([]); router.push(`/account/orders?placed=${encodeURIComponent(data.order!.orderNumber)}`);
        },
        onCancel: () => setError('Payment was cancelled. Your cart is saved; you can try again when ready.'),
      });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not place your order.'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-500">Loading your cart…</div>;
  return <main className="mx-auto max-w-6xl space-y-7 px-4 py-10 sm:px-6">
    <div><p className="text-sm font-bold uppercase tracking-wider text-sea">Secure checkout</p><h1 className="mt-1 text-3xl font-black text-slate-900">Your cart</h1></div>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {!cart.length ? <Card className="space-y-4 p-10 text-center"><h2 className="text-xl font-bold">Your cart is empty</h2><p className="text-sm text-slate-500">Browse the marketplace and add products you want to buy.</p><Link href="/products" className="inline-block rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Browse products</Link></Card> : <form onSubmit={placeOrder} className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <div className="space-y-5">
        <Card className="divide-y divide-slate-100 p-5 sm:p-6"><h2 className="mb-4 text-lg font-extrabold">Items ({rows.length})</h2>{rows.map(({ product, quantity }) => <div key={product.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">{product.image && <Image src={product.image} alt="" fill className="object-cover" />}</div>
          <div className="min-w-0 flex-1"><Link href={`/product/${product.id}`} className="line-clamp-2 font-bold text-slate-900 hover:text-sea">{product.title}</Link><p className="mt-1 text-sm font-extrabold">{formatGHS(product.price)}</p><p className="mt-1 text-xs text-slate-500">{product.hasDelivery ? `Delivery ${product.deliveryFee ? `+ ${formatGHS(product.deliveryFee)}` : 'available'}${product.deliveryRange ? ` · ${product.deliveryRange}` : ''}` : 'Pickup only'}</p></div>
          <div className="flex items-center gap-1"><button type="button" onClick={() => adjustQuantity(product.id, quantity - 1)} aria-label="Decrease quantity" className="rounded-lg border p-1.5"><Minus className="h-3.5 w-3.5" /></button><span className="w-7 text-center text-sm font-bold">{quantity}</span><button type="button" onClick={() => adjustQuantity(product.id, quantity + 1)} aria-label="Increase quantity" className="rounded-lg border p-1.5"><Plus className="h-3.5 w-3.5" /></button><button type="button" onClick={() => adjustQuantity(product.id, 0)} aria-label="Remove product" className="ml-1 rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div>
        </div>)}{rows.length !== cart.length && <p className="mt-4 text-sm text-rose-700">Some products are no longer available. Remove them from your cart before checkout.</p>}</Card>
        <Card className="space-y-4 p-5 sm:p-6"><h2 className="text-lg font-extrabold">Delivery details</h2><div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-700">Recipient name<input required minLength={2} value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
          <label className="text-xs font-semibold text-slate-700">Phone number<input required type="tel" minLength={7} value={form.recipientPhone} onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
          <div className="sm:col-span-2"><p className="mb-2 text-xs font-semibold text-slate-700">How would you like to receive your order?</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setDeliveryMethod('DELIVERY')} className={`rounded-xl border px-4 py-2 text-sm font-bold ${deliveryMethod === 'DELIVERY' ? 'border-sea bg-sky-50 text-sea' : 'border-slate-200'}`}><Truck className="mr-1 inline h-4 w-4" />Delivery</button><button type="button" onClick={() => setDeliveryMethod('PICKUP')} className={`rounded-xl border px-4 py-2 text-sm font-bold ${deliveryMethod === 'PICKUP' ? 'border-sea bg-sky-50 text-sea' : 'border-slate-200'}`}><MapPin className="mr-1 inline h-4 w-4" />Pickup</button></div></div>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">{deliveryMethod === 'DELIVERY' ? 'Street address' : 'Pickup address or preferred area'}<input required minLength={5} value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
          <label className="text-xs font-semibold text-slate-700">City or town<input required value={form.deliveryCity} onChange={(e) => setForm({ ...form, deliveryCity: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
          <label className="text-xs font-semibold text-slate-700">Region<input value={form.deliveryRegion} onChange={(e) => setForm({ ...form, deliveryRegion: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Note to seller (optional)<textarea rows={2} value={form.buyerNote} onChange={(e) => setForm({ ...form, buyerNote: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
        </div></Card>
      </div>
      <aside className="space-y-5"><Card className="space-y-4 p-5 sm:p-6"><h2 className="text-lg font-extrabold">Payment method</h2>
        {([{ id: 'MOBILE_MONEY', title: 'Mobile Money', detail: 'MTN MoMo, Telecel Cash, AirtelTigo Money', icon: Smartphone }, { id: 'CARD', title: 'Credit or debit card', detail: 'Visa and Mastercard', icon: CreditCard }, { id: 'PAY_ON_DELIVERY', title: 'Pay on delivery', detail: 'Pay the seller when the order arrives', icon: Truck }] as const).map((option) => <label key={option.id} className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${method === option.id ? 'border-sea bg-sky-50' : 'border-slate-200'}`}><input type="radio" name="payment" checked={method === option.id} onChange={() => setMethod(option.id)} className="mt-1 accent-sky-700" /><option.icon className="mt-0.5 h-5 w-5 text-sea" /><span><span className="block text-sm font-bold">{option.title}</span><span className="text-xs text-slate-500">{option.detail}</span></span></label>)}
        <div className="border-t pt-4"><div className="flex justify-between text-sm"><span>Items subtotal</span><b>{formatGHS(subtotal)}</b></div>{deliveryMethod === 'DELIVERY' && <div className="mt-2 flex justify-between text-sm"><span>Delivery</span><b>{formatGHS(deliveryTotal)}</b></div>}<p className="mt-2 text-xs text-slate-500">Final delivery arrangements are confirmed by the seller.</p><div className="mt-4 flex justify-between text-lg font-black"><span>Total</span><span>{formatGHS(total)}</span></div></div>
        <Button type="submit" disabled={submitting || rows.length !== cart.length || !rows.length} isLoading={submitting} variant="primary" className="w-full py-3">{method === 'PAY_ON_DELIVERY' ? 'Place order' : 'Continue to secure payment'}</Button>
        <p className="flex items-center justify-center gap-1 text-center text-[11px] text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" />Your payment details are handled securely by Paystack.</p>
      </Card></aside>
    </form>}
  </main>;
}
