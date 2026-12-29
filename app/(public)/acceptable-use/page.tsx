import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Acceptable Use Policy | Market PLV',
  description: 'Rules for buyers and vendors using Market PLV.',
};

export default function AcceptableUsePage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-4xl space-y-6">
    <header className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><Link href="/" className="text-xs font-bold text-sea hover:underline">Market PLV</Link><h1 className="mt-4 text-3xl font-black text-slate-900">Acceptable Use Policy</h1><p className="mt-2 text-xs font-semibold text-slate-500">Perennial Link Ventures · Last updated December 3, 2026</p><p className="mt-4 text-sm leading-relaxed text-slate-600">This policy applies to buyers, sellers, and visitors using Market PLV listings and contact features.</p></header>
    <Card className="space-y-6 p-8 text-sm leading-relaxed text-slate-700">
      <section><h2 className="font-bold text-slate-900">Use the marketplace honestly</h2><p className="mt-2">Provide accurate account, business, product, price, stock, and delivery information. You may not impersonate another person or business, manipulate reviews, misrepresent a product, or use another person&apos;s account.</p></section>
      <section><h2 className="font-bold text-slate-900">Arrange purchases directly</h2><p className="mt-2">Market PLV does not collect buyer payments. Buyers and sellers arrange payment directly with each other. Be accurate about prices, payment methods, and delivery terms, and do not impersonate Market PLV support.</p></section>
      <section><h2 className="font-bold text-slate-900">Use messaging responsibly</h2><p className="mt-2">Use platform messages for product questions and order updates. Do not send spam, threats, harassment, deceptive links, malware, or unlawful content. Do not request passwords, one-time codes, or full payment credentials in a message.</p></section>
      <section><h2 className="font-bold text-slate-900">Products and enforcement</h2><p className="mt-2">Listings must comply with applicable law. We may review reports and restrict or remove accounts, listings, or messages that violate this policy or create a safety or fraud risk.</p></section>
      <p>Questions or reports can be sent through our <Link href="/about" className="text-sea underline">Contact Us</Link> page. This policy supplements our <Link href="/terms" className="text-sea underline">Terms of Service</Link>.</p>
    </Card>
  </div></main>;
}
