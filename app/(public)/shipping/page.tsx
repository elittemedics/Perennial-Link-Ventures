import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Shipping Policy | Market PLV',
  description: 'Delivery and pickup arrangements for purchases made directly with Market PLV sellers.',
};

export default function ShippingPolicyPage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-4xl space-y-6">
    <header className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><Link href="/" className="text-xs font-bold text-sea hover:underline">Market PLV</Link><h1 className="mt-4 text-3xl font-black text-slate-900">Shipping Policy</h1><p className="mt-2 text-xs font-semibold text-slate-500">Perennial Link Ventures · Last updated December 3, 2026</p><p className="mt-4 text-sm leading-relaxed text-slate-600">This policy explains how delivery and pickup work for orders placed through Market PLV.</p></header>
    <Card className="space-y-6 p-8 text-sm leading-relaxed text-slate-700">
      <section><h2 className="font-bold text-slate-900">Delivery options and fees</h2><p className="mt-2">Each product listing states whether delivery is available or pickup is required. Buyers and sellers agree directly on delivery method, timing, and any delivery charge.</p></section>
      <section><h2 className="font-bold text-slate-900">Seller arrangements</h2><p className="mt-2">The seller is responsible for preparing and delivering products using the timing and method agreed directly with the buyer.</p></section>
      <section><h2 className="font-bold text-slate-900">Delays and pickup</h2><p className="mt-2">Contact the seller using the phone, WhatsApp, or message details on their listing to resolve delivery delays or confirm a pickup location.</p></section>
      <p>For questions about a purchase, see our <Link href="/returns" className="text-sea underline">Purchase Resolution</Link> page.</p>
    </Card>
  </div></main>;
}
