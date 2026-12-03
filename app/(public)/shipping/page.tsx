import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Shipping Policy | Market PLV',
  description: 'Delivery, pickup, and order-fulfillment information for Market PLV purchases.',
};

export default function ShippingPolicyPage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-4xl space-y-6">
    <header className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><Link href="/" className="text-xs font-bold text-sea hover:underline">Market PLV</Link><h1 className="mt-4 text-3xl font-black text-slate-900">Shipping Policy</h1><p className="mt-2 text-xs font-semibold text-slate-500">Perennial Link Ventures · Last updated December 3, 2026</p><p className="mt-4 text-sm leading-relaxed text-slate-600">This policy explains how delivery and pickup work for orders placed through Market PLV.</p></header>
    <Card className="space-y-6 p-8 text-sm leading-relaxed text-slate-700">
      <section><h2 className="font-bold text-slate-900">Delivery options and fees</h2><p className="mt-2">Each product listing states whether delivery is available or pickup is required. After purchase, the buyer and vendor agree on delivery method, timing, and any delivery charge through Market PLV messages. Delivery charges are not included in checkout.</p></section>
      <section><h2 className="font-bold text-slate-900">Vendor fulfillment</h2><p className="mt-2">The vendor is responsible for preparing and dispatching the order, using the delivery method and timing agreed with the buyer through Market PLV messages. Vendors should keep order status current and message the buyer through the platform if a delay or delivery issue occurs.</p></section>
      <section><h2 className="font-bold text-slate-900">Delays and missing orders</h2><p className="mt-2">If an order has not arrived within the stated delivery period, contact the vendor through Market PLV messages and notify support with your order number. We may review the order status and contact the vendor to help resolve the issue.</p></section>
      <section><h2 className="font-bold text-slate-900">Pickup</h2><p className="mt-2">For pickup orders, the vendor and buyer should confirm the pickup location and arrangement through Market PLV messages. Do not mark an order received until you have received it.</p></section>
      <p>For cancellations or refund requests, see our <Link href="/returns" className="text-sea underline">Returns &amp; Refunds Policy</Link>.</p>
    </Card>
  </div></main>;
}
