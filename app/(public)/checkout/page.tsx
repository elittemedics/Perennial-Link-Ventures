'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BadgeCheck, CreditCard, LockKeyhole, MapPin, Minus, Plus, ShieldCheck, Smartphone, Trash2, Truck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { readApiResponse } from '@/lib/api-client';
import { CartEntry, readCart, writeCart } from '@/lib/cart';
import { formatGHS } from '@/lib/utils';
import { getCustomerPriceDetails, getMarketplaceFeeMinor, toMinorUnits } from '@/lib/payments/marketplace-pricing';
import GhanaLocationSelects from '@/components/common/GhanaLocationSelects';

type Product = { id: string; title: string; price: number; image: string | null; currency: string; hasDelivery: boolean; deliveryRange: string | null; deliveryFee: number; quantity: number | null; isAvailable: boolean };
type PaymentMethod = 'CARD' | 'MOBILE_MONEY' | 'PAY_ON_DELIVERY';

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('CARD');
  const [deliveryMethod, setDeliveryMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [form, setForm] = useState({ recipientName: '', recipientPhone: '', deliveryAddress: '', deliveryCity: '', deliveryRegion: '', deliveryDistrict: '', deliveryTown: '', buyerNote: '' });
  const [saveDeliveryAddress, setSaveDeliveryAddress] = useState(true);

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
  useEffect(() => { fetch('/api/v1/auth/me', { cache: 'no-store' }).then((response) => response.json()).then((data) => { const address = data.user; if (address?.defaultDeliveryAddress) { setForm((current) => ({ ...current, recipientName: address.defaultDeliveryRecipient || current.recipientName, recipientPhone: address.defaultDeliveryPhone || current.recipientPhone, deliveryAddress: address.defaultDeliveryAddress, deliveryRegion: address.defaultDeliveryRegion || '', deliveryDistrict: address.defaultDeliveryDistrict || '', deliveryTown: address.defaultDeliveryTown || '', deliveryCity: address.defaultDeliveryTown || '' })); } }).catch(() => undefined); }, []);

  const rows = useMemo(() => cart.map((entry) => ({ ...entry, product: products.find((product) => product.id === entry.productId) })).filter((entry): entry is CartEntry & { product: Product } => Boolean(entry.product)), [cart, products]);
  const subtotal = rows.reduce((sum, row) => sum + row.product.price * row.quantity, 0);
  const marketplaceFeeTotal = method === 'PAY_ON_DELIVERY' ? 0 : rows.reduce((sum, row) => sum + (getMarketplaceFeeMinor(toMinorUnits(row.product.price)) * row.quantity) / 100, 0);
  const itemsTotal = subtotal + marketplaceFeeTotal;
  const total = itemsTotal;
  const adjustQuantity = (productId: string, quantity: number) => {
    const next = quantity <= 0 ? cart.filter((entry) => entry.productId !== productId) : cart.map((entry) => entry.productId === productId ? { ...entry, quantity: Math.min(50, quantity) } : entry);
    writeCart(next); setCart(next);
  };

  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setSubmitting(true);
    try {
      const response = await fetch('/api/v1/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, items: cart, paymentMethod: method, deliveryMethod, saveDeliveryAddress }) });
      const data = await readApiResponse<{ success?: boolean; error?: string; order?: { id: string; orderNumber: string }; accessCode?: string }>(response);
      if (!response.ok || !data.success || !data.order) {
        if (response.status === 401) { router.push('/login?next=%2Fcheckout'); return; }
        throw new Error(data.error || 'Could not place your order.');
      }
      if (method === 'PAY_ON_DELIVERY' && !data.accessCode) { writeCart([]); router.push(`/account/orders?placed=${encodeURIComponent(data.order.orderNumber)}`); return; }
      if (!data.accessCode) throw new Error('Payment could not be started. Please contact Market PLV support.');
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

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-500">Preparing your Market PLV checkout…</div>;
  return <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 sm:px-6 sm:py-12">
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:px-7">
        <Link href="/" className="flex items-center gap-3" aria-label="Market PLV home">
          <Image src="/images/plv-logo.png" alt="Perennial Link Ventures" width={156} height={54} className="h-11 w-auto object-contain" priority />
          <span className="hidden h-9 w-px bg-slate-200 sm:block" />
          <span className="hidden text-sm font-bold tracking-tight text-slate-700 sm:block">Market PLV</span>
        </Link>
        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800"><LockKeyhole className="h-4 w-4" /> Secure checkout</div>
      </header>

      <section className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-6">
          <div className="px-1">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-sea">Perennial Link Ventures</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Complete your order</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Review your items, choose a payment method, and place your order securely on Market PLV.</p>
          </div>
          <div className="flex items-center gap-2 px-1 text-xs font-bold text-slate-500"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-sea text-white">1</span><span className="text-slate-800">Order details</span><span className="h-px w-8 bg-slate-300" /><span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-white">2</span><span>Payment</span></div>
          {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">{error}</p>}

          {!cart.length ? <Card className="space-y-4 rounded-3xl p-10 text-center"><h2 className="text-xl font-bold">Your cart is empty</h2><p className="text-sm text-slate-500">Browse the marketplace and add products you want to buy.</p><Link href="/products" className="inline-flex items-center gap-2 rounded-xl bg-sea px-5 py-3 text-sm font-bold text-white">Browse products <ArrowRight className="h-4 w-4" /></Link></Card> : <form id="plv-checkout-form" onSubmit={placeOrder} className="space-y-6">
            <Card className="overflow-hidden rounded-3xl border-slate-200 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="font-extrabold text-slate-950">Your items</h2><p className="mt-0.5 text-xs text-slate-500">{rows.length} product{rows.length === 1 ? '' : 's'} in your order</p></div><Link href="/products" className="text-xs font-bold text-sea hover:underline">Continue shopping</Link></div>
              <div className="divide-y divide-slate-100 px-5 sm:px-6">{rows.map(({ product, quantity }) => <div key={product.id} className="flex gap-4 py-5 first:pt-5 last:pb-5">
                <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-2xl bg-slate-100">{product.image && <Image src={product.image} alt="" fill sizes="76px" className="object-cover" />}</div>
                <div className="min-w-0 flex-1"><Link href={`/product/${product.id}`} className="line-clamp-2 text-sm font-extrabold text-slate-900 hover:text-sea">{product.title}</Link><p className="mt-1 text-xs text-slate-500">{product.hasDelivery ? `Delivery available${product.deliveryRange ? ` · ${product.deliveryRange}` : ''}` : 'Pickup only'}</p><p className="mt-2 text-sm font-black text-slate-950">{formatGHS(method === 'PAY_ON_DELIVERY' ? product.price : getCustomerPriceDetails(product.price).total)} <span className="font-medium text-slate-500">each</span></p></div>
                <div className="flex h-fit items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"><button type="button" onClick={() => adjustQuantity(product.id, quantity - 1)} aria-label="Decrease quantity" className="rounded-lg p-1.5 hover:bg-slate-100"><Minus className="h-3.5 w-3.5" /></button><span className="w-6 text-center text-sm font-bold">{quantity}</span><button type="button" onClick={() => adjustQuantity(product.id, quantity + 1)} aria-label="Increase quantity" className="rounded-lg p-1.5 hover:bg-slate-100"><Plus className="h-3.5 w-3.5" /></button><button type="button" onClick={() => adjustQuantity(product.id, 0)} aria-label="Remove product" className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button></div>
              </div>)}{rows.length !== cart.length && <p className="py-4 text-sm text-rose-700">Some products are no longer available. Remove them from your cart before checkout.</p>}</div>
            </Card>

            <Card className="space-y-5 rounded-3xl border-slate-200 p-5 shadow-sm sm:p-6"><div><h2 className="font-extrabold text-slate-950">Where should the order go?</h2><p className="mt-1 text-xs text-slate-500">The vendor will confirm delivery or pickup arrangements with you through Market PLV messages.</p></div><div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">Recipient name<input required minLength={2} value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium outline-none transition focus:border-sea focus:ring-2 focus:ring-sky-100" /></label>
              <label className="text-xs font-bold text-slate-700">Phone number<input required type="tel" minLength={7} value={form.recipientPhone} onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium outline-none transition focus:border-sea focus:ring-2 focus:ring-sky-100" /></label>
              <div className="sm:col-span-2"><p className="mb-2 text-xs font-bold text-slate-700">Preferred order handoff</p><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setDeliveryMethod('DELIVERY')} className={`rounded-xl border p-3 text-sm font-bold transition ${deliveryMethod === 'DELIVERY' ? 'border-sea bg-sky-50 text-sea ring-1 ring-sea/20' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><Truck className="mr-2 inline h-4 w-4" />Delivery</button><button type="button" onClick={() => setDeliveryMethod('PICKUP')} className={`rounded-xl border p-3 text-sm font-bold transition ${deliveryMethod === 'PICKUP' ? 'border-sea bg-sky-50 text-sea ring-1 ring-sea/20' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><MapPin className="mr-2 inline h-4 w-4" />Pickup</button></div></div>
              {deliveryMethod === 'DELIVERY' && <GhanaLocationSelects region={form.deliveryRegion} district={form.deliveryDistrict} town={form.deliveryTown} onChange={(field, value) => setForm((current) => ({ ...current, deliveryRegion: field === 'region' ? value : current.deliveryRegion, deliveryDistrict: field === 'district' ? value : current.deliveryDistrict, deliveryTown: field === 'town' ? value : current.deliveryTown, deliveryCity: field === 'town' ? value : current.deliveryCity }))} />}
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">{deliveryMethod === 'DELIVERY' ? 'House number, street, landmark or detailed address' : 'Pickup location or preferred area'}<input required minLength={5} value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium outline-none transition focus:border-sea focus:ring-2 focus:ring-sky-100" /></label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:col-span-2"><input type="checkbox" checked={saveDeliveryAddress} onChange={(e) => setSaveDeliveryAddress(e.target.checked)} className="h-4 w-4 accent-sky-700" />Save as my usual delivery address</label>
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">Note to vendor <span className="font-normal text-slate-400">(optional)</span><textarea rows={2} value={form.buyerNote} onChange={(e) => setForm({ ...form, buyerNote: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium outline-none transition focus:border-sea focus:ring-2 focus:ring-sky-100" /></label>
            </div></Card>
          </form>}
        </div>

        {!!cart.length && <aside className="lg:sticky lg:top-6"><Card className="overflow-hidden rounded-3xl border-slate-200 shadow-sm">
          <div className="bg-gradient-to-br from-[#063b63] via-[#075985] to-[#0e7490] px-6 py-5 text-white"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-sky-100"><BadgeCheck className="h-4 w-4" /> PLV protected checkout</div><h2 className="mt-2 text-xl font-black">Payment summary</h2><p className="mt-1 text-xs text-sky-100">Your order and payment are managed through Market PLV.</p></div>
          <div className="space-y-4 p-5 sm:p-6">
            <div className="space-y-2.5 text-sm"><div className="flex justify-between gap-3 text-slate-600"><span>Items total</span><span className="font-bold text-slate-900">{formatGHS(itemsTotal)}</span></div></div>
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-600"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />Delivery timing, method, and any delivery charge are agreed with the vendor through Market PLV messages. Delivery charges are not included here.</div>
            <div className="border-t border-slate-200 pt-4"><div className="flex items-end justify-between gap-3"><span className="text-sm font-bold text-slate-700">Total to pay</span><span className="text-2xl font-black tracking-tight text-slate-950">{formatGHS(total)}</span></div><p className="mt-1 text-right text-[11px] text-slate-500">Ghana cedis</p></div>
            <div className="space-y-2"><p className="text-xs font-extrabold text-slate-800">Choose how to pay</p>{([{ id: 'MOBILE_MONEY', title: 'Mobile Money', detail: 'MTN MoMo · Telecel Cash · AirtelTigo', icon: Smartphone }, { id: 'CARD', title: 'Credit or debit card', detail: 'Visa · Mastercard', icon: CreditCard }, { id: 'PAY_ON_DELIVERY', title: 'Cash on delivery or pickup', detail: 'Pay the vendor when you receive your order', icon: Truck }] as const).map((option) => <label key={option.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition ${method === option.id ? 'border-sea bg-sky-50 ring-1 ring-sea/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}><input type="radio" name="payment" checked={method === option.id} onChange={() => setMethod(option.id)} className="h-4 w-4 accent-sky-700" /><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${method === option.id ? 'bg-white text-sea' : 'bg-slate-100 text-slate-500'}`}><option.icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-slate-900">{option.title}</span><span className="block truncate text-[11px] text-slate-500">{option.detail}</span></span>{method === option.id && <BadgeCheck className="h-5 w-5 text-sea" />}</label>)}</div>
            <Button type="submit" form="plv-checkout-form" disabled={submitting || rows.length !== cart.length || !rows.length} isLoading={submitting} variant="primary" className="w-full rounded-xl py-3.5 text-sm font-extrabold">{method === 'PAY_ON_DELIVERY' ? 'Place order' : 'Continue to payment'} <ArrowRight className="ml-1 h-4 w-4" /></Button>
          </div>
        </Card><p className="mt-3 text-center text-[11px] text-slate-500">Need help? <Link href="/returns" className="font-bold text-sea hover:underline">View order support</Link></p></aside>}
      </section>
    </div>
  </main>;
}
